import { rm } from "node:fs/promises";
import type { PipelineStepDTO, PipelineStepStatus } from "@/lib/dto";
import { getEnv } from "@/lib/env";
import { resolveStoragePath } from "@/lib/storage";
import { formatDuration } from "@/lib/time";
import { mediaFileModel } from "@/models/mediaFile.model";
import { transcriptSegmentModel } from "@/models/transcriptSegment.model";
import { translationService } from "@/services/ai/translation.service";
import { ytdlpService } from "@/services/downloader/ytdlp.service";
import { ffmpegService } from "@/services/media/ffmpeg.service";
import { createTranscriptionProvider } from "@/services/transcription/transcription.factory";
import type { TranscriptionProvider } from "@/services/transcription/transcription.interface";

const MAX_LOG_LINES = 40;
const DB_PROGRESS_THROTTLE_MS = 1000;

export type JobTelemetry = {
  progress: number;
  stage: string;
  steps: PipelineStepDTO[];
  logs: string[];
};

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
  private readonly controllers = new Map<string, AbortController>();
  private readonly telemetry = new Map<string, JobTelemetry>();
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

  /** Retorna a telemetria em tempo real de um job (ou null se não houver em memória). */
  getTelemetry(mediaFileId: string): JobTelemetry | null {
    const data = this.telemetry.get(mediaFileId);
    if (!data) return null;
    return {
      progress: data.progress,
      stage: data.stage,
      steps: data.steps.map((s) => ({ ...s })),
      logs: [...data.logs],
    };
  }

  /** Cancela um job na fila ou em execução (encerra processos filhos imediatamente). */
  cancel(mediaFileId: string): void {
    const idx = this.queue.indexOf(mediaFileId);
    if (idx >= 0) this.queue.splice(idx, 1);
    const ctrl = this.controllers.get(mediaFileId);
    if (ctrl) {
      ctrl.abort();
      this.controllers.delete(mediaFileId);
    }
    this.telemetry.delete(mediaFileId);
  }

  /** Enfileira um mediaFileId para transcrição assíncrona (sem duplicar). */
  enqueue(mediaFileId: string): void {
    if (this.active.has(mediaFileId) || this.queue.includes(mediaFileId)) return;
    this.telemetry.set(mediaFileId, {
      progress: 0,
      stage: "Na fila aguardando início...",
      steps: [
        { id: "metadata", label: "Analisar mídia e duração", status: "pending" },
        { id: "convert", label: "Preparar áudio (16 kHz mono)", status: "pending" },
        { id: "transcribe", label: "Transcrever áudio", status: "pending" },
        { id: "save", label: "Salvar segmentos da transcrição", status: "pending" },
      ],
      logs: ["Arquivo adicionado à fila de processamento."],
    });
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
          this.controllers.delete(nextId);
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

    const abortController = new AbortController();
    this.controllers.set(mediaFileId, abortController);
    const { signal } = abortController;

    const needsUrlExtract = record.sourceType === "URL" && !record.storagePath;
    const needsTranslation = Boolean(record.translateTo);

    const steps: PipelineStepDTO[] = [
      ...(needsUrlExtract ? [{ id: "url", label: "Baixar áudio do link", status: "pending" as const }] : []),
      { id: "metadata", label: "Analisar mídia e duração", status: "pending" },
      { id: "convert", label: "Converter áudio (FFmpeg 16 kHz mono)", status: "pending" },
      { id: "transcribe", label: "Transcrever áudio", status: "pending" },
      ...(needsTranslation ? [{ id: "translate", label: `Traduzir para ${record.translateTo?.toUpperCase()}`, status: "pending" as const }] : []),
      { id: "save", label: "Salvar segmentos no banco", status: "pending" },
    ];

    const state: JobTelemetry = {
      progress: 0,
      stage: "Iniciando processamento...",
      steps,
      logs: ["Iniciando pipeline de transcrição..."],
    };
    this.telemetry.set(mediaFileId, state);

    let lastDbProgress = -1;
    let lastDbPersistAt = 0;

    const pushLog = (line: string) => {
      const clean = line.trim();
      if (!clean) return;
      state.logs.push(clean);
      if (state.logs.length > MAX_LOG_LINES) {
        state.logs.splice(0, state.logs.length - MAX_LOG_LINES);
      }
    };

    const setStep = (stepId: string, status: PipelineStepStatus, detail?: string) => {
      const target = state.steps.find((s) => s.id === stepId);
      if (target) {
        target.status = status;
        if (detail !== undefined) target.detail = detail;
      }
    };

    const updateProgress = async (progress: number, stage: string, forceDb = false) => {
      if (signal.aborted) return;
      const clamped = Math.max(0, Math.min(100, Math.round(progress)));
      state.progress = Math.max(state.progress, clamped);
      state.stage = stage;

      const now = Date.now();
      if (forceDb || (state.progress !== lastDbProgress && now - lastDbPersistAt >= DB_PROGRESS_THROTTLE_MS)) {
        lastDbProgress = state.progress;
        lastDbPersistAt = now;
        await mediaFileModel.updatePipelineState(mediaFileId, { progress: state.progress }).catch(() => undefined);
      }
    };

    let tempAudioPath: string | null = null;

    try {
      await mediaFileModel.updatePipelineState(mediaFileId, {
        status: "PROCESSING",
        progress: 0,
        errorMessage: null,
      });

      let storagePath = record.storagePath;
      let mimeType = record.mimeType ?? "audio/wav";
      let durationSec = record.durationSec;

      // 1. Extração de áudio por URL (quando aplicável)
      if (needsUrlExtract) {
        if (!record.sourceUrl) {
          throw new Error("URL de origem não informada para extração de mídia.");
        }
        setStep("url", "active", "Baixando mídia da URL...");
        pushLog(`Baixando áudio de ${record.sourceUrl}`);
        await updateProgress(2, "Baixando áudio da URL...", true);

        const extracted = await extractUrl(record.sourceUrl);
        if (signal.aborted) return;

        storagePath = extracted.storagePath;
        mimeType = extracted.mimeType;
        durationSec = extracted.durationSec ?? durationSec;

        setStep("url", "done", `${Math.max(1, Math.round(extracted.sizeBytes / (1024 * 1024)))} MB`);
        pushLog(`Áudio baixado: ${extracted.title}`);
        await mediaFileModel.updatePipelineState(mediaFileId, {
          storagePath: extracted.storagePath,
          originalName: extracted.originalName,
          mimeType: extracted.mimeType,
          sizeBytes: extracted.sizeBytes,
          durationSec,
          ...(record.title.startsWith("Mídia de ") ? { title: extracted.title } : {}),
          progress: 10,
        });
        state.progress = 10;
      }

      if (!storagePath) {
        throw new Error("Nenhum arquivo de mídia disponível para transcrição.");
      }

      const sourceAbsolutePath = resolveStoragePath(storagePath);

      // 2. Extrair duração real via FFmpeg
      setStep("metadata", "active", "Lendo metadados...");
      await updateProgress(needsUrlExtract ? 12 : 4, "Analisando duração e formato da mídia...", true);
      if (durationSec === null) {
        const metadata = await probe(sourceAbsolutePath);
        if (metadata.durationSec !== null) {
          durationSec = metadata.durationSec;
          await mediaFileModel.updatePipelineState(mediaFileId, { durationSec });
        }
      }
      setStep("metadata", "done", durationSec ? formatDuration(durationSec) : "Duração não informada");
      pushLog(durationSec ? `Duração detectada: ${formatDuration(durationSec)}` : "Metadados verificados.");
      await updateProgress(needsUrlExtract ? 15 : 8, "Metadados analisados.", true);
      if (signal.aborted) return;

      // 3. Resolver provider e converter áudio para 16 kHz mono WAV
      const provider = createProvider();
      setStep("convert", "active", "Convertendo para WAV 16 kHz mono...");
      pushLog(`Convertendo áudio com FFmpeg (provider: ${provider.name})...`);
      const convertStart = state.progress;
      const convertEnd = 20;

      let audioPathForProvider = sourceAbsolutePath;
      let providerMime = mimeType;

      const onConvertProgress = (pct: number) => {
        const mapped = convertStart + ((convertEnd - convertStart) * pct) / 100;
        setStep("convert", "active", `${pct}%`);
        void updateProgress(mapped, `Convertendo áudio (FFmpeg: ${pct}%)...`);
      };

      if (provider.name !== "mock") {
        tempAudioPath = await convertAudio(sourceAbsolutePath, { onProgress: onConvertProgress, signal });
        audioPathForProvider = tempAudioPath;
        providerMime = "audio/wav";
      } else {
        try {
          tempAudioPath = await convertAudio(sourceAbsolutePath, { onProgress: onConvertProgress, signal });
          audioPathForProvider = tempAudioPath;
          providerMime = "audio/wav";
        } catch {
          // Em modo mock com arquivos sintéticos de teste, segue com o arquivo original
        }
      }
      if (signal.aborted) return;
      setStep("convert", "done", "Áudio otimizado");
      pushLog("Áudio convertido com sucesso.");
      await updateProgress(convertEnd, `Iniciando transcrição (${provider.name})...`, true);

      // 4. Transcrever via provider configurado (20% -> 88%)
      const transcribeStart = 20;
      const transcribeEnd = needsTranslation ? 85 : 92;
      setStep("transcribe", "active", `Provider: ${provider.name}`);

      const result = await provider.transcribe({
        audioPath: audioPathForProvider,
        mimeType: providerMime,
        language: record.language,
        diarization: record.diarization,
        durationSec,
        signal,
        onProgress: (ev) => {
          if (signal.aborted) return;
          if (ev.logLine) pushLog(ev.logLine);
          if (ev.stage) setStep("transcribe", "active", ev.stage);
          if (typeof ev.percent === "number") {
            const mapped = transcribeStart + ((transcribeEnd - transcribeStart) * ev.percent) / 100;
            void updateProgress(mapped, ev.stage ?? `Transcrevendo áudio (${ev.percent}%)...`);
          } else if (ev.stage) {
            state.stage = ev.stage;
          }
        },
      });
      if (signal.aborted) return;

      if (durationSec === null && typeof result.durationMs === "number" && result.durationMs > 0) {
        durationSec = Math.round((result.durationMs / 1000) * 100) / 100;
      }

      setStep("transcribe", "done", `${result.segments.length} trechos`);
      pushLog(`Transcrição concluída: ${result.segments.length} trechos extraídos.`);
      await updateProgress(transcribeEnd, "Transcrição concluída.", true);

      // 5. Tradução opcional dos segmentos
      let translations: string[] | null = null;
      if (record.translateTo && result.segments.length > 0) {
        setStep("translate", "active", `Traduzindo ${result.segments.length} trechos...`);
        pushLog(`Traduzindo transcrição para ${record.translateTo.toUpperCase()}...`);
        await updateProgress(88, `Traduzindo segmentos para ${record.translateTo.toUpperCase()}...`, true);

        translations = await translate(
          result.segments.map((s) => s.text),
          record.translateTo,
        );
        if (signal.aborted) return;
        setStep("translate", "done", "Concluída");
        pushLog("Tradução concluída.");
      }

      // 6. Persistir TranscriptSegment com labels de falantes
      setStep("save", "active", "Gravando no banco de dados...");
      await updateProgress(95, "Salvando segmentos da transcrição...", true);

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
      if (signal.aborted) return;

      // 7. Concluir mídia
      setStep("save", "done", `${result.segments.length} salvos`);
      state.progress = 100;
      state.stage = "Transcrição concluída!";
      pushLog("Processo finalizado com sucesso.");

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
      if (signal.aborted) return;
      const message = err instanceof Error ? err.message : "Erro desconhecido durante a transcrição.";
      const activeStep = state.steps.find((s) => s.status === "active");
      if (activeStep) {
        activeStep.status = "error";
        activeStep.detail = message.slice(0, 120);
      }
      state.stage = "Falha na transcrição";
      pushLog(`ERRO: ${message}`);
      await mediaFileModel
        .updatePipelineState(mediaFileId, {
          status: "ERROR",
          errorMessage: message.slice(0, 500),
        })
        .catch(() => undefined);
    } finally {
      this.controllers.delete(mediaFileId);
      if (tempAudioPath) {
        await rm(tempAudioPath, { force: true }).catch(() => undefined);
      }
      // Mantém a telemetria por alguns minutos após término para leitura final do poller
      setTimeout(() => {
        if (!this.active.has(mediaFileId)) {
          this.telemetry.delete(mediaFileId);
        }
      }, 5 * 60 * 1000).unref?.();
    }
  }
}

const globalForPipeline = globalThis as unknown as { transcriptionPipeline?: TranscriptionPipeline };

export const transcriptionPipeline =
  globalForPipeline.transcriptionPipeline ?? (globalForPipeline.transcriptionPipeline = new TranscriptionPipeline());
