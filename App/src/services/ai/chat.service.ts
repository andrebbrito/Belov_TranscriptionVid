import type { TranscriptSegmentDTO } from "@/lib/dto";
import { formatTimestamp } from "@/lib/time";
import { createAiProvider } from "./ai.factory";
import type { AiMessage, AiProvider } from "./ai.interface";
import { citedIndexes, contextLine, keywords, relevance, selectRelevantSegments, speakerOf } from "./transcript-context";

export const NOT_FOUND_ANSWER = "A transcrição não contém informações sobre isso.";
const HISTORY_LIMIT = 6;

const SYSTEM_PROMPT = [
  "Você é um assistente que responde perguntas sobre UMA transcrição de áudio/vídeo.",
  "Regras obrigatórias:",
  "1. Responda SOMENTE com base nos trechos da transcrição fornecidos. Não use conhecimento externo nem invente.",
  `2. Se a resposta não estiver na transcrição, responda exatamente: "${NOT_FOUND_ANSWER}"`,
  "3. Cite os trechos usados no formato [#n] (n = número do trecho), logo após a frase correspondente.",
  "4. Seja objetivo e responda no idioma da pergunta.",
].join("\n");

export type ChatTurn = { role: "USER" | "ASSISTANT"; content: string };

/** Resposta determinística: trechos mais relevantes da transcrição, com citação. */
export function mockAnswer(question: string, segments: TranscriptSegmentDTO[], durationMs: number): string {
  const terms = keywords(question);
  const ranked = segments
    .map((s) => ({ s, score: relevance(s.text, terms) }))
    .filter((r) => r.score > 0)
    .sort((a, b) => b.score - a.score || a.s.index - b.s.index)
    .slice(0, 3)
    .sort((a, b) => a.s.index - b.s.index);
  if (ranked.length === 0) return NOT_FOUND_ANSWER;
  const lines = ranked.map(
    ({ s }) => `- ${speakerOf(s)} (${formatTimestamp(s.startMs, durationMs)}): "${s.text.trim()}" [#${s.index}]`,
  );
  return `Com base na transcrição:\n${lines.join("\n")}`;
}

export const chatService = {
  /** Responde a pergunta com grounding estrito nos segmentos da transcrição atual. */
  async answer(params: {
    question: string;
    segments: TranscriptSegmentDTO[];
    history: ChatTurn[];
    durationMs: number;
    provider?: AiProvider;
  }): Promise<{ text: string; model: string; provider: string }> {
    const provider = params.provider ?? createAiProvider();
    if (params.segments.length === 0) return { text: NOT_FOUND_ANSWER, model: "none", provider: provider.name };
    if (provider.name === "mock") {
      return { text: mockAnswer(params.question, params.segments, params.durationMs), model: "mock", provider: "mock" };
    }

    const context = selectRelevantSegments(params.segments, params.question, params.durationMs)
      .map((s) => contextLine(s, params.durationMs))
      .join("\n");
    const history: AiMessage[] = params.history.slice(-HISTORY_LIMIT).map((t) => ({
      role: t.role === "USER" ? "user" : "assistant",
      content: t.content,
    }));
    const res = await provider.generate({
      temperature: 0.1,
      messages: [
        { role: "system", content: `${SYSTEM_PROMPT}\n\nTRANSCRIÇÃO:\n${context}` },
        ...history,
        { role: "user", content: params.question },
      ],
    });
    return { text: res.text.trim(), model: res.model, provider: provider.name };
  },

  /**
   * Segmento ao qual uma resposta deve ser fixada: primeiro trecho citado; senão o mais relevante
   * para o texto da resposta/pergunta; `null` se nada corresponder.
   */
  inferSegment(text: string, segments: TranscriptSegmentDTO[], fallbackQuestion = ""): TranscriptSegmentDTO | null {
    for (const idx of citedIndexes(text)) {
      const seg = segments.find((s) => s.index === idx);
      if (seg) return seg;
    }
    const terms = keywords(`${text} ${fallbackQuestion}`);
    let best: { seg: TranscriptSegmentDTO; score: number } | null = null;
    for (const seg of segments) {
      const score = relevance(seg.text, terms);
      if (score > 0 && (!best || score > best.score)) best = { seg, score };
    }
    return best?.seg ?? null;
  },
};

// ---------- Perguntas sobre a biblioteca ----------

export type LibraryCandidate = { mediaFileId: string; mediaTitle: string; segment: TranscriptSegmentDTO };
export type LibrarySource = { mediaFileId: string; segmentId: string; startMs: number; mediaTitle: string; excerpt: string };

const LIBRARY_PROMPT = [
  "Você responde perguntas sobre uma biblioteca de transcrições usando SOMENTE os trechos fornecidos.",
  `Se a resposta não estiver nos trechos, responda exatamente: "${NOT_FOUND_ANSWER.replace("A transcrição não contém", "As transcrições não contêm")}"`,
  "Cite as fontes no formato [S n] logo após cada afirmação. Responda no idioma da pergunta, de forma objetiva.",
].join("\n");

export const libraryChatService = {
  async answer(
    question: string,
    candidates: LibraryCandidate[],
    provider: AiProvider = createAiProvider(),
  ): Promise<{ answer: string; sources: LibrarySource[] }> {
    const terms = keywords(question);
    const ranked = candidates
      .map((c) => ({ c, score: relevance(c.segment.text, terms) }))
      .filter((r) => r.score > 0)
      .sort((a, b) => b.score - a.score)
      .slice(0, 40)
      .map((r) => r.c);

    const toSource = (c: LibraryCandidate): LibrarySource => ({
      mediaFileId: c.mediaFileId,
      segmentId: c.segment.id,
      startMs: c.segment.startMs,
      mediaTitle: c.mediaTitle,
      excerpt: c.segment.text.trim().slice(0, 220),
    });

    if (ranked.length === 0) {
      return { answer: "Não encontrei trechos nas suas transcrições relacionados a essa pergunta.", sources: [] };
    }

    if (provider.name === "mock") {
      const top = ranked.slice(0, 3);
      const lines = top.map((c, i) => `- "${c.segment.text.trim()}" — ${c.mediaTitle} [S${i + 1}]`);
      return { answer: `Trechos mais relevantes encontrados na biblioteca:\n${lines.join("\n")}`, sources: top.map(toSource) };
    }

    const context = ranked
      .map((c, i) => `[S${i + 1}] (${c.mediaTitle}, ${formatTimestamp(c.segment.startMs)}) ${speakerOf(c.segment)}: ${c.segment.text.trim()}`)
      .join("\n");
    const res = await provider.generate({
      temperature: 0.1,
      messages: [
        { role: "system", content: `${LIBRARY_PROMPT}\n\nTRECHOS:\n${context}` },
        { role: "user", content: question },
      ],
    });
    const cited = [...res.text.matchAll(/\[S\s?(\d+)\]/g)].map((m) => Number(m[1]) - 1);
    const unique = [...new Set(cited)].filter((i) => i >= 0 && i < ranked.length);
    const sources = (unique.length ? unique.map((i) => ranked[i]) : ranked.slice(0, 3)).map(toSource);
    return { answer: res.text.trim(), sources };
  },
};
