export type TranscriptionProviderName = "deepgram" | "assemblyai" | "local" | "mock";

export interface TranscriptionProgressEvent {
  /** Percentual de progresso dentro da etapa de transcrição (0 a 100). */
  percent?: number;
  /** Descrição curta do que está sendo processado agora. */
  stage?: string;
  /** Linha de log em tempo real para o painel detalhado. */
  logLine?: string;
}

export interface TranscriptionInput {
  audioPath: string;
  mimeType: string;
  language: string | "auto";
  diarization: boolean;
  durationSec?: number | null;
  onProgress?: (event: TranscriptionProgressEvent) => void;
  signal?: AbortSignal;
}

export interface ProviderSegment {
  startMs: number;
  endMs: number;
  speakerId: string | null;
  text: string;
  confidence?: number;
}

export interface TranscriptionResult {
  detectedLanguage?: string;
  durationMs?: number;
  segments: ProviderSegment[];
}

export interface TranscriptionProvider {
  readonly name: TranscriptionProviderName;
  transcribe(input: TranscriptionInput): Promise<TranscriptionResult>;
}
