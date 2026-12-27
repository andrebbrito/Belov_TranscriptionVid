import type { MediaFileDTO, TranscriptSegmentDTO } from "@/lib/dto";
import { AppError, handle, ok, parseJson } from "@/lib/http";
import { askQuestionSchema, generateSummarySchema, libraryAskSchema, pinMessageSchema } from "@/lib/validators/ai";
import { chatMessageModel } from "@/models/chatMessage.model";
import { mediaFileModel } from "@/models/mediaFile.model";
import { summaryModel } from "@/models/summary.model";
import { transcriptSegmentModel } from "@/models/transcriptSegment.model";
import { chatService, libraryChatService } from "@/services/ai/chat.service";
import { summaryService } from "@/services/ai/summary.service";
import { rawKeywords } from "@/services/ai/transcript-context";

async function loadTranscript(mediaId: string): Promise<{ media: MediaFileDTO; segments: TranscriptSegmentDTO[]; durationMs: number }> {
  const media = await mediaFileModel.findById(mediaId);
  if (!media) throw new AppError("NOT_FOUND", "Arquivo não encontrado.");
  if (media.status !== "COMPLETED") {
    throw new AppError("CONFLICT", "A transcrição ainda não está concluída.");
  }
  const segments = await transcriptSegmentModel.listByMedia(mediaId);
  if (segments.length === 0) throw new AppError("VALIDATION_ERROR", "Este arquivo não possui trechos transcritos.");
  const durationMs = (media.durationSec ?? 0) * 1000 || segments.at(-1)!.endMs;
  return { media, segments, durationMs };
}

async function loadMessage(mediaId: string, messageId: string) {
  const message = await chatMessageModel.findById(messageId);
  if (!message || message.mediaFileId !== mediaId) throw new AppError("NOT_FOUND", "Mensagem não encontrada.");
  return message;
}

export const summaryController = {
  /** GET /api/media/[id]/summary */
  list: (mediaId: string) =>
    handle(async () => {
      if (!(await mediaFileModel.findStatus(mediaId))) throw new AppError("NOT_FOUND", "Arquivo não encontrado.");
      return ok(await summaryModel.listByMedia(mediaId));
    }),

  /** POST /api/media/[id]/summary — gera/regenera o resumo no estilo informado. */
  generate: (req: Request, mediaId: string) =>
    handle(async () => {
      const { style } = await parseJson(req, generateSummarySchema);
      const { segments, durationMs } = await loadTranscript(mediaId);
      const result = await summaryService.summarize(segments, style, durationMs);
      return ok(await summaryModel.upsert({ mediaFileId: mediaId, style, ...result }));
    }),
};

export const chatController = {
  /** GET /api/media/[id]/chat */
  list: (mediaId: string) =>
    handle(async () => {
      if (!(await mediaFileModel.findStatus(mediaId))) throw new AppError("NOT_FOUND", "Arquivo não encontrado.");
      return ok(await chatMessageModel.listByMedia(mediaId));
    }),

  /** POST /api/media/[id]/chat — pergunta com grounding na transcrição; persiste pergunta e resposta. */
  ask: (req: Request, mediaId: string) =>
    handle(async () => {
      const { question } = await parseJson(req, askQuestionSchema);
      const { segments, durationMs } = await loadTranscript(mediaId);
      const history = (await chatMessageModel.listByMedia(mediaId)).map((m) => ({ role: m.role, content: m.content }));
      const answer = await chatService.answer({ question, segments, history, durationMs });

      const user = await chatMessageModel.create({ mediaFileId: mediaId, role: "USER", content: question });
      const assistant = await chatMessageModel.create({
        mediaFileId: mediaId,
        role: "ASSISTANT",
        content: answer.text,
        replyToId: user.id,
      });
      return ok({ user, assistant });
    }),

  /** POST /api/media/[id]/chat/[messageId]/regenerate — nova resposta para a mesma pergunta. */
  regenerate: (mediaId: string, messageId: string) =>
    handle(async () => {
      const message = await loadMessage(mediaId, messageId);
      if (message.role !== "ASSISTANT" || !message.replyToId) {
        throw new AppError("VALIDATION_ERROR", "Apenas respostas da IA podem ser regeneradas.");
      }
      const question = await loadMessage(mediaId, message.replyToId);
      const { segments, durationMs } = await loadTranscript(mediaId);
      const history = (await chatMessageModel.listByMedia(mediaId))
        .filter((m) => m.createdAt < question.createdAt)
        .map((m) => ({ role: m.role, content: m.content }));
      const answer = await chatService.answer({ question: question.content, segments, history, durationMs });
      return ok(await chatMessageModel.updateContent(messageId, answer.text));
    }),

  /** PATCH /api/media/[id]/chat/[messageId] — fixa/desafixa a resposta ao trecho original. */
  pin: (req: Request, mediaId: string, messageId: string) =>
    handle(async () => {
      const { isPinned, pinnedSegmentId } = await parseJson(req, pinMessageSchema);
      const message = await loadMessage(mediaId, messageId);
      if (!isPinned) return ok(await chatMessageModel.setPin(messageId, false, null));

      const segments = await transcriptSegmentModel.listByMedia(mediaId);
      let segmentId = pinnedSegmentId ?? null;
      if (segmentId && !segments.some((s) => s.id === segmentId)) {
        throw new AppError("VALIDATION_ERROR", "Trecho informado não pertence a esta transcrição.");
      }
      if (!segmentId) {
        const question = message.replyToId ? await chatMessageModel.findById(message.replyToId) : null;
        segmentId = chatService.inferSegment(message.content, segments, question?.content ?? "")?.id ?? null;
      }
      if (!segmentId) {
        throw new AppError("VALIDATION_ERROR", "Não foi possível identificar o trecho original desta resposta.");
      }
      return ok(await chatMessageModel.setPin(messageId, true, segmentId));
    }),
};

export const libraryController = {
  /** POST /api/library/ask — pergunta sobre todas as transcrições (ou uma coleção). */
  ask: (req: Request) =>
    handle(async () => {
      const { question, collectionId } = await parseJson(req, libraryAskSchema);
      const candidates = await transcriptSegmentModel.searchLibrary({
        terms: rawKeywords(question),
        collectionId: collectionId ?? undefined,
      });
      return ok(await libraryChatService.answer(question, candidates));
    }),
};
