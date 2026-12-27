import { z } from "zod";
import type { SummaryContent, SummaryStyle, TranscriptSegmentDTO } from "@/lib/dto";
import { AppError } from "@/lib/http";
import { createAiProvider, extractJson } from "./ai.factory";
import type { AiProvider } from "./ai.interface";
import { chunkTranscript, keywords, speakerOf } from "./transcript-context";

const bullets = z.array(z.coerce.string().trim().min(1)).max(30).catch([]);
export const summaryContentSchema = z.object({
  topics: bullets,
  keyPoints: bullets,
  nextSteps: bullets,
  sections: z
    .array(z.object({ title: z.coerce.string().trim().min(1), bullets }))
    .max(30)
    .optional()
    .catch(undefined),
});

const STYLE_INSTRUCTIONS: Record<SummaryStyle, string> = {
  SIMPLE:
    "Estilo VISÃO GERAL SIMPLES: `topics` com 3 a 8 tópicos principais; `keyPoints` com pontos-chave, decisões e dados relevantes; `nextSteps` com ações e próximos passos mencionados (lista vazia se não houver). Não inclua `sections`.",
  BY_SPEAKER:
    "Estilo POR FALANTE: `sections` com uma seção por falante (`title` = nome do falante exatamente como aparece) e `bullets` com suas principais contribuições, opiniões e compromissos; preencha também `topics`, `keyPoints` e `nextSteps` gerais.",
  BY_FILE_TYPE:
    "Estilo POR TIPO DE ARQUIVO: identifique o tipo da gravação (Reunião, Aula, Entrevista, Podcast, Atendimento, Debate, Vlog ou Outro). A primeira seção de `sections` deve ter `title` = \"Tipo de conteúdo: <tipo>\" com um bullet justificando. Depois crie seções adequadas ao tipo (ex.: Reunião → Decisões, Pendências e responsáveis; Aula → Conceitos, Exemplos, Exercícios; Entrevista → Perguntas e respostas; Atendimento → Problema, Solução, Encaminhamentos). Preencha também `topics`, `keyPoints` e `nextSteps`.",
};

const JSON_SHAPE =
  '{"topics": string[], "keyPoints": string[], "nextSteps": string[], "sections"?: [{"title": string, "bullets": string[]}]}';

function systemPrompt(style: SummaryStyle): string {
  return [
    "Você é um assistente que resume transcrições de áudio e vídeo com precisão.",
    "Use SOMENTE informações presentes na transcrição; não invente fatos, nomes ou números.",
    "Responda no mesmo idioma predominante da transcrição, com bullets curtos e objetivos.",
    STYLE_INSTRUCTIONS[style],
    `Responda exclusivamente com JSON válido no formato ${JSON_SHAPE}.`,
  ].join("\n");
}

function parseSummary(text: string): SummaryContent {
  let raw: unknown;
  try {
    raw = extractJson(text);
  } catch (err) {
    throw new AppError("PROVIDER_ERROR", (err as Error).message);
  }
  const parsed = summaryContentSchema.parse(raw);
  const content: SummaryContent = { topics: parsed.topics, keyPoints: parsed.keyPoints, nextSteps: parsed.nextSteps };
  if (parsed.sections?.length) content.sections = parsed.sections.filter((s) => s.bullets.length > 0);
  return content;
}

async function summarizeWithProvider(
  provider: AiProvider,
  segments: TranscriptSegmentDTO[],
  style: SummaryStyle,
  durationMs: number,
): Promise<{ content: SummaryContent; model: string }> {
  const chunks = chunkTranscript(segments, durationMs);
  const partials: SummaryContent[] = [];
  let model = "";
  for (const [i, chunk] of chunks.entries()) {
    const label = chunks.length > 1 ? ` (parte ${i + 1} de ${chunks.length})` : "";
    const res = await provider.generate({
      responseFormat: "json",
      temperature: 0.2,
      messages: [
        { role: "system", content: systemPrompt(style) },
        { role: "user", content: `Transcrição${label}:\n${chunk}` },
      ],
    });
    model = res.model;
    partials.push(parseSummary(res.text));
  }
  if (partials.length === 1) return { content: partials[0], model };

  // Reduce: consolida os resumos parciais em um resumo final no mesmo formato.
  const res = await provider.generate({
    responseFormat: "json",
    temperature: 0.2,
    messages: [
      { role: "system", content: systemPrompt(style) },
      {
        role: "user",
        content: `Combine os resumos parciais abaixo (de partes consecutivas da mesma transcrição) em um único resumo final, removendo duplicidades e mantendo a ordem cronológica:\n${JSON.stringify(partials)}`,
      },
    ],
  });
  return { content: parseSummary(res.text), model: res.model };
}

// ---------- Mock determinístico (extrativo) ----------

const truncate = (s: string, n = 140) => (s.length > n ? `${s.slice(0, n - 1).trimEnd()}…` : s);
const ACTION_CUES = ["vamos", "proxim", "precis", "acao", "revisar", "enviar", "agendar", "fazer", "definir", "entregar", "prazo"];
const KEY_CUES = ["decid", "importante", "principal", "objetivo", "result", "aprovad", "conclu", "registr", "%"];

function hasCue(text: string, cues: string[]): boolean {
  const norm = text.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");
  return cues.some((c) => norm.includes(c)) || (cues === KEY_CUES && /\d/.test(text));
}

function evenlySpaced<T>(items: T[], n: number): T[] {
  if (items.length <= n) return items;
  const step = items.length / n;
  return Array.from({ length: n }, (_, i) => items[Math.floor(i * step)]);
}

const FILE_TYPES: [string, string[]][] = [
  ["Reunião", ["reuniao", "pauta", "acao", "prazo", "proximos passos", "alinhamento"]],
  ["Aula", ["aula", "conceito", "exemplo", "exercicio", "aluno", "materia"]],
  ["Entrevista", ["entrevista", "pergunta", "trajetoria", "carreira"]],
  ["Podcast", ["podcast", "episodio", "ouvinte"]],
  ["Atendimento", ["cliente", "atendimento", "suporte", "chamado", "problema"]],
];

export function guessFileType(segments: TranscriptSegmentDTO[]): string {
  const text = segments
    .map((s) => s.text)
    .join(" ")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "");
  let best = { type: "Outro", score: 0 };
  for (const [type, cues] of FILE_TYPES) {
    const score = cues.reduce((acc, c) => acc + (text.split(c).length - 1), 0);
    if (score > best.score) best = { type, score };
  }
  return best.type;
}

export function mockSummary(segments: TranscriptSegmentDTO[], style: SummaryStyle): SummaryContent {
  const texts = segments.map((s) => s.text.trim()).filter(Boolean);
  const topics = evenlySpaced(texts, 5).map((t) => truncate(t, 100));
  const keyPoints = texts.filter((t) => hasCue(t, KEY_CUES)).slice(0, 5).map((t) => truncate(t));
  const nextSteps = texts.filter((t) => hasCue(t, ACTION_CUES)).slice(0, 5).map((t) => truncate(t));
  const content: SummaryContent = {
    topics,
    keyPoints: keyPoints.length ? keyPoints : topics.slice(0, 3),
    nextSteps,
  };

  if (style === "BY_SPEAKER") {
    const bySpeaker = new Map<string, string[]>();
    for (const seg of segments) {
      const name = speakerOf(seg);
      bySpeaker.set(name, [...(bySpeaker.get(name) ?? []), seg.text.trim()]);
    }
    content.sections = [...bySpeaker.entries()].map(([title, lines]) => ({
      title,
      bullets: [...lines].sort((a, b) => b.length - a.length).slice(0, 3).map((t) => truncate(t)),
    }));
  }

  if (style === "BY_FILE_TYPE") {
    const type = guessFileType(segments);
    const terms = keywords(texts.join(" ")).slice(0, 6);
    content.sections = [
      { title: `Tipo de conteúdo: ${type}`, bullets: [`Classificação heurística pelos termos: ${terms.join(", ") || "—"}.`] },
      { title: "Destaques", bullets: content.keyPoints },
    ];
  }
  return content;
}

export const summaryService = {
  /** Gera o resumo estruturado de uma transcrição no estilo solicitado. */
  async summarize(
    segments: TranscriptSegmentDTO[],
    style: SummaryStyle,
    durationMs: number,
    provider: AiProvider = createAiProvider(),
  ): Promise<{ content: SummaryContent; provider: string; model: string | null }> {
    if (segments.length === 0) {
      throw new AppError("VALIDATION_ERROR", "Este arquivo ainda não possui transcrição para resumir.");
    }
    if (provider.name === "mock") {
      return { content: mockSummary(segments, style), provider: "mock", model: "mock" };
    }
    const { content, model } = await summarizeWithProvider(provider, segments, style, durationMs);
    return { content, provider: provider.name, model };
  },
};
