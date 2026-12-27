import type { Prisma } from "@prisma/client";
import { db } from "@/lib/db";
import type { MediaSourceType, MediaStatus } from "@/lib/constants";
import type { MediaFileDTO, MediaStatusDTO, Paginated, PublicMediaDTO } from "@/lib/dto";
import { formatDuration } from "@/lib/time";
import type { CreateMediaInput, TranscriptionSettingsInput, UpdateMediaInput } from "@/lib/validators/media";

/** Registro interno com caminhos de disco (uso exclusivo de Controllers/Services no servidor). */
export type InternalMediaRecord = {
  id: string;
  title: string;
  originalName: string | null;
  sourceType: MediaSourceType;
  sourceUrl: string | null;
  storagePath: string | null;
  mimeType: string | null;
  sizeBytes: number | null;
  durationSec: number | null;
  status: MediaStatus;
  progress: number;
  errorMessage: string | null;
  language: string;
  translateTo: string | null;
  diarization: boolean;
};

export type CreateMediaWithFileInput = {
  title: string;
  originalName: string | null;
  sourceType: MediaSourceType;
  sourceUrl?: string | null;
  storagePath: string | null;
  mimeType: string | null;
  sizeBytes: number | null;
  durationSec?: number | null;
  language: string;
  translateTo: string | null;
  diarization: boolean;
  collectionId: string | null;
  tagIds: string[];
};

export type UpdatePipelineStateInput = {
  status?: MediaStatus;
  progress?: number;
  errorMessage?: string | null;
  durationSec?: number | null;
  storagePath?: string | null;
  mimeType?: string | null;
  sizeBytes?: number | null;
  originalName?: string | null;
  title?: string;
  detectedLanguage?: string | null;
  provider?: string | null;
  transcribedAt?: Date | null;
};

/** Filtros de listagem (compatível com a saída de listMediaQuerySchema). */
export type MediaListFilter = {
  q?: string;
  collectionId?: string;
  tagIds?: string[];
  status?: MediaStatus;
  page: number;
  pageSize: number;
};

const mediaInclude = {
  collection: { select: { id: true, name: true } },
  tags: { include: { tag: { select: { id: true, name: true, color: true } } } },
} satisfies Prisma.MediaFileInclude;

type MediaWithRelations = Prisma.MediaFileGetPayload<{ include: typeof mediaInclude }>;

export function toMediaFileDTO(m: MediaWithRelations): MediaFileDTO {
  return {
    id: m.id,
    title: m.title,
    originalName: m.originalName,
    sourceType: m.sourceType as MediaSourceType,
    sourceUrl: m.sourceUrl,
    mimeType: m.mimeType,
    sizeBytes: m.sizeBytes,
    durationSec: m.durationSec,
    durationLabel: formatDuration(m.durationSec),
    status: m.status as MediaStatus,
    progress: m.progress,
    errorMessage: m.errorMessage,
    language: m.language,
    detectedLanguage: m.detectedLanguage,
    translateTo: m.translateTo,
    diarization: m.diarization,
    provider: m.provider,
    isShared: m.shareToken !== null,
    collection: m.collection,
    tags: m.tags.map((t) => t.tag),
    transcribedAt: m.transcribedAt?.toISOString() ?? null,
    createdAt: m.createdAt.toISOString(),
    updatedAt: m.updatedAt.toISOString(),
  };
}

function buildWhere(query: MediaListFilter): Prisma.MediaFileWhereInput {
  const where: Prisma.MediaFileWhereInput = {};
  if (query.q) {
    where.OR = [
      { title: { contains: query.q } },
      { originalName: { contains: query.q } },
      { segments: { some: { text: { contains: query.q } } } },
    ];
  }
  if (query.collectionId) where.collectionId = query.collectionId;
  if (query.status) where.status = query.status;
  if (query.tagIds?.length) where.tags = { some: { tagId: { in: query.tagIds } } };
  return where;
}

export const mediaFileModel = {
  async list(query: MediaListFilter): Promise<Paginated<MediaFileDTO>> {
    const where = buildWhere(query);
    const [rows, total] = await db.$transaction([
      db.mediaFile.findMany({
        where,
        include: mediaInclude,
        orderBy: { createdAt: "desc" },
        skip: (query.page - 1) * query.pageSize,
        take: query.pageSize,
      }),
      db.mediaFile.count({ where }),
    ]);
    return { items: rows.map(toMediaFileDTO), total, page: query.page, pageSize: query.pageSize };
  },

  async recent(limit: number): Promise<MediaFileDTO[]> {
    const rows = await db.mediaFile.findMany({ include: mediaInclude, orderBy: { createdAt: "desc" }, take: limit });
    return rows.map(toMediaFileDTO);
  },

  async findById(id: string): Promise<MediaFileDTO | null> {
    const row = await db.mediaFile.findUnique({ where: { id }, include: mediaInclude });
    return row ? toMediaFileDTO(row) : null;
  },

  async create(input: CreateMediaInput): Promise<MediaFileDTO> {
    const row = await db.mediaFile.create({
      data: {
        title: input.title,
        originalName: input.originalName ?? null,
        sourceType: input.sourceType,
        sourceUrl: input.sourceUrl ?? null,
        language: input.language,
        translateTo: input.translateTo ?? null,
        diarization: input.diarization,
        collectionId: input.collectionId ?? null,
        tags: { create: [...new Set(input.tagIds)].map((tagId) => ({ tagId })) },
      },
      include: mediaInclude,
    });
    return toMediaFileDTO(row);
  },

  async update(id: string, input: UpdateMediaInput): Promise<MediaFileDTO> {
    const row = await db.mediaFile.update({
      where: { id },
      data: {
        ...(input.title !== undefined && { title: input.title }),
        ...(input.collectionId !== undefined && { collectionId: input.collectionId }),
        ...(input.tagIds !== undefined && {
          tags: { deleteMany: {}, create: [...new Set(input.tagIds)].map((tagId) => ({ tagId })) },
        }),
      },
      include: mediaInclude,
    });
    return toMediaFileDTO(row);
  },

  /** Exclui o registro (segmentos, resumos e chat em cascata) e retorna o caminho do arquivo físico, se houver. */
  async delete(id: string): Promise<{ storagePath: string | null }> {
    const row = await db.mediaFile.delete({ where: { id }, select: { storagePath: true } });
    return row;
  },

  async findInternalById(id: string): Promise<InternalMediaRecord | null> {
    const row = await db.mediaFile.findUnique({ where: { id } });
    if (!row) return null;
    return {
      id: row.id,
      title: row.title,
      originalName: row.originalName,
      sourceType: row.sourceType as MediaSourceType,
      sourceUrl: row.sourceUrl,
      storagePath: row.storagePath,
      mimeType: row.mimeType,
      sizeBytes: row.sizeBytes,
      durationSec: row.durationSec,
      status: row.status as MediaStatus,
      progress: row.progress,
      errorMessage: row.errorMessage,
      language: row.language,
      translateTo: row.translateTo,
      diarization: row.diarization,
    };
  },

  async findStatus(id: string): Promise<MediaStatusDTO | null> {
    const row = await db.mediaFile.findUnique({
      where: { id },
      select: { id: true, status: true, progress: true, errorMessage: true },
    });
    if (!row) return null;
    return {
      id: row.id,
      status: row.status as MediaStatus,
      progress: row.progress,
      errorMessage: row.errorMessage,
    };
  },

  async createWithFile(input: CreateMediaWithFileInput): Promise<MediaFileDTO> {
    const row = await db.mediaFile.create({
      data: {
        title: input.title,
        originalName: input.originalName,
        sourceType: input.sourceType,
        sourceUrl: input.sourceUrl ?? null,
        storagePath: input.storagePath,
        mimeType: input.mimeType,
        sizeBytes: input.sizeBytes,
        durationSec: input.durationSec ?? null,
        status: "QUEUED",
        progress: 0,
        language: input.language,
        translateTo: input.translateTo,
        diarization: input.diarization,
        collectionId: input.collectionId,
        tags: { create: [...new Set(input.tagIds)].map((tagId) => ({ tagId })) },
      },
      include: mediaInclude,
    });
    return toMediaFileDTO(row);
  },

  async resetForTranscription(id: string, settings: TranscriptionSettingsInput): Promise<MediaFileDTO> {
    const row = await db.mediaFile.update({
      where: { id },
      data: {
        ...(settings.title !== undefined && { title: settings.title }),
        language: settings.language,
        translateTo: settings.translateTo ?? null,
        diarization: settings.diarization,
        ...(settings.collectionId !== undefined && { collectionId: settings.collectionId }),
        ...(settings.tagIds !== undefined && {
          tags: { deleteMany: {}, create: [...new Set(settings.tagIds)].map((tagId) => ({ tagId })) },
        }),
        status: "QUEUED",
        progress: 0,
        errorMessage: null,
      },
      include: mediaInclude,
    });
    return toMediaFileDTO(row);
  },

  async updatePipelineState(id: string, data: UpdatePipelineStateInput): Promise<void> {
    await db.mediaFile.update({
      where: { id },
      data: {
        ...(data.status !== undefined && { status: data.status }),
        ...(data.progress !== undefined && { progress: data.progress }),
        ...(data.errorMessage !== undefined && { errorMessage: data.errorMessage }),
        ...(data.durationSec !== undefined && { durationSec: data.durationSec }),
        ...(data.storagePath !== undefined && { storagePath: data.storagePath }),
        ...(data.mimeType !== undefined && { mimeType: data.mimeType }),
        ...(data.sizeBytes !== undefined && { sizeBytes: data.sizeBytes }),
        ...(data.originalName !== undefined && { originalName: data.originalName }),
        ...(data.title !== undefined && { title: data.title }),
        ...(data.detectedLanguage !== undefined && { detectedLanguage: data.detectedLanguage }),
        ...(data.provider !== undefined && { provider: data.provider }),
        ...(data.transcribedAt !== undefined && { transcribedAt: data.transcribedAt }),
      },
    });
  },

  /** Recoloca na fila itens que ficaram em PROCESSING após reinício do servidor. */
  async requeueInterrupted(): Promise<string[]> {
    const interrupted = await db.mediaFile.findMany({
      where: { status: "PROCESSING" },
      select: { id: true },
    });
    if (interrupted.length > 0) {
      await db.mediaFile.updateMany({
        where: { id: { in: interrupted.map((r) => r.id) } },
        data: { status: "QUEUED", progress: 0 },
      });
    }
    return interrupted.map((r) => r.id);
  },

  /** Token público atual (null se não compartilhado). */
  async getShareToken(id: string): Promise<string | null | undefined> {
    const row = await db.mediaFile.findUnique({ where: { id }, select: { shareToken: true } });
    return row ? row.shareToken : undefined;
  },

  async setShareToken(id: string, shareToken: string | null): Promise<void> {
    await db.mediaFile.update({
      where: { id },
      data: { shareToken, sharedAt: shareToken ? new Date() : null },
    });
  },

  /** Busca a mídia por token público (somente concluídas são expostas pelo Controller). */
  async findByShareToken(
    shareToken: string,
  ): Promise<{ id: string; dto: PublicMediaDTO; status: MediaStatus; storagePath: string | null } | null> {
    const row = await db.mediaFile.findUnique({ where: { shareToken } });
    if (!row) return null;
    return {
      id: row.id,
      status: row.status as MediaStatus,
      storagePath: row.storagePath,
      dto: toPublicMediaDTO(row),
    };
  },
};

export function toPublicMediaDTO(m: {
  title: string;
  durationSec: number | null;
  mimeType: string | null;
  language: string;
  detectedLanguage?: string | null;
  createdAt: Date;
}): PublicMediaDTO {
  return {
    title: m.title,
    durationSec: m.durationSec,
    mimeType: m.mimeType,
    language: m.detectedLanguage ?? m.language,
    createdAt: m.createdAt.toISOString(),
  };
}

