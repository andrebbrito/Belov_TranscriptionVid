import { accepted, AppError, created, handle, noContent, ok, parseJson, parseQuery } from "@/lib/http";
import { removeStoredFile, saveMediaBuffer, validateMediaUpload } from "@/lib/storage";
import { fileBaseName, PLATFORM_LABEL } from "@/lib/url";
import {
  createMediaSchema,
  fromUrlSchema,
  listMediaQuerySchema,
  transcribeMediaSchema,
  transcriptionSettingsSchema,
  updateMediaSchema,
} from "@/lib/validators/media";
import { mediaFileModel } from "@/models/mediaFile.model";
import { assertSupportedUrl } from "@/services/downloader/ytdlp.service";
import { ffmpegService } from "@/services/media/ffmpeg.service";
import { transcriptionPipeline } from "@/services/transcription/pipeline.service";

export const mediaController = {
  list: (req: Request) =>
    handle(async () => {
      void transcriptionPipeline.recoverInterrupted();
      const query = parseQuery(req, listMediaQuerySchema);
      return ok(await mediaFileModel.list(query));
    }),

  create: (req: Request) =>
    handle(async () => {
      const input = await parseJson(req, createMediaSchema);
      return created(await mediaFileModel.create(input));
    }),

  upload: (req: Request) =>
    handle(async () => {
      let formData: FormData;
      try {
        formData = await req.formData();
      } catch {
        throw new AppError("VALIDATION_ERROR", "Requisição deve ser multipart/form-data.");
      }

      const fileEntry = formData.get("file");
      if (!(fileEntry instanceof File)) {
        throw new AppError("VALIDATION_ERROR", "Arquivo de mídia (campo 'file') é obrigatório.");
      }

      let rawSettings: unknown = {};
      const settingsEntry = formData.get("settings");
      if (typeof settingsEntry === "string" && settingsEntry.trim().length > 0) {
        try {
          rawSettings = JSON.parse(settingsEntry);
        } catch {
          throw new AppError("VALIDATION_ERROR", "Campo 'settings' deve ser um JSON válido.");
        }
      }
      const settings = transcriptionSettingsSchema.parse(rawSettings);

      const { mimeType } = validateMediaUpload({
        fileName: fileEntry.name,
        mimeType: fileEntry.type,
        sizeBytes: fileEntry.size,
      });

      const buffer = Buffer.from(await fileEntry.arrayBuffer());
      const saved = await saveMediaBuffer({ buffer, fileName: fileEntry.name, subdir: "media" });
      const probe = await ffmpegService.probe(saved.absolutePath);

      const media = await mediaFileModel.createWithFile({
        title: settings.title ?? (fileBaseName(fileEntry.name) || "Mídia sem título"),
        originalName: fileEntry.name,
        sourceType: settings.sourceType ?? "UPLOAD",
        storagePath: saved.storagePath,
        mimeType,
        sizeBytes: saved.sizeBytes,
        durationSec: probe.durationSec,
        language: settings.language,
        translateTo: settings.translateTo ?? null,
        diarization: settings.diarization,
        collectionId: settings.collectionId ?? null,
        tagIds: settings.tagIds,
      });

      transcriptionPipeline.enqueue(media.id);
      return accepted(media);
    }),

  fromUrl: (req: Request) =>
    handle(async () => {
      const { url, settings } = await parseJson(req, fromUrlSchema);
      const platform = assertSupportedUrl(url);

      const media = await mediaFileModel.createWithFile({
        title: settings.title ?? `Mídia de ${PLATFORM_LABEL[platform]}`,
        originalName: null,
        sourceType: "URL",
        sourceUrl: url,
        storagePath: null,
        mimeType: null,
        sizeBytes: null,
        durationSec: null,
        language: settings.language,
        translateTo: settings.translateTo ?? null,
        diarization: settings.diarization,
        collectionId: settings.collectionId ?? null,
        tagIds: settings.tagIds,
      });

      transcriptionPipeline.enqueue(media.id);
      return accepted(media);
    }),

  transcribe: (req: Request, id: string) =>
    handle(async () => {
      const existing = await mediaFileModel.findInternalById(id);
      if (!existing) throw new AppError("NOT_FOUND", "Arquivo não encontrado.");
      if (existing.status === "PROCESSING" || transcriptionPipeline.isRunning(id)) {
        throw new AppError("CONFLICT", "Transcrição já está em andamento para este arquivo.");
      }
      if (!existing.storagePath && !existing.sourceUrl) {
        throw new AppError("VALIDATION_ERROR", "Este arquivo não possui mídia física nem URL para transcrever.");
      }

      const settings = await parseJson(req, transcribeMediaSchema);
      const updated = await mediaFileModel.resetForTranscription(id, settings);
      transcriptionPipeline.enqueue(id);
      return accepted(updated);
    }),

  status: (id: string) =>
    handle(async () => {
      void transcriptionPipeline.recoverInterrupted();
      const status = await mediaFileModel.findStatus(id);
      if (!status) throw new AppError("NOT_FOUND", "Arquivo não encontrado.");
      const telemetry = transcriptionPipeline.getTelemetry(id);
      if (telemetry && (status.status === "QUEUED" || status.status === "PROCESSING")) {
        return ok({
          ...status,
          progress: Math.max(status.progress, telemetry.progress),
          stage: telemetry.stage,
          steps: telemetry.steps,
          logs: telemetry.logs,
        });
      }
      return ok({
        ...status,
        stage: telemetry?.stage ?? null,
        steps: telemetry?.steps,
        logs: telemetry?.logs,
      });
    }),

  get: (id: string) =>
    handle(async () => {
      const media = await mediaFileModel.findById(id);
      if (!media) throw new AppError("NOT_FOUND", "Arquivo não encontrado.");
      return ok(media);
    }),

  update: (req: Request, id: string) =>
    handle(async () => {
      const input = await parseJson(req, updateMediaSchema);
      return ok(await mediaFileModel.update(id, input));
    }),

  remove: (id: string) =>
    handle(async () => {
      const media = await mediaFileModel.findById(id);
      if (!media) throw new AppError("NOT_FOUND", "Arquivo não encontrado.");
      transcriptionPipeline.cancel(id);
      const { storagePath } = await mediaFileModel.delete(id);
      if (storagePath) {
        try {
          await removeStoredFile(storagePath);
        } catch (err) {
          console.warn("[media] falha ao remover arquivo físico:", err);
        }
      }
      return noContent();
    }),
};
