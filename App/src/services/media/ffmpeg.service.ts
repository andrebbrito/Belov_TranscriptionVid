import { execFile } from "node:child_process";
import { existsSync } from "node:fs";
import { promisify } from "node:util";
import ffmpeg from "fluent-ffmpeg";
import ffmpegStatic from "ffmpeg-static";
import { getEnv } from "@/lib/env";
import { allocateTempFilePath } from "@/lib/storage";

const execFileAsync = promisify(execFile);

export type MediaProbeResult = {
  durationSec: number | null;
  mimeType: string | null;
  hasVideo: boolean;
};

let configured = false;

/** Configura o caminho do binário FFmpeg (FFMPEG_PATH -> ffmpeg-static -> PATH). */
export function resolveFfmpegBinary(): string | null {
  const custom = getEnv().FFMPEG_PATH;
  if (custom && existsSync(custom)) return custom;
  if (typeof ffmpegStatic === "string" && ffmpegStatic.length > 0 && existsSync(ffmpegStatic)) {
    return ffmpegStatic;
  }
  return null;
}

function ensureFfmpegConfigured(): void {
  if (configured) return;
  const bin = resolveFfmpegBinary();
  if (bin) {
    ffmpeg.setFfmpegPath(bin);
  }
  configured = true;
}

/**
 * Extrai duração (em segundos) e presença de vídeo a partir do stderr de `ffmpeg -i <arquivo>`.
 * Útil como fallback quando `ffprobe` não está presente (caso do pacote `ffmpeg-static`).
 */
export function parseFfmpegProbeOutput(stderr: string): MediaProbeResult {
  const match = /Duration:\s*(\d{2}):(\d{2}):(\d{2}(?:\.\d+)?)/i.exec(stderr);
  let durationSec: number | null = null;
  if (match) {
    const hours = Number.parseInt(match[1], 10);
    const minutes = Number.parseInt(match[2], 10);
    const seconds = Number.parseFloat(match[3]);
    const total = hours * 3600 + minutes * 60 + seconds;
    if (Number.isFinite(total) && total > 0) {
      durationSec = Math.round(total * 100) / 100;
    }
  }
  const hasVideo = /Stream\s+#\d+:\d+.*Video:/i.test(stderr);
  return {
    durationSec,
    mimeType: durationSec !== null ? (hasVideo ? "video/mp4" : "audio/mpeg") : null,
    hasVideo,
  };
}

async function probeViaFfmpegStderr(filePath: string): Promise<MediaProbeResult> {
  const bin = resolveFfmpegBinary() ?? "ffmpeg";
  try {
    const { stderr } = await execFileAsync(bin, ["-hide_banner", "-i", filePath], {
      maxBuffer: 2 * 1024 * 1024,
    });
    return parseFfmpegProbeOutput(stderr ?? "");
  } catch (err) {
    // `ffmpeg -i <arquivo>` sem saída sempre encerra com código 1, mas imprime os metadados no stderr
    const stderr = (err as { stderr?: string }).stderr ?? "";
    if (stderr) {
      return parseFfmpegProbeOutput(stderr);
    }
    return { durationSec: null, mimeType: null, hasVideo: false };
  }
}

/**
 * Extrai metadados básicos de mídia (duração em segundos, presença de vídeo).
 * Tenta `ffprobe` primeiro e usa `ffmpeg -i` como fallback confiável com `ffmpeg-static`.
 */
export async function probeMedia(filePath: string): Promise<MediaProbeResult> {
  ensureFfmpegConfigured();
  const fromFfprobe = await new Promise<MediaProbeResult | null>((resolve) => {
    ffmpeg.ffprobe(filePath, (err, metadata) => {
      if (err || !metadata) {
        resolve(null);
        return;
      }
      const rawDuration = metadata.format?.duration;
      const durationSec =
        typeof rawDuration === "number" && Number.isFinite(rawDuration) && rawDuration > 0
          ? Math.round(rawDuration * 100) / 100
          : null;
      const streams = metadata.streams ?? [];
      const hasVideo = streams.some((s) => s.codec_type === "video");
      resolve({
        durationSec,
        mimeType: hasVideo ? "video/mp4" : "audio/mpeg",
        hasVideo,
      });
    });
  });

  if (fromFfprobe && fromFfprobe.durationSec !== null) {
    return fromFfprobe;
  }

  return probeViaFfmpegStderr(filePath);
}

/**
 * Converte a mídia de entrada para WAV mono 16 kHz em `storage/tmp/` para envio aos providers de transcrição.
 * Retorna o caminho absoluto do arquivo temporário gerado.
 */
export async function toTranscriptionAudio(
  inputPath: string,
  options?: { onProgress?: (percent: number) => void; signal?: AbortSignal },
): Promise<string> {
  ensureFfmpegConfigured();
  const outputPath = await allocateTempFilePath(".wav");

  return new Promise<string>((resolve, reject) => {
    if (options?.signal?.aborted) {
      reject(new Error("Conversão cancelada."));
      return;
    }

    const command = ffmpeg(inputPath)
      .noVideo()
      .audioChannels(1)
      .audioFrequency(16000)
      .audioCodec("pcm_s16le")
      .format("wav");

    const onAbort = () => {
      try {
        command.kill("SIGKILL");
      } catch {
        // Ignora erro ao matar processo já encerrado
      }
      reject(new Error("Conversão cancelada."));
    };

    options?.signal?.addEventListener("abort", onAbort, { once: true });

    command
      .on("progress", (prog: { percent?: number }) => {
        if (typeof prog.percent === "number" && Number.isFinite(prog.percent) && options?.onProgress) {
          options.onProgress(Math.max(0, Math.min(100, Math.round(prog.percent))));
        }
      })
      .on("end", () => {
        options?.signal?.removeEventListener("abort", onAbort);
        resolve(outputPath);
      })
      .on("error", (err) => {
        options?.signal?.removeEventListener("abort", onAbort);
        reject(new Error(`Falha ao converter áudio via FFmpeg: ${err.message}`));
      })
      .save(outputPath);
  });
}

export const ffmpegService = {
  resolveFfmpegBinary,
  parseFfmpegProbeOutput,
  probe: probeMedia,
  toTranscriptionAudio,
};
