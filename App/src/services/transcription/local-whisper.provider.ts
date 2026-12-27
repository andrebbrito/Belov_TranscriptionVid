import { execFile } from "node:child_process";
import { mkdtemp, readFile, rm } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { promisify } from "node:util";
import { getEnv } from "@/lib/env";
import { AppError } from "@/lib/http";
import type {
  ProviderSegment,
  TranscriptionInput,
  TranscriptionProvider,
  TranscriptionResult,
} from "@/services/transcription/transcription.interface";

const execFileAsync = promisify(execFile);

type WhisperJsonOutput = {
  language?: string;
  segments?: { start: number; end: number; text: string }[];
  text?: string;
};

/** Provider Whisper local via CLI (`LOCAL_WHISPER_COMMAND`). Não oferece diarização nativa. */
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
    const outDir = await mkdtemp(path.join(os.tmpdir(), "belov-whisper-"));
    try {
      const args = [
        input.audioPath,
        "--model",
        this.model,
        "--output_format",
        "json",
        "--output_dir",
        outDir,
      ];
      if (input.language !== "auto") {
        args.push("--language", input.language);
      }

      try {
        await execFileAsync(this.command, args, { maxBuffer: 10 * 1024 * 1024 });
      } catch (err) {
        throw new AppError(
          "PROVIDER_ERROR",
          `Falha ao executar Whisper local (${this.command}): ${(err as Error).message}`,
        );
      }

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
