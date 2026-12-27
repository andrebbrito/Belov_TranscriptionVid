import type { TranscriptSegment } from "@prisma/client";
import { db } from "@/lib/db";
import type { TranscriptSegmentDTO } from "@/lib/dto";

export type CreateSegmentInput = {
  index: number;
  startMs: number;
  endMs: number;
  speakerId: string | null;
  speakerLabel: string | null;
  text: string;
  translatedText: string | null;
  confidence?: number | null;
};

export function toTranscriptSegmentDTO(s: TranscriptSegment): TranscriptSegmentDTO {
  return {
    id: s.id,
    index: s.index,
    startMs: s.startMs,
    endMs: s.endMs,
    speakerId: s.speakerId,
    speakerLabel: s.speakerLabel,
    text: s.text,
    translatedText: s.translatedText,
    editedAt: s.editedAt?.toISOString() ?? null,
  };
}

export const transcriptSegmentModel = {
  async listByMedia(mediaFileId: string): Promise<TranscriptSegmentDTO[]> {
    const rows = await db.transcriptSegment.findMany({
      where: { mediaFileId },
      orderBy: { index: "asc" },
    });
    return rows.map(toTranscriptSegmentDTO);
  },

  /** Substitui todos os segmentos de uma mídia em transação atômica. */
  async replaceForMedia(mediaFileId: string, segments: CreateSegmentInput[]): Promise<number> {
    await db.$transaction([
      db.transcriptSegment.deleteMany({ where: { mediaFileId } }),
      ...(segments.length > 0
        ? [
            db.transcriptSegment.createMany({
              data: segments.map((seg) => ({
                mediaFileId,
                index: seg.index,
                startMs: Math.max(0, Math.round(seg.startMs)),
                endMs: Math.max(Math.round(seg.startMs), Math.round(seg.endMs)),
                speakerId: seg.speakerId,
                speakerLabel: seg.speakerLabel,
                text: seg.text,
                translatedText: seg.translatedText,
                confidence: seg.confidence ?? null,
              })),
            }),
          ]
        : []),
    ]);
    return segments.length;
  },

  async findById(id: string): Promise<(TranscriptSegmentDTO & { mediaFileId: string }) | null> {
    const row = await db.transcriptSegment.findUnique({ where: { id } });
    return row ? { ...toTranscriptSegmentDTO(row), mediaFileId: row.mediaFileId } : null;
  },

  /** Atualiza texto/tradução de um segmento marcando `editedAt`. */
  async updateText(id: string, data: { text?: string; translatedText?: string | null }): Promise<TranscriptSegmentDTO> {
    const row = await db.transcriptSegment.update({
      where: { id },
      data: {
        ...(data.text !== undefined && { text: data.text }),
        ...(data.translatedText !== undefined && { translatedText: data.translatedText }),
        editedAt: new Date(),
      },
    });
    return toTranscriptSegmentDTO(row);
  },

  /** Renomeia em lote todos os segmentos de um falante (`speakerId`) de uma mídia. */
  async renameSpeaker(mediaFileId: string, speakerId: string, speakerLabel: string): Promise<number> {
    const res = await db.transcriptSegment.updateMany({ where: { mediaFileId, speakerId }, data: { speakerLabel } });
    return res.count;
  },

  /** Busca candidatos na biblioteca (mídias concluídas) cujo texto contenha algum dos termos. */
  async searchLibrary(params: { terms: string[]; collectionId?: string; limit?: number }): Promise<
    { mediaFileId: string; mediaTitle: string; segment: TranscriptSegmentDTO }[]
  > {
    if (params.terms.length === 0) return [];
    const rows = await db.transcriptSegment.findMany({
      where: {
        OR: params.terms.map((t) => ({ text: { contains: t } })),
        mediaFile: { status: "COMPLETED", ...(params.collectionId && { collectionId: params.collectionId }) },
      },
      include: { mediaFile: { select: { title: true } } },
      orderBy: [{ mediaFileId: "asc" }, { index: "asc" }],
      take: params.limit ?? 400,
    });
    return rows.map((r) => ({ mediaFileId: r.mediaFileId, mediaTitle: r.mediaFile.title, segment: toTranscriptSegmentDTO(r) }));
  },
};
