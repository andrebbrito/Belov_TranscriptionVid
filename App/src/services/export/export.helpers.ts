import type { SummaryContent, TranscriptSegmentDTO } from "@/lib/dto";
import { formatTimestamp } from "@/lib/time";
import type { ExportOptions } from "@/lib/validators/transcript";
import type { ExportData } from "./export.interface";

/** Linha normalizada de transcrição já com as opções de exportação aplicadas. */
export type ExportLine = { timestamp: string | null; speaker: string | null; text: string; startMs: number; endMs: number };

/** Texto do segmento: tradução quando solicitada e disponível; senão o original. */
export function segmentText(seg: TranscriptSegmentDTO, useTranslation: boolean): string {
  return (useTranslation && seg.translatedText?.trim() ? seg.translatedText : seg.text).trim();
}

export function speakerName(seg: TranscriptSegmentDTO): string | null {
  if (seg.speakerLabel?.trim()) return seg.speakerLabel.trim();
  if (seg.speakerId !== null) return `Falante ${seg.speakerId}`;
  return null;
}

export function buildLines(data: ExportData, options: ExportOptions, forceTimestamps = false): ExportLine[] {
  const durationMs = (data.media.durationSec ?? 0) * 1000 || data.segments.at(-1)?.endMs || 0;
  return data.segments.map((seg) => ({
    startMs: seg.startMs,
    endMs: seg.endMs,
    timestamp: options.includeTimestamps || forceTimestamps ? formatTimestamp(seg.startMs, durationMs) : null,
    speaker: options.includeSpeakers ? speakerName(seg) : null,
    text: segmentText(seg, options.useTranslation),
  }));
}

/** Prefixo textual `[MM:SS] Falante 1: ` conforme opções. */
export function linePrefix(line: ExportLine): string {
  const parts: string[] = [];
  if (line.timestamp) parts.push(`[${line.timestamp}]`);
  if (line.speaker) parts.push(`${line.speaker}:`);
  return parts.length ? `${parts.join(" ")} ` : "";
}

/** Seções do resumo prontas para renderização (título + bullets), omitindo listas vazias. */
export function summarySections(summary: SummaryContent | undefined): { title: string; bullets: string[] }[] {
  if (!summary) return [];
  const out = [
    { title: "Tópicos", bullets: summary.topics },
    ...(summary.sections ?? []),
    { title: "Pontos-chave", bullets: summary.keyPoints },
    { title: "Próximos passos", bullets: summary.nextSteps },
  ];
  return out.filter((s) => s.bullets.length > 0);
}

export function shouldIncludeSummary(data: ExportData, options: ExportOptions): boolean {
  return options.includeSummary && summarySections(data.summary).length > 0;
}
