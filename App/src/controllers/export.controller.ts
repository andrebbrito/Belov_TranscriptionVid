import { AppError, handle, parseJson } from "@/lib/http";
import { contentDisposition } from "@/lib/range";
import { resolveStoragePath } from "@/lib/storage";
import { exportOptionsSchema } from "@/lib/validators/transcript";
import { mediaFileModel } from "@/models/mediaFile.model";
import { summaryModel } from "@/models/summary.model";
import { transcriptSegmentModel } from "@/models/transcriptSegment.model";
import { assertImplementedFormat, exportService } from "@/services/export/export.service";
import { createFileResponse } from "@/services/media/stream.service";

/** Resolve caminho absoluto e MIME da mídia original de um arquivo (404 se não houver mídia física). */
export async function resolveMediaFile(id: string): Promise<{ absolutePath: string; mimeType: string; name: string }> {
  const media = await mediaFileModel.findInternalById(id);
  if (!media) throw new AppError("NOT_FOUND", "Arquivo não encontrado.");
  if (!media.storagePath) throw new AppError("NOT_FOUND", "Este arquivo ainda não possui mídia armazenada.");
  const ext = media.storagePath.includes(".") ? media.storagePath.slice(media.storagePath.lastIndexOf(".")) : "";
  return {
    absolutePath: resolveStoragePath(media.storagePath),
    mimeType: media.mimeType ?? "application/octet-stream",
    name: media.originalName ?? `${media.title}${ext}`,
  };
}

export const exportController = {
  /** POST /api/media/[id]/export — gera e devolve o arquivo exportado. */
  export: (req: Request, id: string) =>
    handle(async () => {
      const options = assertImplementedFormat(await parseJson(req, exportOptionsSchema));
      const media = await mediaFileModel.findById(id);
      if (!media) throw new AppError("NOT_FOUND", "Arquivo não encontrado.");
      const segments = await transcriptSegmentModel.listByMedia(id);
      if (segments.length === 0) {
        throw new AppError("VALIDATION_ERROR", "Este arquivo ainda não possui transcrição para exportar.");
      }
      const summary = options.includeSummary ? await summaryModel.latestForMedia(id) : null;

      const result = await exportService.export({ media, segments, summary: summary?.content }, options);
      return new Response(new Uint8Array(result.buffer), {
        status: 200,
        headers: {
          "Content-Type": result.mimeType,
          "Content-Length": String(result.buffer.byteLength),
          "Content-Disposition": contentDisposition(result.fileName),
          "Cache-Control": "no-store",
        },
      });
    }),

  /** GET /api/media/[id]/file — download da mídia original. */
  originalFile: (id: string) =>
    handle(async () => {
      const file = await resolveMediaFile(id);
      return createFileResponse({ absolutePath: file.absolutePath, mimeType: file.mimeType, downloadName: file.name });
    }),

  /** GET /api/media/[id]/stream — streaming com HTTP Range para o player. */
  stream: (req: Request, id: string) =>
    handle(async () => {
      const file = await resolveMediaFile(id);
      return createFileResponse({
        absolutePath: file.absolutePath,
        mimeType: file.mimeType,
        rangeHeader: req.headers.get("range"),
      });
    }),
};
