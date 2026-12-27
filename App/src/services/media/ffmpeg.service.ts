import { existsSync } from "node:fs";
import ffmpeg from "fluent-ffmpeg";
import ffmpegStatic from "ffmpeg-static";
import { getEnv } from "@/lib/env";
import { allocateTempFilePath } from "@/lib/storage";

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
 * Extrai metadados básicos de mídia (duração em segundos, presença de vídeo).
 * Em ambientes sem ffprobe disponível ou arquivo sintético de teste, retorna durationSec = null sem quebrar.
 */
export async function probeMedia(filePath: string): Promise<MediaProbeResult> {
  ensureFfmpegConfigured();
  return new Promise<MediaProbeResult>((resolve) => {
    ffmpeg.ffprobe(filePath, (err, metadata) => {
      if (err || !metadata) {
        resolve({ durationSec: null, mimeType: null, hasVideo: false });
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
}

/**
 * Converte a mídia de entrada para WAV mono 16 kHz em `storage/tmp/` para envio aos providers de transcrição.
 * Retorna o caminho absoluto do arquivo temporário gerado.
 */
export async function toTranscriptionAudio(inputPath: string): Promise<string> {
  ensureFfmpegConfigured();
  const outputPath = await allocateTempFilePath(".wav");

  return new Promise<string>((resolve, reject) => {
    ffmpeg(inputPath)
      .noVideo()
      .audioChannels(1)
      .audioFrequency(16000)
      .audioCodec("pcm_s16le")
      .format("wav")
      .on("end", () => resolve(outputPath))
      .on("error", (err) => reject(new Error(`Falha ao converter áudio via FFmpeg: ${err.message}`)))
      .save(outputPath);
  });
}

export const ffmpegService = {
  resolveFfmpegBinary,
  probe: probeMedia,
  toTranscriptionAudio,
};
