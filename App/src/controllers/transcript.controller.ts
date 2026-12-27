import { AppError, handle, ok, parseJson } from "@/lib/http";
import { renameSpeakerSchema, updateSegmentSchema } from "@/lib/validators/transcript";
import { mediaFileModel } from "@/models/mediaFile.model";
import { transcriptSegmentModel } from "@/models/transcriptSegment.model";

async function assertMediaExists(id: string): Promise<void> {
  const media = await mediaFileModel.findStatus(id);
  if (!media) throw new AppError("NOT_FOUND", "Arquivo não encontrado.");
}

export const transcriptController = {
  /** GET /api/media/[id]/transcript — segmentos ordenados. */
  list: (mediaId: string) =>
    handle(async () => {
      await assertMediaExists(mediaId);
      return ok(await transcriptSegmentModel.listByMedia(mediaId));
    }),

  /** PATCH /api/transcripts/[segmentId] — edição inline do texto. */
  updateSegment: (req: Request, segmentId: string) =>
    handle(async () => {
      const input = await parseJson(req, updateSegmentSchema);
      const existing = await transcriptSegmentModel.findById(segmentId);
      if (!existing) throw new AppError("NOT_FOUND", "Trecho da transcrição não encontrado.");
      return ok(await transcriptSegmentModel.updateText(segmentId, input));
    }),

  /** PATCH /api/media/[id]/speakers — renomeação em lote por speakerId. */
  renameSpeaker: (req: Request, mediaId: string) =>
    handle(async () => {
      const { speakerId, speakerLabel } = await parseJson(req, renameSpeakerSchema);
      await assertMediaExists(mediaId);
      const updated = await transcriptSegmentModel.renameSpeaker(mediaId, speakerId, speakerLabel);
      if (updated === 0) throw new AppError("NOT_FOUND", "Falante não encontrado nesta transcrição.");
      return ok({ updated });
    }),
};
