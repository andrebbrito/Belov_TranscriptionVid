import type { Collection } from "@prisma/client";
import { db } from "@/lib/db";
import type { CollectionDTO } from "@/lib/dto";
import type { CreateCollectionInput, UpdateCollectionInput } from "@/lib/validators/collection";

type CollectionWithCount = Collection & { _count: { mediaFiles: number } };

const withCount = { _count: { select: { mediaFiles: true } } } as const;

export function toCollectionDTO(c: CollectionWithCount): CollectionDTO {
  return {
    id: c.id,
    name: c.name,
    color: c.color,
    isDefault: c.isDefault,
    mediaCount: c._count.mediaFiles,
    updatedAt: c.updatedAt.toISOString(),
  };
}

export const collectionModel = {
  async list(limit?: number): Promise<CollectionDTO[]> {
    const rows = await db.collection.findMany({
      include: withCount,
      orderBy: [{ updatedAt: "desc" }, { name: "asc" }],
      ...(limit && { take: limit }),
    });
    return rows.map(toCollectionDTO);
  },

  async findById(id: string): Promise<CollectionDTO | null> {
    const row = await db.collection.findUnique({ where: { id }, include: withCount });
    return row ? toCollectionDTO(row) : null;
  },

  async create(input: CreateCollectionInput): Promise<CollectionDTO> {
    const row = await db.collection.create({
      data: { name: input.name, color: input.color ?? null },
      include: withCount,
    });
    return toCollectionDTO(row);
  },

  async update(id: string, input: UpdateCollectionInput): Promise<CollectionDTO> {
    const row = await db.collection.update({
      where: { id },
      data: {
        ...(input.name !== undefined && { name: input.name }),
        ...(input.color !== undefined && { color: input.color }),
      },
      include: withCount,
    });
    return toCollectionDTO(row);
  },

  /** Exclui a coleção; os arquivos ficam sem coleção (onDelete: SetNull). */
  async delete(id: string): Promise<void> {
    await db.collection.delete({ where: { id } });
  },
};
