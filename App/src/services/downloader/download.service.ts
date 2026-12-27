import path from "node:path";
import { getEnv } from "@/lib/env";
import type { DownloadJobDTO } from "@/lib/dto";
import { ensureStorageDirs, removeStoredFile, resolveStoragePath, storageRoot } from "@/lib/storage";
import type { CreateDownloadInput } from "@/lib/validators/download";
import { downloadJobModel } from "@/models/downloadJob.model";
import { assertSupportedUrl, describeYtdlpError, ytdlpService, type MediaDownloader } from "./ytdlp.service";

const CONCURRENCY = 2;
const CLEANUP_INTERVAL_MS = 10 * 60 * 1000;
const PROGRESS_STEP = 5;

export function computeExpiresAt(from: Date = new Date(), days: number = getEnv().DOWNLOAD_RETENTION_DAYS): Date {
  return new Date(from.getTime() + days * 24 * 60 * 60 * 1000);
}

class DownloadService {
  private readonly queue: string[] = [];
  private readonly active = new Set<string>();
  private recovered = false;
  private lastCleanup = 0;
  downloader: MediaDownloader = ytdlpService;

  /** Cria o job (status QUEUED, `expiresAt = createdAt + DOWNLOAD_RETENTION_DAYS`) e agenda a execução. */
  async create(input: CreateDownloadInput): Promise<DownloadJobDTO> {
    const platform = assertSupportedUrl(input.url);
    const job = await downloadJobModel.create({
      url: input.url,
      platform,
      format: input.format,
      quality: input.quality,
      expiresAt: computeExpiresAt(),
    });
    this.enqueue(job.id);
    return job;
  }

  enqueue(id: string): void {
    if (this.active.has(id) || this.queue.includes(id)) return;
    this.queue.push(id);
    queueMicrotask(() => void this.drain());
  }

  /** Recoloca na fila jobs interrompidos por reinício do servidor (executa uma vez por processo). */
  async recoverInterrupted(): Promise<void> {
    if (this.recovered) return;
    this.recovered = true;
    try {
      for (const id of await downloadJobModel.findInterrupted()) this.enqueue(id);
    } catch (err) {
      console.warn("[downloads] falha ao recuperar jobs interrompidos:", err);
    }
  }

  private async drain(): Promise<void> {
    while (this.active.size < CONCURRENCY && this.queue.length > 0) {
      const id = this.queue.shift();
      if (!id) break;
      this.active.add(id);
      void this.process(id)
        .catch((err) => console.error(`[downloads] erro não tratado no job ${id}:`, err))
        .finally(() => {
          this.active.delete(id);
          if (this.queue.length > 0) void this.drain();
        });
    }
  }

  /** Executa um job: metadados (best-effort) → download com progresso → COMPLETED | ERROR. */
  async process(id: string): Promise<void> {
    const job = await downloadJobModel.findInternalById(id);
    if (!job || job.status === "COMPLETED" || job.status === "EXPIRED") return;
    await downloadJobModel.update(id, { status: "PROCESSING", progress: 0, errorMessage: null });

    try {
      if (!job.title) {
        try {
          const info = await this.downloader.analyze(job.url);
          await downloadJobModel.update(id, {
            title: info.title,
            thumbnailUrl: info.thumbnailUrl,
            durationSec: info.durationSec,
          });
        } catch {
          // metadados são opcionais; segue para o download
        }
      }

      const root = storageRoot();
      await ensureStorageDirs(root);
      const outputDir = resolveStoragePath("downloads", root);
      let lastReported = 0;
      const result = await this.downloader.download({
        url: job.url,
        format: job.format as "MP4" | "MP3",
        quality: job.quality,
        outputDir,
        onProgress: (pct) => {
          if (pct - lastReported < PROGRESS_STEP || pct >= 100) return;
          lastReported = pct;
          void downloadJobModel.update(id, { progress: pct }).catch(() => undefined);
        },
      });

      await downloadJobModel.update(id, {
        status: "COMPLETED",
        progress: 100,
        filePath: `downloads/${path.basename(result.filePath)}`,
        fileSizeBytes: result.sizeBytes,
        completedAt: new Date(),
      });
    } catch (err) {
      const message = err instanceof Error && err.name === "AppError" ? err.message : describeYtdlpError(err);
      await downloadJobModel.update(id, { status: "ERROR", errorMessage: message.slice(0, 500) });
    }
  }

  /**
   * Remove arquivos de jobs com `expiresAt` vencido e marca `status = EXPIRED`
   * (o registro permanece para histórico). Retorna quantos jobs foram expirados.
   */
  async cleanupExpired(now: Date = new Date()): Promise<number> {
    const expired = await downloadJobModel.findExpired(now);
    for (const job of expired) {
      if (!job.filePath) continue;
      try {
        await removeStoredFile(job.filePath);
      } catch (err) {
        console.warn(`[downloads] falha ao remover arquivo expirado ${job.id}:`, err);
      }
    }
    return downloadJobModel.markExpired(expired.map((j) => j.id));
  }

  /** Limpeza com throttling (no máximo a cada 10 min), chamada pela listagem de downloads. */
  async maybeCleanup(now: Date = new Date()): Promise<void> {
    if (now.getTime() - this.lastCleanup < CLEANUP_INTERVAL_MS) return;
    this.lastCleanup = now.getTime();
    try {
      await this.cleanupExpired(now);
    } catch (err) {
      console.warn("[downloads] falha na limpeza de expirados:", err);
    }
  }

  isActive(id: string): boolean {
    return this.active.has(id);
  }
}

const globalForDownloads = globalThis as unknown as { downloadService?: DownloadService };

/** Instância única por processo (sobrevive ao hot reload em desenvolvimento). */
export const downloadService = globalForDownloads.downloadService ?? new DownloadService();
if (process.env.NODE_ENV !== "production") globalForDownloads.downloadService = downloadService;
