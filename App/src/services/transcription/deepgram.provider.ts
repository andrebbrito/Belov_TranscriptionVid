import { readFile } from "node:fs/promises";
import { getEnv } from "@/lib/env";
import { AppError } from "@/lib/http";
import type {
  ProviderSegment,
  TranscriptionInput,
  TranscriptionProvider,
  TranscriptionResult,
} from "@/services/transcription/transcription.interface";

type DeepgramUtterance = {
  start: number;
  end: number;
  speaker?: number;
  transcript: string;
  confidence?: number;
};

type DeepgramResponse = {
  metadata?: { duration?: number };
  results?: {
    channels?: {
      detected_language?: string;
      alternatives?: {
        transcript?: string;
        confidence?: number;
        words?: { start: number; end: number; punctuated_word?: string; word?: string; speaker?: number }[];
      }[];
    }[];
    utterances?: DeepgramUtterance[];
  };
};

/** Provider Deepgram (API HTTP pré-gravada com diarização nativa). */
export class DeepgramTranscriptionProvider implements TranscriptionProvider {
  readonly name = "deepgram" as const;

  private readonly apiKey: string;
  private readonly model: string;

  constructor(apiKey?: string, model?: string) {
    const env = getEnv();
    const resolvedKey = apiKey ?? env.DEEPGRAM_API_KEY;
    if (!resolvedKey || resolvedKey === "<sua-chave>") {
      throw new AppError("PROVIDER_ERROR", "DEEPGRAM_API_KEY não configurada no ambiente.");
    }
    this.apiKey = resolvedKey;
    this.model = model ?? env.DEEPGRAM_MODEL ?? "nova-2";
  }

  async transcribe(input: TranscriptionInput): Promise<TranscriptionResult> {
    const audioBuffer = await readFile(input.audioPath);

    const params = new URLSearchParams({
      model: this.model,
      smart_format: "true",
      punctuate: "true",
      utterances: "true",
      diarize: input.diarization ? "true" : "false",
    });

    if (input.language === "auto") {
      params.set("detect_language", "true");
    } else {
      params.set("language", input.language);
    }

    const res = await fetch(`https://api.deepgram.com/v1/listen?${params.toString()}`, {
      method: "POST",
      headers: {
        Authorization: `Token ${this.apiKey}`,
        "Content-Type": input.mimeType || "audio/wav",
      },
      body: audioBuffer,
    });

    if (!res.ok) {
      const detail = await res.text().catch(() => "");
      throw new AppError("PROVIDER_ERROR", `Deepgram retornou HTTP ${res.status}: ${detail.slice(0, 300)}`);
    }

    const payload = (await res.json()) as DeepgramResponse;
    const channel = payload.results?.channels?.[0];
    const detectedLanguage = channel?.detected_language;
    const durationMs =
      typeof payload.metadata?.duration === "number" ? Math.round(payload.metadata.duration * 1000) : undefined;

    const utterances = payload.results?.utterances ?? [];
    let segments: ProviderSegment[];

    if (utterances.length > 0) {
      segments = utterances
        .filter((u) => u.transcript.trim().length > 0)
        .map((u) => ({
          startMs: Math.round(u.start * 1000),
          endMs: Math.round(u.end * 1000),
          speakerId: input.diarization && u.speaker !== undefined ? String(u.speaker) : null,
          text: u.transcript.trim(),
          confidence: u.confidence,
        }));
    } else {
      const alt = channel?.alternatives?.[0];
      const text = alt?.transcript?.trim() ?? "";
      segments = text
        ? [
            {
              startMs: 0,
              endMs: durationMs ?? 1000,
              speakerId: input.diarization ? "0" : null,
              text,
              confidence: alt?.confidence,
            },
          ]
        : [];
    }

    return { detectedLanguage, durationMs, segments };
  }
}
