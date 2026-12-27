import path from "node:path";
import type {
  ProviderSegment,
  TranscriptionInput,
  TranscriptionProvider,
  TranscriptionResult,
} from "@/services/transcription/transcription.interface";

/**
 * Provider determinístico para desenvolvimento e testes automatizados (sem chamadas de rede).
 * Simula timestamps realistas e diarização com 2 falantes quando habilitada.
 */
export class MockTranscriptionProvider implements TranscriptionProvider {
  readonly name = "mock" as const;

  async transcribe(input: TranscriptionInput): Promise<TranscriptionResult> {
    const baseName = path.basename(input.audioPath);
    const detectedLanguage = input.language === "auto" ? "pt" : input.language;

    const lines =
      detectedLanguage === "en"
        ? [
            "Welcome everyone to today's session. Let's review the key objectives and timeline.",
            "Thanks! First, we finalized the media ingestion pipeline and storage structure.",
            "Great progress. Next we will validate speaker diarization and optional translation.",
            "Agreed. Let's record the action items and share the transcript with the team.",
          ]
        : [
            `Olá pessoal, iniciando a transcrição de demonstração do arquivo ${baseName}.`,
            "Perfeito! Vamos revisar os principais pontos da reunião e os próximos passos.",
            "O pipeline assíncrono já registra timestamps precisos e separa os falantes automaticamente.",
            "Excelente. Assim que concluir, podemos revisar, exportar e compartilhar a transcrição.",
          ];

    const stepMs = 4500;
    const segments: ProviderSegment[] = lines.map((text, idx) => ({
      startMs: idx * stepMs,
      endMs: (idx + 1) * stepMs - 200,
      speakerId: input.diarization ? String(idx % 2) : null,
      text,
      confidence: 0.98,
    }));

    return {
      detectedLanguage,
      durationMs: lines.length * stepMs,
      segments,
    };
  }
}
