import { mkdtemp, readdir, rm, stat, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

const store = new Map<string, Record<string, unknown>>();

vi.mock("@/models/downloadJob.model", () => ({
  downloadJobModel: {
    create: vi.fn(async (data: Record<string, unknown>) => {
      const job = { id: `j${store.size + 1}`, status: "QUEUED", progress: 0, title: null, filePath: null, ...data };
      store.set(job.id as string, job);
      return job;
    }),
    findInternalById: vi.fn(async (id: string) => store.get(id) ?? null),
    update: vi.fn(async (id: string, data: Record<string, unknown>) => {
      store.set(id, { ...store.get(id), ...data });
    }),
    findExpired: vi.fn(async (now: Date) =>
      [...store.values()]
        .filter((j) => (j.expiresAt as Date) <= now && j.status !== "EXPIRED")
        .map((j) => ({ id: j.id as string, filePath: (j.filePath as string) ?? null })),
    ),
    markExpired: vi.fn(async (ids: string[]) => {
      for (const id of ids) store.set(id, { ...store.get(id), status: "EXPIRED", filePath: null });
      return ids.length;
    }),
    findInterrupted: vi.fn(async () => []),
  },
}));

import { resetEnvCache } from "@/lib/env";
import { createDownloadSchema } from "@/lib/validators/download";
import { computeExpiresAt, downloadService } from "@/services/downloader/download.service";
import { buildFormatOptions, describeYtdlpError, type MediaDownloader } from "@/services/downloader/ytdlp.service";

let storageDir: string;

beforeAll(async () => {
  storageDir = await mkdtemp(path.join(os.tmpdir(), "belov-dl-"));
});
afterAll(async () => {
  await rm(storageDir, { recursive: true, force: true });
});

beforeEach(() => {
  store.clear();
  process.env.DATABASE_URL = "file:./dev.db";
  process.env.STORAGE_DIR = storageDir;
  process.env.DOWNLOAD_RETENTION_DAYS = "7";
  resetEnvCache();
});

function fakeDownloader(opts: { fail?: boolean } = {}): MediaDownloader {
  return {
    analyze: vi.fn(async (url: string) => ({
      url,
      platform: "YOUTUBE" as const,
      title: "Vídeo de teste",
      durationSec: 42,
      thumbnailUrl: "https://i.ytimg.com/x.jpg",
      formats: [],
    })),
    download: vi.fn(async (params) => {
      if (opts.fail) throw new Error("ERROR: Video unavailable");
      params.onProgress?.(10);
      params.onProgress?.(55);
      const filePath = path.join(params.outputDir, `123-video.${params.format === "MP3" ? "mp3" : "mp4"}`);
      await writeFile(filePath, Buffer.alloc(64));
      return { filePath, sizeBytes: 64 };
    }),
  };
}

describe("validação e formatos", () => {
  it("valida combinação formato/qualidade", () => {
    expect(createDownloadSchema.safeParse({ url: "https://youtu.be/x", format: "MP4", quality: "2160p" }).success).toBe(true);
    expect(createDownloadSchema.safeParse({ url: "https://youtu.be/x", format: "MP3", quality: "audio" }).success).toBe(true);
    expect(createDownloadSchema.safeParse({ url: "https://youtu.be/x", format: "MP3", quality: "720p" }).success).toBe(false);
    expect(createDownloadSchema.safeParse({ url: "https://youtu.be/x", format: "MP4", quality: "8k" }).success).toBe(false);
  });

  it("oferece MP4 até a maior resolução disponível e sempre MP3", () => {
    const opts = buildFormatOptions([{ height: 720, vcodec: "avc1", filesize: 1000 }, { height: 1080, vcodec: "avc1" }], 60);
    expect(opts.map((o) => o.quality)).toEqual(["360p", "480p", "720p", "1080p", "audio"]);
    expect(buildFormatOptions([]).map((o) => o.quality)).toEqual(["360p", "480p", "720p", "1080p", "1440p", "2160p", "audio"]);
  });

  it("explica ausência do binário yt-dlp", () => {
    expect(describeYtdlpError(Object.assign(new Error("spawn yt-dlp ENOENT"), { code: "ENOENT" }))).toMatch(/YTDLP_PATH/);
  });

  it("expiração padrão é createdAt + 7 dias", () => {
    const from = new Date("2026-12-27T10:00:00Z");
    expect(computeExpiresAt(from).toISOString()).toBe("2027-01-03T10:00:00.000Z");
  });
});

describe("downloadService", () => {
  it("cria job com expiração de 7 dias e conclui download com metadados e progresso", async () => {
    downloadService.downloader = fakeDownloader();
    const before = Date.now();
    const job = await downloadService.create({ url: "https://www.youtube.com/watch?v=abc", format: "MP4", quality: "1080p" });
    const expires = (store.get(job.id)!.expiresAt as Date).getTime();
    expect(expires - before).toBeGreaterThanOrEqual(7 * 86_400_000 - 1000);
    expect(store.get(job.id)!.platform).toBe("YOUTUBE");

    await downloadService.process(job.id);
    const done = store.get(job.id)!;
    expect(done).toMatchObject({ status: "COMPLETED", progress: 100, title: "Vídeo de teste", filePath: "downloads/123-video.mp4", fileSizeBytes: 64 });
    expect(done.completedAt).toBeInstanceOf(Date);
  });

  it("registra erro do provider sem lançar exceção", async () => {
    downloadService.downloader = fakeDownloader({ fail: true });
    const job = await downloadService.create({ url: "https://x.com/u/status/1", format: "MP3", quality: "audio" });
    await downloadService.process(job.id);
    expect(store.get(job.id)).toMatchObject({ status: "ERROR", errorMessage: "ERROR: Video unavailable" });
  });

  it("rejeita domínio não suportado", async () => {
    await expect(downloadService.create({ url: "https://vimeo.com/1", format: "MP4", quality: "720p" })).rejects.toMatchObject({
      code: "UNSUPPORTED_MEDIA",
    });
  });

  it("limpeza remove arquivos expirados e mantém histórico como EXPIRED", async () => {
    downloadService.downloader = fakeDownloader();
    const job = await downloadService.create({ url: "https://www.tiktok.com/@a/video/1", format: "MP4", quality: "720p" });
    await downloadService.process(job.id);
    const file = path.join(storageDir, store.get(job.id)!.filePath as string);
    expect((await stat(file)).isFile()).toBe(true);

    expect(await downloadService.cleanupExpired(new Date())).toBe(0);
    const eightDaysLater = new Date(Date.now() + 8 * 86_400_000);
    expect(await downloadService.cleanupExpired(eightDaysLater)).toBe(1);
    expect(store.get(job.id)).toMatchObject({ status: "EXPIRED", filePath: null });
    expect(await readdir(path.join(storageDir, "downloads"))).not.toContain("123-video.mp4");
  });
});
