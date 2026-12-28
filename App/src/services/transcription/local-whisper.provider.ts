import { execFile, spawn } from "node:child_process";
import { mkdtemp, readFile, rm } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { getEnv } from "@/lib/env";
import { AppError } from "@/lib/http";
import { formatDuration } from "@/lib/time";
import { ffmpegService } from "@/services/media/ffmpeg.service";
import type {
  ProviderSegment,
  TranscriptionInput,
  TranscriptionProvider,
  TranscriptionResult,
} from "@/services/transcription/transcription.interface";

type WhisperJsonOutput = {
  language?: string;
  segments?: { start: number; end: number; text: string }[];
  text?: string;
};

export type ParsedWhisperLine =
  | { type: "segment"; endSec: number; timestampLabel: string; text: string }
  | { type: "language"; language: string }
  | { type: "download"; percent: number }
  | { type: "info"; message: string };

function parseTimestampToSeconds(ts: string): number | null {
  const parts = ts.split(":");
  if (parts.length === 2) {
    const m = Number.parseInt(parts[0], 10);
    const s = Number.parseFloat(parts[1]);
    return Number.isFinite(m) && Number.isFinite(s) ? m * 60 + s : null;
  }
  if (parts.length === 3) {
    const h = Number.parseInt(parts[0], 10);
    const m = Number.parseInt(parts[1], 10);
    const s = Number.parseFloat(parts[2]);
    return Number.isFinite(h) && Number.isFinite(m) && Number.isFinite(s) ? h * 3600 + m * 60 + s : null;
  }
  return null;
}

/** Interpreta uma linha emitida pelo CLI do Whisper (`--verbose True`). */
export function parseWhisperOutputLine(rawLine: string): ParsedWhisperLine | null {
  const line = rawLine.trim();
  if (!line) return null;

  // Ex.: [00:00.000 --> 00:05.200] Olá pessoal
  // ou  [01:02:10.000 --> 01:02:15.500] ...
  const segMatch = /^\[(\d{2}:\d{2}(?::\d{2})?\.\d+)\s*-->\s*(\d{2}:\d{2}(?::\d{2})?\.\d+)\]\s*(.*)$/.exec(line);
  if (segMatch) {
    const endSec = parseTimestampToSeconds(segMatch[2]);
    if (endSec !== null) {
      return {
        type: "segment",
        endSec,
        timestampLabel: segMatch[2].replace(/\.\d+$/, ""),
        text: segMatch[3].trim(),
      };
    }
  }

  const langMatch = /^Detected language:\s*(.+)$/i.exec(line);
  if (langMatch) {
    return { type: "language", language: langMatch[1].trim() };
  }

  // Barra tqdm de download do modelo (ex.: " 42%|####      | 60.5M/139M ...")
  const dlMatch = /(\d{1,3})%\|/.exec(line);
  if (dlMatch) {
    const pct = Number.parseInt(dlMatch[1], 10);
    if (Number.isFinite(pct) && pct >= 0 && pct <= 100) {
      return { type: "download", percent: pct };
    }
  }

  // Ignora ruído técnico inofensivo de FP16 em CPU
  if (/FP16 is not supported on CPU/i.test(line)) {
    return { type: "info", message: "Executando Whisper em CPU (FP32)..." };
  }

  return null;
}

/**
 * Monta o ambiente do processo filho do Whisper garantindo UTF-8, saída sem buffer
 * e o diretório do binário FFmpeg (`FFMPEG_PATH` ou `ffmpeg-static`) no início do `PATH`.
 */
export function buildWhisperEnv(
  baseEnv: Record<string, string | undefined> = process.env,
  ffmpegBinary: string | null = ffmpegService.resolveFfmpegBinary(),
): NodeJS.ProcessEnv {
  const env: NodeJS.ProcessEnv = {
    ...(baseEnv as NodeJS.ProcessEnv),
    PYTHONIOENCODING: "utf-8",
    PYTHONUNBUFFERED: "1",
  };
  if (ffmpegBinary) {
    const ffmpegDir = path.dirname(ffmpegBinary);
    const pathKey = Object.keys(env).find((k) => k.toLowerCase() === "path") ?? "PATH";
    const currentPath = env[pathKey] ?? "";
    const parts = currentPath.split(path.delimiter).filter(Boolean);
    if (!parts.some((p) => p.toLowerCase() === ffmpegDir.toLowerCase())) {
      env[pathKey] = currentPath ? `${ffmpegDir}${path.delimiter}${currentPath}` : ffmpegDir;
    }
  }
  return env;
}

function killProcessTree(pid: number | undefined): void {
  if (!pid) return;
  if (process.platform === "win32") {
    execFile("taskkill", ["/PID", String(pid), "/T", "/F"], () => undefined);
  } else {
    try {
      process.kill(pid, "SIGKILL");
    } catch {
      // Processo já encerrado
    }
  }
}

/** Provider Whisper local via CLI (`LOCAL_WHISPER_COMMAND`) com progresso ao vivo via stdout. */
export class LocalWhisperTranscriptionProvider implements TranscriptionProvider {
  readonly name = "local" as const;

  private readonly command: string;
  private readonly model: string;

  constructor(command?: string, model?: string) {
    const env = getEnv();
    this.command = command ?? env.LOCAL_WHISPER_COMMAND ?? "whisper";
    this.model = model ?? env.LOCAL_WHISPER_MODEL ?? "base";
  }

  async transcribe(input: TranscriptionInput): Promise<TranscriptionResult> {
    if (input.signal?.aborted) {
      throw new Error("Transcrição cancelada.");
    }

    const outDir = await mkdtemp(path.join(os.tmpdir(), "belov-whisper-"));
    try {
      const args = [
        input.audioPath,
        "--model",
        this.model,
        "--verbose",
        "True",
        "--output_format",
        "json",
        "--output_dir",
        outDir,
      ];
      if (input.language !== "auto") {
        args.push("--language", input.language);
      }

      input.onProgress?.({
        percent: 0,
        stage: `Carregando modelo Whisper (${this.model})...`,
        logLine: `Iniciando Whisper local (modelo: ${this.model})`,
      });

      await new Promise<void>((resolve, reject) => {
        const child = spawn(this.command, args, {
          env: buildWhisperEnv(),
          windowsHide: true,
        });

        let stderrTail = "";
        let stdoutBuf = "";
        let stderrBuf = "";
        let settled = false;
        let segmentCount = 0;

        const finish = (err?: Error) => {
          if (settled) return;
          settled = true;
          input.signal?.removeEventListener("abort", onAbort);
          if (err) reject(err);
          else resolve();
        };

        const onAbort = () => {
          killProcessTree(child.pid);
          finish(new Error("Transcrição cancelada pelo usuário."));
        };

        input.signal?.addEventListener("abort", onAbort, { once: true });

        const handleLine = (line: string) => {
          const parsed = parseWhisperOutputLine(line);
          if (!parsed) return;

          if (parsed.type === "segment") {
            segmentCount += 1;
            const durationSec = input.durationSec && input.durationSec > 0 ? input.durationSec : null;
            const pct = durationSec
              ? Math.max(1, Math.min(99, Math.round((parsed.endSec / durationSec) * 100)))
              : Math.min(95, segmentCount * 2);
            const totalLabel = durationSec ? ` / ${formatDuration(durationSec)}` : "";
            const preview = parsed.text.length > 90 ? `${parsed.text.slice(0, 90)}…` : parsed.text;
            input.onProgress?.({
              percent: pct,
              stage: `Transcrevendo áudio (${formatDuration(parsed.endSec)}${totalLabel})`,
              logLine: `[${parsed.timestampLabel}] ${preview}`,
            });
          } else if (parsed.type === "language") {
            input.onProgress?.({
              stage: `Idioma detectado: ${parsed.language}. Transcrevendo...`,
              logLine: `Idioma detectado: ${parsed.language}`,
            });
          } else if (parsed.type === "download") {
            input.onProgress?.({
              percent: Math.min(5, Math.round(parsed.percent * 0.05)),
              stage: `Baixando modelo Whisper (${parsed.percent}%)...`,
            });
          } else if (parsed.type === "info") {
            input.onProgress?.({ logLine: parsed.message });
          }
        };

        const consumeChunk = (buf: string, chunk: Buffer): string => {
          const combined = buf + chunk.toString("utf8");
          const lines = combined.split(/\r\n|\n|\r/);
          const rest = lines.pop() ?? "";
          for (const l of lines) handleLine(l);
          return rest;
        };

        child.stdout?.on("data", (chunk: Buffer) => {
          stdoutBuf = consumeChunk(stdoutBuf, chunk);
        });

        child.stderr?.on("data", (chunk: Buffer) => {
          const text = chunk.toString("utf8");
          stderrTail = (stderrTail + text).slice(-1500);
          stderrBuf = consumeChunk(stderrBuf, chunk);
        });

        child.on("error", (err) => {
          finish(new AppError("PROVIDER_ERROR", `Falha ao executar Whisper local (${this.command}): ${err.message}`));
        });

        child.on("close", (code) => {
          if (stdoutBuf.trim()) handleLine(stdoutBuf);
          if (stderrBuf.trim()) handleLine(stderrBuf);
          if (code === 0) {
            finish();
          } else {
            finish(
              new AppError(
                "PROVIDER_ERROR",
                `Whisper local encerrou com código ${code ?? "desconhecido"}: ${stderrTail.trim().slice(-300)}`,
              ),
            );
          }
        });
      });

      const stem = path.basename(input.audioPath, path.extname(input.audioPath));
      const jsonPath = path.join(outDir, `${stem}.json`);
      const raw = JSON.parse(await readFile(jsonPath, "utf8")) as WhisperJsonOutput;

      const segments: ProviderSegment[] = (raw.segments ?? [])
        .filter((s) => s.text.trim().length > 0)
        .map((s) => ({
          startMs: Math.round(s.start * 1000),
          endMs: Math.round(s.end * 1000),
          speakerId: null,
          text: s.text.trim(),
        }));

      const lastEnd = segments.length > 0 ? segments[segments.length - 1].endMs : undefined;
      return {
        detectedLanguage: raw.language,
        durationMs: lastEnd,
        segments,
      };
    } finally {
      await rm(outDir, { recursive: true, force: true });
    }
  }
}
