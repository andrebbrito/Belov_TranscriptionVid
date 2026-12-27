import { db } from "@/lib/db";
import type { TagDTO } from "@/lib/dto";

export const tagModel = {
  async list(): Promise<TagDTO[]> {
    return db.tag.findMany({
      select: { id: true, name: true, color: true },
      orderBy: [{ isDefault: "desc" }, { name: "asc" }],
    });
  },
};
