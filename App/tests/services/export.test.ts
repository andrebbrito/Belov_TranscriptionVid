import { describe, expect, it } from "vitest";
import type { MediaFileDTO, TranscriptSegmentDTO } from "@/lib/dto";
import type { ExportOptions } from "@/lib/validators/transcript";
import { assertImplementedFormat, exportService } from "@/services/export/export.service";

const media = { id: "m1", title: "Reunião de Projeto", durationSec: 30 } as MediaFileDTO;
const segments: TranscriptSegmentDTO[] = [
  { id: "s1", index: 0, startMs: 0, endMs: 4200, speakerId: "0", speakerLabel: "Ana", text: "Olá, vamos começar.", translatedText: "Hi, let's start.", editedAt: null },
  { id: "s2", index: 1, startMs: 65_000, endMs: 70_500, speakerId: "1", speakerLabel: "Bruno", text: "Ação: revisar o orçamento 中文.", translatedText: null, editedAt: null },
];
const summary = { topics: ["Planejamento"], keyPoints: ["Orçamento aprovado"], nextSteps: ["Revisar cronograma"] };

const opts = (o: Partial<ExportOptions>): ExportOptions => ({
  format: "txt",
  includeTimestamps: true,
  includeSpeakers: true,
  includeSummary: false,
  useTranslation: false,
  ...o,
});

async function run(o: Partial<ExportOptions>, withSummary = false) {
  return exportService.export({ media, segments, summary: withSummary ? summary : undefined }, opts(o));
}

describe("exportService", () => {
  it("txt respeita marcadores de tempo e falantes", async () => {
    const full = (await run({ format: "txt" })).buffer.toString("utf8");
    expect(full).toContain("[00:00] Ana: Olá, vamos começar.");
    expect(full).toContain("[01:05] Bruno:");

    const plain = (await run({ format: "txt", includeTimestamps: false, includeSpeakers: false })).buffer.toString("utf8");
    expect(plain).toContain("\nOlá, vamos começar.");
    expect(plain).not.toContain("[00:00]");
    expect(plain).not.toContain("Ana:");
  });

  it("usa versão traduzida quando disponível e cai para o original quando não há tradução", async () => {
    const out = (await run({ format: "txt", useTranslation: true })).buffer.toString("utf8");
    expect(out).toContain("Hi, let's start.");
    expect(out).toContain("revisar o orçamento");
  });

  it("inclui resumo da IA apenas quando solicitado e existente", async () => {
    const md = (await run({ format: "md", includeSummary: true }, true)).buffer.toString("utf8");
    expect(md).toContain("## Resumo da IA");
    expect(md).toContain("- Orçamento aprovado");
    const noSummary = (await run({ format: "md", includeSummary: true }, false)).buffer.toString("utf8");
    expect(noSummary).not.toContain("Resumo da IA");
  });

  it("srt e vtt sempre incluem tempos no formato correto", async () => {
    const srt = (await run({ format: "srt", includeTimestamps: false })).buffer.toString("utf8");
    expect(srt).toContain("1\n00:00:00,000 --> 00:00:04,200\nAna: Olá, vamos começar.");
    expect(srt).toContain("2\n00:01:05,000 --> 00:01:10,500");

    const vtt = await run({ format: "vtt", includeSpeakers: false });
    const text = vtt.buffer.toString("utf8");
    expect(text.startsWith("WEBVTT\n")).toBe(true);
    expect(text).toContain("00:01:05.000 --> 00:01:10.500\nAção: revisar");
    expect(vtt.fileName).toBe("Reuniao-de-Projeto.vtt");
  });

  it("gera .docx (zip) e .pdf válidos, inclusive com caracteres fora do WinAnsi", async () => {
    const docx = await run({ format: "docx", includeSummary: true }, true);
    expect(docx.buffer.subarray(0, 2).toString("latin1")).toBe("PK");
    expect(docx.mimeType).toContain("wordprocessingml");

    const pdf = await run({ format: "pdf", includeSummary: true }, true);
    expect(pdf.buffer.subarray(0, 5).toString("latin1")).toBe("%PDF-");
    expect(pdf.fileName.endsWith(".pdf")).toBe(true);
  });

  it("rejeita formatos previstos ainda não implementados", () => {
    expect(() => assertImplementedFormat({ ...opts({}), format: "fcpxml" })).toThrow(/ainda não está disponível/);
    expect(assertImplementedFormat(opts({ format: "md" })).format).toBe("md");
  });
});
