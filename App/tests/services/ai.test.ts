import { beforeEach, describe, expect, it } from "vitest";
import type { TranscriptSegmentDTO } from "@/lib/dto";
import { resetEnvCache } from "@/lib/env";
import { createAiProvider, extractJson } from "@/services/ai/ai.factory";
import type { AiGenerateParams, AiProvider } from "@/services/ai/ai.interface";
import { chatService, libraryChatService, mockAnswer, NOT_FOUND_ANSWER } from "@/services/ai/chat.service";
import { guessFileType, summaryService } from "@/services/ai/summary.service";
import { chunkTranscript, citedIndexes, selectRelevantSegments } from "@/services/ai/transcript-context";

const seg = (index: number, speakerId: string, label: string, text: string): TranscriptSegmentDTO => ({
  id: `s${index}`,
  index,
  startMs: index * 5000,
  endMs: index * 5000 + 4000,
  speakerId,
  speakerLabel: label,
  text,
  translatedText: null,
  editedAt: null,
});

const segments = [
  seg(0, "0", "Ana", "Bom dia, esta é a reunião de planejamento do projeto Belov."),
  seg(1, "1", "Bruno", "O orçamento aprovado foi de 50 mil reais para o trimestre."),
  seg(2, "0", "Ana", "Precisamos revisar o cronograma e enviar o relatório até sexta."),
  seg(3, "1", "Bruno", "Combinado, vou agendar a próxima reunião com o cliente."),
];

/** Provider falso que registra chamadas e devolve respostas programadas. */
class FakeProvider implements AiProvider {
  readonly name = "openai" as const;
  calls: AiGenerateParams[] = [];
  constructor(private readonly replies: string[]) {}
  async generate(params: AiGenerateParams) {
    this.calls.push(params);
    return { text: this.replies[Math.min(this.calls.length - 1, this.replies.length - 1)], model: "fake-model" };
  }
}

beforeEach(() => {
  process.env.DATABASE_URL = "file:./dev.db";
  process.env.AI_PROVIDER = "mock";
  resetEnvCache();
});

describe("ai.factory", () => {
  it("resolve provider pelo AI_PROVIDER e extrai JSON com cercas", () => {
    expect(createAiProvider().name).toBe("mock");
    expect(createAiProvider("gemini").name).toBe("gemini");
    expect(extractJson('```json\n{"a":1}\n```')).toEqual({ a: 1 });
    expect(extractJson('Segue: {"b":[2]} fim')).toEqual({ b: [2] });
    expect(() => extractJson("sem json")).toThrow();
  });
});

describe("summaryService (mock)", () => {
  it("gera os 3 estilos com tópicos, pontos-chave e próximos passos", async () => {
    const simple = await summaryService.summarize(segments, "SIMPLE", 20000);
    expect(simple.provider).toBe("mock");
    expect(simple.content.topics.length).toBeGreaterThan(0);
    expect(simple.content.keyPoints.some((k) => k.includes("50 mil"))).toBe(true);
    expect(simple.content.nextSteps.some((n) => n.includes("revisar o cronograma"))).toBe(true);
    expect(simple.content.sections).toBeUndefined();

    const bySpeaker = await summaryService.summarize(segments, "BY_SPEAKER", 20000);
    expect(bySpeaker.content.sections?.map((s) => s.title)).toEqual(["Ana", "Bruno"]);

    const byType = await summaryService.summarize(segments, "BY_FILE_TYPE", 20000);
    expect(byType.content.sections?.[0].title).toBe("Tipo de conteúdo: Reunião");
  });

  it("classifica tipo de arquivo por termos", () => {
    expect(guessFileType([seg(0, "0", "P", "Nesta aula vamos ver o conceito e um exemplo de exercício")])).toBe("Aula");
    expect(guessFileType([seg(0, "0", "P", "Olá")])).toBe("Outro");
  });

  it("rejeita transcrição vazia", async () => {
    await expect(summaryService.summarize([], "SIMPLE", 0)).rejects.toThrow(/não possui transcrição/);
  });
});

describe("summaryService (provider real simulado)", () => {
  it("valida o JSON do modelo e aplica map-reduce em transcrições longas", async () => {
    const long = Array.from({ length: 400 }, (_, i) => seg(i, String(i % 2), i % 2 ? "Bruno" : "Ana", "x".repeat(120)));
    expect(chunkTranscript(long, 2_000_000).length).toBeGreaterThan(1);

    const partial = JSON.stringify({ topics: ["parcial"], keyPoints: [], nextSteps: [] });
    const final = JSON.stringify({ topics: ["final"], keyPoints: ["k"], nextSteps: ["n"], sections: [{ title: "Ana", bullets: ["b"] }] });
    const chunks = chunkTranscript(long, 2_000_000).length;
    const provider = new FakeProvider([...Array(chunks).fill(partial), final]);

    const res = await summaryService.summarize(long, "BY_SPEAKER", 2_000_000, provider);
    expect(provider.calls).toHaveLength(chunks + 1);
    expect(provider.calls[0].responseFormat).toBe("json");
    expect(provider.calls[0].messages[0].content).toContain("POR FALANTE");
    expect(res).toMatchObject({ provider: "openai", model: "fake-model", content: { topics: ["final"], sections: [{ title: "Ana" }] } });
  });

  it("converte resposta inválida em PROVIDER_ERROR", async () => {
    await expect(summaryService.summarize(segments, "SIMPLE", 1, new FakeProvider(["não é json"]))).rejects.toMatchObject({
      code: "PROVIDER_ERROR",
    });
  });
});

describe("chatService", () => {
  it("mock responde somente com trechos relevantes e cita os segmentos", () => {
    const answer = mockAnswer("Qual foi o orçamento aprovado?", segments, 20000);
    expect(answer).toContain("50 mil reais");
    expect(citedIndexes(answer)).toEqual([1]);
    expect(mockAnswer("Qual a cor do céu em Marte?", segments, 20000)).toBe(NOT_FOUND_ANSWER);
  });

  it("provider real recebe instrução de grounding, transcrição e histórico", async () => {
    const provider = new FakeProvider(["O orçamento foi de 50 mil [#1]."]);
    const res = await chatService.answer({
      question: "E o orçamento?",
      segments,
      history: [{ role: "USER", content: "Oi" }, { role: "ASSISTANT", content: "Olá" }],
      durationMs: 20000,
      provider,
    });
    expect(res.text).toBe("O orçamento foi de 50 mil [#1].");
    const sys = provider.calls[0].messages[0].content;
    expect(sys).toContain("SOMENTE com base nos trechos");
    expect(sys).toContain("[#1 00:05] Bruno: O orçamento aprovado");
    expect(provider.calls[0].messages.map((m) => m.role)).toEqual(["system", "user", "assistant", "user"]);
  });

  it("infere o trecho para fixação pela citação ou por relevância", () => {
    expect(chatService.inferSegment("Resposta [#2 00:10]", segments)?.id).toBe("s2");
    expect(chatService.inferSegment("Bruno vai agendar com o cliente", segments)?.id).toBe("s3");
    expect(chatService.inferSegment("zzz", segments)).toBeNull();
  });

  it("seleciona trechos relevantes quando a transcrição excede o limite", () => {
    const many = Array.from({ length: 300 }, (_, i) => seg(i, "0", "Ana", i === 150 ? "O contrato com a Petrobras foi assinado." : "conversa genérica sobre assuntos diversos"));
    const chosen = selectRelevantSegments(many, "contrato Petrobras", 100000, 500);
    expect(chosen.map((s) => s.index)).toEqual([149, 150, 151]);
  });
});

describe("libraryChatService", () => {
  it("retorna fontes dos trechos mais relevantes da biblioteca", async () => {
    const candidates = segments.map((s) => ({ mediaFileId: "m1", mediaTitle: "Reunião", segment: s }));
    const res = await libraryChatService.answer("orçamento aprovado", candidates);
    expect(res.sources[0]).toMatchObject({ mediaFileId: "m1", segmentId: "s1", startMs: 5000 });
    const none = await libraryChatService.answer("astronomia", candidates);
    expect(none.sources).toEqual([]);
  });
});
