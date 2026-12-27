import type { ChatMessage } from "@prisma/client";
import { db } from "@/lib/db";
import type { ChatMessageDTO } from "@/lib/dto";

export function toChatMessageDTO(m: ChatMessage): ChatMessageDTO {
  return {
    id: m.id,
    role: m.role as ChatMessageDTO["role"],
    content: m.content,
    isPinned: m.isPinned,
    pinnedSegmentId: m.pinnedSegmentId,
    replyToId: m.replyToId,
    createdAt: m.createdAt.toISOString(),
  };
}

export const chatMessageModel = {
  async listByMedia(mediaFileId: string): Promise<ChatMessageDTO[]> {
    const rows = await db.chatMessage.findMany({ where: { mediaFileId }, orderBy: [{ createdAt: "asc" }, { id: "asc" }] });
    return rows.map(toChatMessageDTO);
  },

  async findById(id: string): Promise<(ChatMessageDTO & { mediaFileId: string }) | null> {
    const row = await db.chatMessage.findUnique({ where: { id } });
    return row ? { ...toChatMessageDTO(row), mediaFileId: row.mediaFileId } : null;
  },

  async create(data: {
    mediaFileId: string;
    role: ChatMessageDTO["role"];
    content: string;
    replyToId?: string | null;
  }): Promise<ChatMessageDTO> {
    const row = await db.chatMessage.create({
      data: { mediaFileId: data.mediaFileId, role: data.role, content: data.content, replyToId: data.replyToId ?? null },
    });
    return toChatMessageDTO(row);
  },

  /** Substitui o conteúdo de uma resposta regenerada (desfaz a fixação, pois o texto mudou). */
  async updateContent(id: string, content: string): Promise<ChatMessageDTO> {
    const row = await db.chatMessage.update({
      where: { id },
      data: { content, isPinned: false, pinnedSegmentId: null },
    });
    return toChatMessageDTO(row);
  },

  async setPin(id: string, isPinned: boolean, pinnedSegmentId: string | null): Promise<ChatMessageDTO> {
    const row = await db.chatMessage.update({
      where: { id },
      data: { isPinned, pinnedSegmentId: isPinned ? pinnedSegmentId : null },
    });
    return toChatMessageDTO(row);
  },
};
