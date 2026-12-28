import type { DashboardDTO } from "@/lib/dto";
import { handle, ok } from "@/lib/http";
import { collectionModel } from "@/models/collection.model";
import { mediaFileModel } from "@/models/mediaFile.model";
import { tagModel } from "@/models/tag.model";

export const DASHBOARD_LIMITS = { collections: 6, media: 10 } as const;

/** Agrega os dados do Dashboard (também usado diretamente pelo Server Component da página inicial). */
export async function getDashboardData(): Promise<DashboardDTO> {
  const [recentCollections, recentMedia, tags] = await Promise.all([
    collectionModel.list(DASHBOARD_LIMITS.collections),
    mediaFileModel.recent(DASHBOARD_LIMITS.media),
    tagModel.list(),
  ]);
  return { recentCollections, recentMedia, tags };
}

export const dashboardController = {
  get: () => handle(async () => ok(await getDashboardData())),
};
