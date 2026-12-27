import { rm } from "node:fs/promises";
import { getEnv } from "@/lib/env";
import { resolveStoragePath } from "@/lib/storage";
import { mediaFileModel } from "@/models/mediaFile.model";
import { transcriptSegmentModel } from "@/models/transcriptSegment.model";
import { translationService } from "@/services/ai/translation.service";
import { ytdlpService } from "@/services/downloader/ytdlp.service";
import { ffmpegService } from "@/services/media/ffmpeg.service";
import { createTranscriptionProvider } from "@/services/transcription/transcription.factory";
import type { TranscriptionProvider } from "@/services/transcription/transcription.interface";

/** Gera rótulos humanos consistentes para cada speakerId ("Falante 1", "Falante 2", ...). */
export function buildSpeakerLabels(speakerIds: (string | null)[]): Map<string, string> {
  const map = new Map<string, string>();
  let nextNumber = 1;
  for (const id of speakerIds) {
    if (id !== null && !map.has(id)) {
      map.set(id, `Falante ${nextNumber++}`);
    }
  }
  return map;
}

export type PipelineDeps = {
  createProvider?: () => TranscriptionProvider;
  probeMedia?: typeof ffmpegService.probe;
  toTranscriptionAudio?: typeof ffmpegService.toTranscriptionAudio;
  extractAudioFromUrl?: typeof ytdlpService.extractAudioForTranscription;
  translateBatch?: typeof translationService.translateBatch;
};

class TranscriptionPipeline {
  private readonly queue: string[] = [];
  private readonly active = new Set<string>();
  private initialized = false;

  /** Recupera itens interrompidos em `PROCESSING` após reinício do servidor. */
  async recoverInterrupted(): Promise<void> {
    if (this.initialized) return;
    this.initialized = true;
    try {
      const ids = await mediaFileModel.requeueInterrupted();
      for (const id of ids) {
        this.enqueue(id);
      }
    } catch (err) {
      console.warn("[pipeline] falha ao recuperar jobs interrompidos:", err);
    }
  }

  /** Enfileira um mediaFileId para transcrição assíncrona (sem duplicar). */
  enqueue(mediaFileId: string): void {
    if (this.active.has(mediaFileId) || this.queue.includes(mediaFileId)) return;
    this.queue.push(mediaFileId);
    queueMicrotask(() => {
      void this.drain();
    });
  }

  isRunning(mediaFileId: string): boolean {
    return this.active.has(mediaFileId) || this.queue.includes(mediaFileId);
  }

  private async drain(): Promise<void> {
    const concurrency = getEnv().TRANSCRIPTION_CONCURRENCY;
    while (this.active.size < concurrency && this.queue.length > 0) {
      const nextId = this.queue.shift();
      if (!nextId) break;
      this.active.add(nextId);
      void this.processOne(nextId)
        .catch((err) => {
          console.error(`[pipeline] erro não tratado no job ${nextId}:`, err);
        })
        .finally(() => {
          this.active.delete(nextId);
          if (this.queue.length > 0) {
            void this.drain();
          }
        });
    }
  }

  /** Executa todo o pipeline de uma mídia (exportado para testes diretos). */
  async processOne(mediaFileId: string, deps: PipelineDeps = {}): Promise<void> {
    const record = await mediaFileModel.findInternalById(mediaFileId);
    if (!record) return;

    const createProvider = deps.createProvider ?? (() => createTranscriptionProvider());
    const probe = deps.probeMedia ?? ffmpegService.probe;
    const convertAudio = deps.toTranscriptionAudio ?? ffmpegService.toTranscriptionAudio;
    const extractUrl = deps.extractAudioFromUrl ?? ytdlpService.extractAudioForTranscription.bind(ytdlpService);
    const translate = deps.translateBatch ?? translationService.translateBatch.bind(translationService);

    let tempAudioPath: string | null = null;

    try {
      await mediaFileModel.updatePipelineState(mediaFileId, {
        status: "PROCESSING",
        progress: 10,
        errorMessage: null,
      });

      let storagePath = record.storagePath;
      let mimeType = record.mimeType ?? "audio/wav";
      let durationSec = record.durationSec;

      // 1. Se origem for URL e ainda não baixamos o arquivo, extrai áudio via yt-dlp
      if (record.sourceType === "URL" && !storagePath) {
        if (!record.sourceUrl) {
          throw new Error("URL de origem não informada para extração de mídia.");
        }
        await mediaFileModel.updatePipelineState(mediaFileId, { progress: 20 });
        const extracted = await extractUrl(record.sourceUrl);
        storagePath = extracted.storagePath;
        mimeType = extracted.mimeType;
        durationSec = extracted.durationSec ?? durationSec;

        await mediaFileModel.updatePipelineState(mediaFileId, {
          storagePath: extracted.storagePath,
          originalName: extracted.originalName,
          mimeType: extracted.mimeType,
          sizeBytes: extracted.sizeBytes,
          durationSec,
          ...(record.title.startsWith("Mídia de ") ? { title: extracted.title } : {}),
          progress: 35,
        });
      }

      if (!storagePath) {
        throw new Error("Nenhum arquivo de mídia disponível para transcrição.");
      }

      const sourceAbsolutePath = resolveStoragePath(storagePath);

      // 2. Extrair duração real via FFmpeg (se ainda ausente)
      if (durationSec === null) {
        const metadata = await probe(sourceAbsolutePath);
        if (metadata.durationSec !== null) {
          durationSec = metadata.durationSec;
          await mediaFileModel.updatePipelineState(mediaFileId, { durationSec });
        }
      }

      await mediaFileModel.updatePipelineState(mediaFileId, { progress: 45 });

      // 3. Resolver provider e preparar áudio mono 16kHz
      const provider = createProvider();
      let audioPathForProvider = sourceAbsolutePath;
      let providerMime = mimeType;

      if (provider.name !== "mock") {
        tempAudioPath = await convertAudio(sourceAbsolutePath);
        audioPathForProvider = tempAudioPath;
        providerMime = "audio/wav";
      } else {
        try {
          tempAudioPath = await convertAudio(sourceAbsolutePath);
          audioPathForProvider = tempAudioPath;
          providerMime = "audio/wav";
        } catch {
          // Em modo mock com arquivos sintéticos de teste, segue com o arquivo original
        }
      }

      await mediaFileModel.updatePipelineState(mediaFileId, { progress: 60 });

      // 4. Transcrever via provider configurado
      const result = await provider.transcribe({
        audioPath: audioPathForProvider,
        mimeType: providerMime,
        language: record.language,
        diarization: record.diarization,
      });

      if (durationSec === null && typeof result.durationMs === "number" && result.durationMs > 0) {
        durationSec = Math.round((result.durationMs / 1000) * 100) / 100;
      }

      await mediaFileModel.updatePipelineState(mediaFileId, { progress: 80 });

      // 5. Tradução opcional dos segmentos
      let translations: string[] | null = null;
      if (record.translateTo && result.segments.length > 0) {
        translations = await translate(
          result.segments.map((s) => s.text),
          record.translateTo,
        );
      }

      // 6. Persistir TranscriptSegment com labels de falantes
      const speakerMap = buildSpeakerLabels(result.segments.map((s) => s.speakerId));
      await transcriptSegmentModel.replaceForMedia(
        mediaFileId,
        result.segments.map((seg, idx) => ({
          index: idx,
          startMs: seg.startMs,
          endMs: seg.endMs,
          speakerId: seg.speakerId,
          speakerLabel: seg.speakerId !== null ? (speakerMap.get(seg.speakerId) ?? null) : null,
          text: seg.text,
          translatedText: translations ? (translations[idx] ?? null) : null,
          confidence: seg.confidence ?? null,
        })),
      );

      // 7. Concluir mídia
      await mediaFileModel.updatePipelineState(mediaFileId, {
        status: "COMPLETED",
        progress: 100,
        errorMessage: null,
        durationSec,
        detectedLanguage: result.detectedLanguage ?? (record.language === "auto" ? null : record.language),
        provider: provider.name,
        transcribedAt: new Date(),
      });
    } catch (err) {
      const message = err instanceof Error ? err.message : "Erro desconhecido durante a transcrição.";
      await mediaFileModel
        .updatePipelineState(mediaFileId, {
          status: "ERROR",
          errorMessage: message.slice(0, 500),
        })
        .catch(() => undefined);
    } finally {
      if (tempAudioPath) {
        await rm(tempAudioPath, { force: true }).catch(() => undefined);
      }
    }
  }
}

const globalForPipeline = globalThis as unknown as { transcriptionPipeline?: TranscriptionPipeline };

export const transcriptionPipeline =
  globalForPipeline.transcriptionPipeline ?? (globalForPipeline.transcriptionPipeline = new TranscriptionPipeline());
