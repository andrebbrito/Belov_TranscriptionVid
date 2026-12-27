import crypto from "node:crypto";
import type { ShareDTO } from "@/lib/dto";
import { getEnv } from "@/lib/env";
import { AppError, handle, noContent, ok } from "@/lib/http";
import { resolveStoragePath } from "@/lib/storage";
import { mediaFileModel } from "@/models/mediaFile.model";
import { transcriptSegmentModel } from "@/models/transcriptSegment.model";
import { createFileResponse } from "@/services/media/stream.service";

const TOKEN_PATTERN = /^[A-Za-z0-9_-]{16,64}$/;

export function buildShareUrl(token: string): string {
  return `${getEnv().APP_URL.replace(/\/+$/, "")}/share/${token}`;
}

/** Carrega dados públicos de um token válido (mídia concluída); 404 caso contrário. */
export async function loadPublicShare(token: string) {
  if (!TOKEN_PATTERN.test(token)) throw new AppError("NOT_FOUND", "Link inválido ou revogado.");
  const shared = await mediaFileModel.findByShareToken(token);
  if (!shared || shared.status !== "COMPLETED") throw new AppError("NOT_FOUND", "Link inválido ou revogado.");
  const segments = await transcriptSegmentModel.listByMedia(shared.id);
  return { shared, segments };
}

export const shareController = {
  /** POST /api/media/[id]/share — gera (ou retorna o existente) link público somente leitura. */
  create: (id: string) =>
    handle(async () => {
      const current = await mediaFileModel.getShareToken(id);
      if (current === undefined) throw new AppError("NOT_FOUND", "Arquivo não encontrado.");
      const status = await mediaFileModel.findStatus(id);
      if (status?.status !== "COMPLETED") {
        throw new AppError("CONFLICT", "Só é possível compartilhar arquivos com transcrição concluída.");
      }
      let token = current;
      if (!token) {
        token = crypto.randomBytes(24).toString("base64url");
        await mediaFileModel.setShareToken(id, token);
      }
      const body: ShareDTO = { shareToken: token, shareUrl: buildShareUrl(token) };
      return ok(body);
    }),

  /** DELETE /api/media/[id]/share — revoga o link público. */
  revoke: (id: string) =>
    handle(async () => {
      const current = await mediaFileModel.getShareToken(id);
      if (current === undefined) throw new AppError("NOT_FOUND", "Arquivo não encontrado.");
      if (current) await mediaFileModel.setShareToken(id, null);
      return noContent();
    }),

  /** GET /api/share/[token] — dados públicos (sem IDs internos de mídia, coleção, tags ou caminhos). */
  getPublic: (token: string) =>
    handle(async () => {
      const { shared, segments } = await loadPublicShare(token);
      return ok({ media: shared.dto, segments });
    }),

  /** GET /api/share/[token]/stream — streaming público com Range. */
  streamPublic: (req: Request, token: string) =>
    handle(async () => {
      const { shared } = await loadPublicShare(token);
      if (!shared.storagePath) throw new AppError("NOT_FOUND", "Mídia indisponível.");
      return createFileResponse({
        absolutePath: resolveStoragePath(shared.storagePath),
        mimeType: shared.dto.mimeType ?? "application/octet-stream",
        rangeHeader: req.headers.get("range"),
      });
    }),
};
