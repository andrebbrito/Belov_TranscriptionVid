import { getEnv } from "@/lib/env";
import { AssemblyAiTranscriptionProvider } from "@/services/transcription/assemblyai.provider";
import { DeepgramTranscriptionProvider } from "@/services/transcription/deepgram.provider";
import { LocalWhisperTranscriptionProvider } from "@/services/transcription/local-whisper.provider";
import { MockTranscriptionProvider } from "@/services/transcription/mock.provider";
import type {
  TranscriptionProvider,
  TranscriptionProviderName,
} from "@/services/transcription/transcription.interface";

/** Resolve o provider de transcrição configurado via TRANSCRIPTION_PROVIDER (padrão `mock`). */
export function createTranscriptionProvider(override?: TranscriptionProviderName): TranscriptionProvider {
  const provider = override ?? getEnv().TRANSCRIPTION_PROVIDER;
  switch (provider) {
    case "deepgram":
      return new DeepgramTranscriptionProvider();
    case "assemblyai":
      return new AssemblyAiTranscriptionProvider();
    case "local":
      return new LocalWhisperTranscriptionProvider();
    case "mock":
    default:
      return new MockTranscriptionProvider();
  }
}
