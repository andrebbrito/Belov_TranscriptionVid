import { readFile } from "node:fs/promises";
import { getEnv } from "@/lib/env";
import { AppError } from "@/lib/http";
import type {
  ProviderSegment,
  TranscriptionInput,
  TranscriptionProvider,
  TranscriptionResult,
} from "@/services/transcription/transcription.interface";

type AssemblyUtterance = {
  start: number;
  end: number;
  speaker?: string;
  text: string;
  confidence?: number;
};

type AssemblyTranscriptResponse = {
  id: string;
  status: "queued" | "processing" | "completed" | "error";
  error?: string;
  language_code?: string;
  audio_duration?: number;
  text?: string;
  utterances?: AssemblyUtterance[];
};

const POLL_INTERVAL_MS = 2000;
const MAX_POLL_ATTEMPTS = 180;

/** Provider AssemblyAI (upload + criação de job + polling com diarização nativa). */
export class AssemblyAiTranscriptionProvider implements TranscriptionProvider {
  readonly name = "assemblyai" as const;

  private readonly apiKey: string;

  constructor(apiKey?: string) {
    const resolvedKey = apiKey ?? getEnv().ASSEMBLYAI_API_KEY;
    if (!resolvedKey || resolvedKey === "<sua-chave>") {
      throw new AppError("PROVIDER_ERROR", "ASSEMBLYAI_API_KEY não configurada no ambiente.");
    }
    this.apiKey = resolvedKey;
  }

  async transcribe(input: TranscriptionInput): Promise<TranscriptionResult> {
    const audioBuffer = await readFile(input.audioPath);

    // 1. Upload do áudio
    const uploadRes = await fetch("https://api.assemblyai.com/v2/upload", {
      method: "POST",
      headers: {
        Authorization: this.apiKey,
        "Content-Type": "application/octet-stream",
      },
      body: audioBuffer,
    });
    if (!uploadRes.ok) {
      throw new AppError("PROVIDER_ERROR", `AssemblyAI upload falhou (HTTP ${uploadRes.status}).`);
    }
    const { upload_url: uploadUrl } = (await uploadRes.json()) as { upload_url: string };

    // 2. Criar transcrição
    const createBody: Record<string, unknown> = {
      audio_url: uploadUrl,
      speaker_labels: input.diarization,
    };
    if (input.language === "auto") {
      createBody.language_detection = true;
    } else {
      createBody.language_code = input.language;
    }

    const createRes = await fetch("https://api.assemblyai.com/v2/transcript", {
      method: "POST",
      headers: {
        Authorization: this.apiKey,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(createBody),
    });
    if (!createRes.ok) {
      throw new AppError("PROVIDER_ERROR", `AssemblyAI falhou ao iniciar job (HTTP ${createRes.status}).`);
    }
    const created = (await createRes.json()) as AssemblyTranscriptResponse;

    // 3. Polling até conclusão
    let result = created;
    for (let attempt = 0; attempt < MAX_POLL_ATTEMPTS; attempt++) {
      if (result.status === "completed") break;
      if (result.status === "error") {
        throw new AppError("PROVIDER_ERROR", `AssemblyAI erro: ${result.error ?? "falha desconhecida"}`);
      }
      await new Promise((r) => setTimeout(r, POLL_INTERVAL_MS));
      const pollRes = await fetch(`https://api.assemblyai.com/v2/transcript/${created.id}`, {
        headers: { Authorization: this.apiKey },
      });
      if (!pollRes.ok) {
        throw new AppError("PROVIDER_ERROR", `AssemblyAI polling falhou (HTTP ${pollRes.status}).`);
      }
      result = (await pollRes.json()) as AssemblyTranscriptResponse;
    }

    if (result.status !== "completed") {
      throw new AppError("PROVIDER_ERROR", "Tempo limite excedido aguardando AssemblyAI.");
    }

    const durationMs =
      typeof result.audio_duration === "number" ? Math.round(result.audio_duration * 1000) : undefined;

    const utterances = result.utterances ?? [];
    const segments: ProviderSegment[] =
      utterances.length > 0
        ? utterances
            .filter((u) => u.text.trim().length > 0)
            .map((u) => ({
              startMs: Math.round(u.start),
              endMs: Math.round(u.end),
              speakerId: input.diarization && u.speaker ? u.speaker : null,
              text: u.text.trim(),
              confidence: u.confidence,
            }))
        : result.text?.trim()
          ? [
              {
                startMs: 0,
                endMs: durationMs ?? 1000,
                speakerId: input.diarization ? "0" : null,
                text: result.text.trim(),
              },
            ]
          : [];

    return {
      detectedLanguage: result.language_code,
      durationMs,
      segments,
    };
  }
}
