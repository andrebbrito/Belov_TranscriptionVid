import type { DownloadJob, Prisma } from "@prisma/client";
import { db } from "@/lib/db";
import type { DownloadStatus } from "@/lib/constants";
import type { DownloadJobDTO } from "@/lib/dto";
import { hoursUntil } from "@/lib/time";

export function toDownloadJobDTO(j: DownloadJob, now: Date = new Date()): DownloadJobDTO {
  const expired = j.status === "EXPIRED" || j.expiresAt.getTime() <= now.getTime();
  return {
    id: j.id,
    url: j.url,
    platform: j.platform,
    title: j.title,
    thumbnailUrl: j.thumbnailUrl,
    durationSec: j.durationSec,
    format: j.format,
    quality: j.quality,
    status: (expired ? "EXPIRED" : j.status) as DownloadStatus,
    progress: j.progress,
    fileSizeBytes: j.fileSizeBytes,
    errorMessage: j.errorMessage,
    createdAt: j.createdAt.toISOString(),
    completedAt: j.completedAt?.toISOString() ?? null,
    expiresAt: j.expiresAt.toISOString(),
    expiresInHours: hoursUntil(j.expiresAt, now),
    downloadUrl: j.status === "COMPLETED" && !expired ? `/api/downloads/${j.id}/file` : null,
  };
}

/** Registro interno com caminho de disco (uso exclusivo do servidor). */
export type InternalDownloadJob = DownloadJob;

export type UpdateDownloadJobInput = Partial<
  Pick<
    DownloadJob,
    "title" | "thumbnailUrl" | "durationSec" | "status" | "progress" | "filePath" | "fileSizeBytes" | "errorMessage" | "completedAt"
  >
>;

export const downloadJobModel = {
  async list(options: { includeExpired?: boolean; limit?: number } = {}): Promise<DownloadJobDTO[]> {
    const now = new Date();
    const where: Prisma.DownloadJobWhereInput = options.includeExpired
      ? {}
      : { status: { not: "EXPIRED" }, expiresAt: { gt: now } };
    const rows = await db.downloadJob.findMany({
      where,
      orderBy: { createdAt: "desc" },
      ...(options.limit && { take: options.limit }),
    });
    return rows.map((r) => toDownloadJobDTO(r, now));
  },

  async create(data: {
    url: string;
    platform: string;
    format: string;
    quality: string;
    expiresAt: Date;
    title?: string | null;
    thumbnailUrl?: string | null;
    durationSec?: number | null;
  }): Promise<DownloadJobDTO> {
    const row = await db.downloadJob.create({
      data: {
        url: data.url,
        platform: data.platform,
        format: data.format,
        quality: data.quality,
        expiresAt: data.expiresAt,
        title: data.title ?? null,
        thumbnailUrl: data.thumbnailUrl ?? null,
        durationSec: data.durationSec ?? null,
        status: "QUEUED",
        progress: 0,
      },
    });
    return toDownloadJobDTO(row);
  },

  async findInternalById(id: string): Promise<InternalDownloadJob | null> {
    return db.downloadJob.findUnique({ where: { id } });
  },

  async update(id: string, data: UpdateDownloadJobInput): Promise<void> {
    await db.downloadJob.update({ where: { id }, data });
  },

  async delete(id: string): Promise<{ filePath: string | null }> {
    return db.downloadJob.delete({ where: { id }, select: { filePath: true } });
  },

  /** Jobs vencidos ainda não marcados como EXPIRED (para a rotina de limpeza). */
  async findExpired(now: Date = new Date()): Promise<{ id: string; filePath: string | null }[]> {
    return db.downloadJob.findMany({
      where: { expiresAt: { lte: now }, status: { not: "EXPIRED" } },
      select: { id: true, filePath: true },
    });
  },

  /** Marca como EXPIRED mantendo o histórico (remove apenas a referência ao arquivo). */
  async markExpired(ids: string[]): Promise<number> {
    if (ids.length === 0) return 0;
    const res = await db.downloadJob.updateMany({
      where: { id: { in: ids } },
      data: { status: "EXPIRED", filePath: null },
    });
    return res.count;
  },

  /** Jobs interrompidos por reinício do servidor (QUEUED/PROCESSING) que ainda não expiraram. */
  async findInterrupted(now: Date = new Date()): Promise<string[]> {
    const rows = await db.downloadJob.findMany({
      where: { status: { in: ["QUEUED", "PROCESSING"] }, expiresAt: { gt: now } },
      select: { id: true },
    });
    return rows.map((r) => r.id);
  },
};
