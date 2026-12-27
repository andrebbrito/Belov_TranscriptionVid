import { existsSync } from "node:fs";
import { readdir, stat } from "node:fs/promises";
import path from "node:path";
import YTDlpWrap from "yt-dlp-wrap";
import { getEnv } from "@/lib/env";
import { AppError } from "@/lib/http";
import { ensureStorageDirs, resolveStoragePath, sanitizeFilename, storageRoot } from "@/lib/storage";
import { detectPlatform } from "@/lib/url";

export interface DownloadAnalysis {
  url: string;
  platform: "YOUTUBE" | "X" | "TIKTOK" | "INSTAGRAM";
  title: string;
  durationSec: number | null;
  thumbnailUrl: string | null;
  formats: { format: "MP4" | "MP3"; quality: string; hasAudio: boolean; estimatedSizeBytes?: number }[];
}

export interface MediaDownloader {
  analyze(url: string): Promise<DownloadAnalysis>;
  download(params: {
    url: string;
    format: "MP4" | "MP3";
    quality: string;
    outputDir: string;
    onProgress?: (pct: number) => void;
  }): Promise<{ filePath: string; sizeBytes: number }>;
}

export interface ExtractedAudioResult {
  title: string;
  originalName: string;
  storagePath: string;
  absolutePath: string;
  mimeType: string;
  sizeBytes: number;
  durationSec: number | null;
}

function createClient(): YTDlpWrap {
  const custom = getEnv().YTDLP_PATH;
  if (custom && existsSync(custom)) {
    return new YTDlpWrap(custom);
  }
  return new YTDlpWrap();
}

const VIDEO_HEIGHTS = [360, 480, 720, 1080, 1440, 2160] as const;

type RawFormat = { height?: number | null; ext?: string; acodec?: string; vcodec?: string; filesize?: number | null; filesize_approx?: number | null; tbr?: number | null };

/**
 * Monta as opções de download a partir dos formatos reportados pelo yt-dlp: oferece apenas
 * resoluções MP4 até a maior altura disponível (todas, se a fonte não informar) e sempre MP3.
 */
export function buildFormatOptions(rawFormats: RawFormat[], durationSec?: number): DownloadAnalysis["formats"] {
  const heights = rawFormats.map((f) => f.height ?? 0).filter((h) => h > 0);
  const maxHeight = heights.length ? Math.max(...heights) : Infinity;
  const estimate = (height: number) => {
    const candidates = rawFormats.filter((f) => f.height && f.height <= height && f.vcodec !== "none");
    const best = candidates.sort((a, b) => (b.height ?? 0) - (a.height ?? 0))[0];
    const size = best?.filesize ?? best?.filesize_approx ?? (best?.tbr && durationSec ? (best.tbr * 1000 * durationSec) / 8 : null);
    return size ? Math.round(size) : undefined;
  };
  const formats: DownloadAnalysis["formats"] = VIDEO_HEIGHTS.filter((h) => h <= maxHeight || h === 360).map((h) => ({
    format: "MP4" as const,
    quality: `${h}p`,
    hasAudio: true,
    ...(estimate(h) && { estimatedSizeBytes: estimate(h) }),
  }));
  formats.push({ format: "MP3", quality: "audio", hasAudio: true });
  return formats;
}

/** Mensagem amigável para falhas do yt-dlp (binário ausente, etc.). */
export function describeYtdlpError(err: unknown): string {
  const e = err as NodeJS.ErrnoException;
  if (e?.code === "ENOENT" || /ENOENT|not found|não é reconhecido/i.test(e?.message ?? "")) {
    return "yt-dlp não encontrado. Instale o yt-dlp no PATH ou configure YTDLP_PATH no .env.";
  }
  return (e?.message ?? String(err)).split("\n").slice(-3).join(" ").trim();
}

export function assertSupportedUrl(url: string): "YOUTUBE" | "X" | "TIKTOK" | "INSTAGRAM" {
  const platform = detectPlatform(url);
  if (!platform) {
    throw new AppError(
      "UNSUPPORTED_MEDIA",
      "Domínio não suportado. Use URLs do YouTube, X (Twitter), TikTok ou Instagram.",
    );
  }
  return platform;
}

export const ytdlpService: MediaDownloader & {
  extractAudioForTranscription(url: string): Promise<ExtractedAudioResult>;
} = {
  async analyze(url: string): Promise<DownloadAnalysis> {
    const platform = assertSupportedUrl(url);
    const client = createClient();
    try {
      const raw = (await client.getVideoInfo(url)) as {
        title?: string;
        duration?: number;
        thumbnail?: string;
        formats?: { height?: number; ext?: string; acodec?: string; vcodec?: string; filesize?: number }[];
      };
      const formats = buildFormatOptions(raw.formats ?? [], raw.duration);

      return {
        url,
        platform,
        title: raw.title?.trim() || `Mídia de ${platform}`,
        durationSec: typeof raw.duration === "number" && Number.isFinite(raw.duration) ? raw.duration : null,
        thumbnailUrl: raw.thumbnail ?? null,
        formats,
      };
    } catch (err) {
      throw new AppError("PROVIDER_ERROR", `Falha ao analisar URL com yt-dlp: ${describeYtdlpError(err)}`);
    }
  },

  async download(params): Promise<{ filePath: string; sizeBytes: number }> {
    assertSupportedUrl(params.url);
    const client = createClient();
    const prefix = `${Date.now()}-${Math.random().toString(16).slice(2, 8)}`;
    const template = path.join(params.outputDir, `${prefix}-%(title).60s.%(ext)s`);

    const args: string[] = [params.url, "--no-playlist", "-o", template];
    if (params.format === "MP3") {
      args.push("-x", "--audio-format", "mp3", "--audio-quality", "0");
    } else {
      const height = Number.parseInt(params.quality.replace(/p$/i, ""), 10);
      const formatSelector = Number.isFinite(height)
        ? `bestvideo[height<=${height}][ext=mp4]+bestaudio[ext=m4a]/best[height<=${height}][ext=mp4]/best`
        : "bestvideo[ext=mp4]+bestaudio[ext=m4a]/best";
      args.push("-f", formatSelector, "--merge-output-format", "mp4");
    }

    try {
      await new Promise<void>((resolve, reject) => {
        const emitter = client.exec(args);
        emitter.on("progress", (progress: { percent?: number }) => {
          if (typeof progress.percent === "number" && params.onProgress) {
            params.onProgress(Math.max(0, Math.min(100, Math.round(progress.percent))));
          }
        });
        emitter.on("error", (err: Error) => reject(err));
        emitter.on("close", () => resolve());
      });

      const entries = await readdir(params.outputDir);
      const match = entries.find((e) => e.startsWith(`${prefix}-`));
      if (!match) {
        throw new Error("Arquivo baixado não encontrado no diretório de saída.");
      }
      const full = path.join(params.outputDir, match);
      const info = await stat(full);
      return { filePath: full, sizeBytes: info.size };
    } catch (err) {
      if (err instanceof AppError) throw err;
      throw new AppError("PROVIDER_ERROR", `Falha ao baixar mídia com yt-dlp: ${describeYtdlpError(err)}`);
    }
  },

  /** Extrai áudio de uma URL suportada diretamente para `storage/media/` para transcrição. */
  async extractAudioForTranscription(url: string): Promise<ExtractedAudioResult> {
    const platform = assertSupportedUrl(url);
    const root = storageRoot();
    await ensureStorageDirs(root);
    const mediaDir = resolveStoragePath("media", root);

    let title = `Mídia de ${platform}`;
    let durationSec: number | null = null;
    try {
      const analysis = await this.analyze(url);
      title = analysis.title;
      durationSec = analysis.durationSec;
    } catch {
      // Continua para tentativa de download mesmo se a pré-análise falhar
    }

    const { filePath, sizeBytes } = await this.download({
      url,
      format: "MP3",
      quality: "audio",
      outputDir: mediaDir,
    });

    const fileName = sanitizeFilename(path.basename(filePath));
    const storagePath = `media/${path.basename(filePath)}`;
    return {
      title,
      originalName: fileName,
      storagePath,
      absolutePath: filePath,
      mimeType: "audio/mpeg",
      sizeBytes,
      durationSec,
    };
  },
};
