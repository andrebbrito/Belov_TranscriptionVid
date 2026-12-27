export type TranscriptionProviderName = "deepgram" | "assemblyai" | "local" | "mock";

export interface TranscriptionInput {
  audioPath: string;
  mimeType: string;
  language: string | "auto";
  diarization: boolean;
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
