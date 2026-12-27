import type { Summary } from "@prisma/client";
import { db } from "@/lib/db";
import type { SummaryContent, SummaryDTO, SummaryStyle } from "@/lib/dto";

function parseContent(raw: string): SummaryContent {
  try {
    const v = JSON.parse(raw) as Partial<SummaryContent>;
    const arr = (x: unknown) => (Array.isArray(x) ? x.map(String) : []);
    return {
      topics: arr(v.topics),
      keyPoints: arr(v.keyPoints),
      nextSteps: arr(v.nextSteps),
      ...(Array.isArray(v.sections) && {
        sections: v.sections.map((s) => ({ title: String(s?.title ?? ""), bullets: arr(s?.bullets) })),
      }),
    };
  } catch {
    return { topics: [], keyPoints: [], nextSteps: [] };
  }
}

export function toSummaryDTO(s: Summary): SummaryDTO {
  return {
    id: s.id,
    style: s.style as SummaryStyle,
    content: parseContent(s.content),
    provider: s.provider,
    model: s.model,
    updatedAt: s.updatedAt.toISOString(),
  };
}

export const summaryModel = {
  async listByMedia(mediaFileId: string): Promise<SummaryDTO[]> {
    const rows = await db.summary.findMany({ where: { mediaFileId }, orderBy: { updatedAt: "desc" } });
    return rows.map(toSummaryDTO);
  },

  /** Resumo mais recente (qualquer estilo), usado pela exportação com "Resumo da IA". */
  async latestForMedia(mediaFileId: string): Promise<SummaryDTO | null> {
    const row = await db.summary.findFirst({ where: { mediaFileId }, orderBy: { updatedAt: "desc" } });
    return row ? toSummaryDTO(row) : null;
  },

  async upsert(params: {
    mediaFileId: string;
    style: SummaryStyle;
    content: SummaryContent;
    provider: string;
    model: string | null;
  }): Promise<SummaryDTO> {
    const content = JSON.stringify(params.content);
    const row = await db.summary.upsert({
      where: { mediaFileId_style: { mediaFileId: params.mediaFileId, style: params.style } },
      create: { mediaFileId: params.mediaFileId, style: params.style, content, provider: params.provider, model: params.model },
      update: { content, provider: params.provider, model: params.model },
    });
    return toSummaryDTO(row);
  },
};
