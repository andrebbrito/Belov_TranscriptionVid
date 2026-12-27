import type { TranscriptSegmentDTO } from "@/lib/dto";
import { formatTimestamp } from "@/lib/time";

/** Limite aproximado de caracteres de transcrição por chamada ao modelo (map-reduce acima disso). */
export const CONTEXT_CHAR_LIMIT = 24_000;

const STOPWORDS = new Set(
  (
    "a o as os de da do das dos e é em um uma uns umas que para por com sem no na nos nas ao aos à às se " +
    "como mais mas ou foi ser são está estão tem têm isso isto esse essa este esta qual quais quem onde quando " +
    "the of and to in is are was were for on with what which who how why when where does did do"
  ).split(" "),
);

export function speakerOf(seg: TranscriptSegmentDTO): string {
  return seg.speakerLabel?.trim() || (seg.speakerId !== null ? `Falante ${seg.speakerId}` : "Falante");
}

/** Linha de contexto com índice citável: `[#12 03:15] Ana: texto`. */
export function contextLine(seg: TranscriptSegmentDTO, durationMs: number): string {
  return `[#${seg.index} ${formatTimestamp(seg.startMs, durationMs)}] ${speakerOf(seg)}: ${seg.text.trim()}`;
}

/** Divide a transcrição em blocos de texto que respeitam o limite de contexto. */
export function chunkTranscript(segments: TranscriptSegmentDTO[], durationMs: number, limit = CONTEXT_CHAR_LIMIT): string[] {
  const chunks: string[] = [];
  let current: string[] = [];
  let size = 0;
  for (const seg of segments) {
    const line = contextLine(seg, durationMs);
    if (size + line.length > limit && current.length > 0) {
      chunks.push(current.join("\n"));
      current = [];
      size = 0;
    }
    current.push(line);
    size += line.length + 1;
  }
  if (current.length > 0) chunks.push(current.join("\n"));
  return chunks;
}

/** Normaliza e extrai termos relevantes (sem acentos/stopwords) para recuperação por palavra-chave. */
export function keywords(text: string): string[] {
  const norm = text
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9\s]/g, " ");
  return [...new Set(norm.split(/\s+/).filter((w) => w.length > 2 && !STOPWORDS.has(w)))];
}

/** Termos da pergunta preservando acentos (para busca textual no banco). */
export function rawKeywords(text: string): string[] {
  const words = text.toLowerCase().replace(/[^\p{L}\p{N}\s]/gu, " ").split(/\s+/);
  return [...new Set(words.filter((w) => w.length > 2 && !STOPWORDS.has(w)))].slice(0, 12);
}

/** Pontuação de relevância de um texto para um conjunto de termos (contagem de termos presentes). */
export function relevance(text: string, terms: string[]): number {
  if (terms.length === 0) return 0;
  const words = new Set(keywords(text));
  let score = 0;
  for (const t of terms) {
    if (words.has(t)) score += 2;
    else if ([...words].some((w) => w.startsWith(t.slice(0, Math.max(4, t.length - 2))))) score += 1;
  }
  return score;
}

/**
 * Seleciona os segmentos mais relevantes para uma pergunta, mantendo a ordem cronológica e
 * incluindo vizinhos imediatos para preservar o contexto, até o limite de caracteres.
 */
export function selectRelevantSegments(
  segments: TranscriptSegmentDTO[],
  question: string,
  durationMs: number,
  limit = CONTEXT_CHAR_LIMIT,
): TranscriptSegmentDTO[] {
  const full = segments.reduce((acc, s) => acc + contextLine(s, durationMs).length + 1, 0);
  if (full <= limit) return segments;

  const terms = keywords(question);
  const ranked = segments
    .map((s, i) => ({ i, score: relevance(s.text, terms) }))
    .filter((r) => r.score > 0)
    .sort((a, b) => b.score - a.score);

  const chosen = new Set<number>();
  let size = 0;
  for (const { i } of ranked) {
    for (const j of [i - 1, i, i + 1]) {
      if (j < 0 || j >= segments.length || chosen.has(j)) continue;
      const len = contextLine(segments[j], durationMs).length + 1;
      if (size + len > limit) continue;
      chosen.add(j);
      size += len;
    }
    if (size >= limit) break;
  }
  if (chosen.size === 0) {
    // Sem termos coincidentes: usa o início da transcrição dentro do limite.
    const head: TranscriptSegmentDTO[] = [];
    let used = 0;
    for (const s of segments) {
      const len = contextLine(s, durationMs).length + 1;
      if (used + len > limit) break;
      head.push(s);
      used += len;
    }
    return head;
  }
  return [...chosen].sort((a, b) => a - b).map((j) => segments[j]);
}

/** Índices de segmentos citados no formato `[#n]` ou `[#n MM:SS]`. */
export function citedIndexes(text: string): number[] {
  const out: number[] = [];
  for (const m of text.matchAll(/\[#(\d+)(?:\s+[\d:]+)?\]/g)) {
    const n = Number(m[1]);
    if (!out.includes(n)) out.push(n);
  }
  return out;
}
