import { rm } from "node:fs/promises";
import type { PipelineStepDTO, PipelineStepStatus } from "@/lib/dto";
import { getEnv } from "@/lib/env";
import { resolveStoragePath } from "@/lib/storage";
import { formatDuration } from "@/lib/time";
import { mediaFileModel } from "@/models/mediaFile.model";
import { transcriptSegmentModel } from "@/models/transcriptSegment.model";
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
        { id: "convert", label: "Converter áudio (FFmpeg 16 kHz mono)", status: "pending" },
        { id: "transcribe", label: "Transcrever áudio", status: "pending" },
        { id: "save", label: "Salvar segmentos no banco", status: "pending" },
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

  /** Executa todo o pipeline local de uma mídia (exportado para testes diretos). */
  async processOne(mediaFileId: string, deps: PipelineDeps = {}): Promise<void> {
    const record = await mediaFileModel.findInternalById(mediaFileId);
    if (!record) return;

    const createProvider = deps.createProvider ?? (() => createTranscriptionProvider());
    const probe = deps.probeMedia ?? ffmpegService.probe;
    const convertAudio = deps.toTranscriptionAudio ?? ffmpegService.toTranscriptionAudio;

    const abortController = new AbortController();
    this.controllers.set(mediaFileId, abortController);
    const { signal } = abortController;

    const state: JobTelemetry = {
      progress: 0,
      stage: "Iniciando processamento...",
      steps: [
        { id: "metadata", label: "Analisar mídia e duração", status: "pending" },
        { id: "convert", label: "Converter áudio (FFmpeg 16 kHz mono)", status: "pending" },
        { id: "transcribe", label: "Transcrever áudio", status: "pending" },
        { id: "save", label: "Salvar segmentos no banco", status: "pending" },
      ],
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

      const storagePath = record.storagePath;
      const mimeType = record.mimeType ?? "video/mp4";
      let durationSec = record.durationSec;

      if (!storagePath) {
        throw new Error("Nenhum arquivo de mídia disponível para transcrição.");
      }

      const sourceAbsolutePath = resolveStoragePath(storagePath);

      // 1. Extrair duração real via FFmpeg
      setStep("metadata", "active", "Lendo metadados...");
      await updateProgress(4, "Analisando duração e formato da mídia...", true);
      if (durationSec === null) {
        const metadata = await probe(sourceAbsolutePath);
        if (metadata.durationSec !== null) {
          durationSec = metadata.durationSec;
          await mediaFileModel.updatePipelineState(mediaFileId, { durationSec });
        }
      }
      setStep("metadata", "done", durationSec ? formatDuration(durationSec) : "Duração não informada");
      pushLog(durationSec ? `Duração detectada: ${formatDuration(durationSec)}` : "Metadados verificados.");
      await updateProgress(8, "Metadados analisados.", true);
      if (signal.aborted) return;

      // 2. Resolver provider e converter áudio para 16 kHz mono WAV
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

      // 3. Transcrever via provider configurado (20% -> 92%)
      const transcribeStart = 20;
      const transcribeEnd = 92;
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

      // 4. Persistir TranscriptSegment com labels de falantes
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
          translatedText: null,
          confidence: seg.confidence ?? null,
        })),
      );
      if (signal.aborted) return;

      // 5. Concluir mídia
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
