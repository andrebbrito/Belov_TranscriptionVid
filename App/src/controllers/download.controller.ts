import path from "node:path";
import { AppError, accepted, handle, noContent, ok, parseJson, parseQuery } from "@/lib/http";
import { removeStoredFile, resolveStoragePath, sanitizeFilename } from "@/lib/storage";
import { analyzeUrlSchema, createDownloadSchema, listDownloadsQuerySchema } from "@/lib/validators/download";
import { downloadJobModel } from "@/models/downloadJob.model";
import { downloadService } from "@/services/downloader/download.service";
import { ytdlpService } from "@/services/downloader/ytdlp.service";
import { createFileResponse } from "@/services/media/stream.service";

const MIME_BY_EXT: Record<string, string> = { ".mp4": "video/mp4", ".mp3": "audio/mpeg", ".m4a": "audio/mp4", ".webm": "video/webm" };

export const downloadController = {
  /** GET /api/downloads — lista jobs (widget) e dispara limpeza de expirados com throttling. */
  list: (req: Request) =>
    handle(async () => {
      const { includeExpired } = parseQuery(req, listDownloadsQuerySchema);
      void downloadService.recoverInterrupted();
      await downloadService.maybeCleanup();
      return ok(await downloadJobModel.list({ includeExpired }));
    }),

  /** POST /api/downloads/analyze — metadados, thumbnail e formatos disponíveis. */
  analyze: (req: Request) =>
    handle(async () => {
      const { url } = await parseJson(req, analyzeUrlSchema);
      return ok(await ytdlpService.analyze(url));
    }),

  /** POST /api/downloads — cria job assíncrono (202). */
  create: (req: Request) =>
    handle(async () => {
      const input = await parseJson(req, createDownloadSchema);
      return accepted(await downloadService.create(input));
    }),

  /** GET /api/downloads/[id]/file — baixa o arquivo enquanto não expirar. */
  file: (id: string) =>
    handle(async () => {
      const job = await downloadJobModel.findInternalById(id);
      if (!job) throw new AppError("NOT_FOUND", "Download não encontrado.");
      if (job.status === "EXPIRED" || job.expiresAt.getTime() <= Date.now()) {
        throw new AppError("NOT_FOUND", "Este download expirou e não está mais disponível.");
      }
      if (job.status !== "COMPLETED" || !job.filePath) {
        throw new AppError("NOT_FOUND", "O arquivo ainda não está pronto.");
      }
      const ext = path.extname(job.filePath).toLowerCase() || (job.format === "MP3" ? ".mp3" : ".mp4");
      const stem = sanitizeFilename(`${job.title ?? "download"}`).replace(/\.[^.]*$/, "") || "download";
      const suffix = job.format === "MP4" ? `-${job.quality}` : "";
      return createFileResponse({
        absolutePath: resolveStoragePath(job.filePath),
        mimeType: MIME_BY_EXT[ext] ?? "application/octet-stream",
        downloadName: `${stem}${suffix}${ext}`,
      });
    }),

  /** DELETE /api/downloads/[id] — remove job e arquivo. */
  remove: (id: string) =>
    handle(async () => {
      const job = await downloadJobModel.findInternalById(id);
      if (!job) throw new AppError("NOT_FOUND", "Download não encontrado.");
      if (downloadService.isActive(id)) throw new AppError("CONFLICT", "Aguarde o término do download para removê-lo.");
      const { filePath } = await downloadJobModel.delete(id);
      if (filePath) {
        try {
          await removeStoredFile(filePath);
        } catch (err) {
          console.warn("[downloads] falha ao remover arquivo:", err);
        }
      }
      return noContent();
    }),
};
