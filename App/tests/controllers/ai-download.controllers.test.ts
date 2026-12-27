import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/models/mediaFile.model", () => ({
  mediaFileModel: { findById: vi.fn(), findStatus: vi.fn() },
}));
vi.mock("@/models/transcriptSegment.model", () => ({
  transcriptSegmentModel: { listByMedia: vi.fn(), searchLibrary: vi.fn() },
}));
vi.mock("@/models/summary.model", () => ({
  summaryModel: { listByMedia: vi.fn(), upsert: vi.fn(async (d: Record<string, unknown>) => ({ id: "sum1", ...d })) },
}));
vi.mock("@/models/chatMessage.model", () => ({
  chatMessageModel: {
    listByMedia: vi.fn(),
    findById: vi.fn(),
    create: vi.fn(async (d: Record<string, unknown>) => ({ id: d.role === "USER" ? "u1" : "a1", isPinned: false, pinnedSegmentId: null, createdAt: "2026-12-27T00:00:00.000Z", ...d })),
    updateContent: vi.fn(async (id: string, content: string) => ({ id, content, isPinned: false })),
    setPin: vi.fn(async (id: string, isPinned: boolean, pinnedSegmentId: string | null) => ({ id, isPinned, pinnedSegmentId })),
  },
}));
vi.mock("@/models/downloadJob.model", () => ({
  downloadJobModel: { findInternalById: vi.fn(), list: vi.fn(async () => []), findExpired: vi.fn(async () => []), markExpired: vi.fn(async () => 0), findInterrupted: vi.fn(async () => []) },
}));

import { chatController, libraryController, summaryController } from "@/controllers/ai.controller";
import { downloadController } from "@/controllers/download.controller";
import { resetEnvCache } from "@/lib/env";
import { chatMessageModel } from "@/models/chatMessage.model";
import { downloadJobModel } from "@/models/downloadJob.model";
import { mediaFileModel } from "@/models/mediaFile.model";
import { summaryModel } from "@/models/summary.model";
import { transcriptSegmentModel } from "@/models/transcriptSegment.model";

const media = vi.mocked(mediaFileModel);
const segs = vi.mocked(transcriptSegmentModel);
const chat = vi.mocked(chatMessageModel);
const jobs = vi.mocked(downloadJobModel);

const segments = [
  { id: "s0", index: 0, startMs: 0, endMs: 4000, speakerId: "0", speakerLabel: "Ana", text: "Vamos falar do orçamento anual.", translatedText: null, editedAt: null },
  { id: "s1", index: 1, startMs: 5000, endMs: 9000, speakerId: "1", speakerLabel: "Bruno", text: "O orçamento aprovado foi de 50 mil reais.", translatedText: null, editedAt: null },
];

const post = (body: unknown, method = "POST") =>
  new Request("http://localhost/x", { method, body: JSON.stringify(body), headers: { "Content-Type": "application/json" } });

beforeEach(() => {
  vi.clearAllMocks();
  process.env.DATABASE_URL = "file:./dev.db";
  process.env.AI_PROVIDER = "mock";
  resetEnvCache();
  media.findById.mockResolvedValue({ id: "m1", status: "COMPLETED", durationSec: 10 } as never);
  media.findStatus.mockResolvedValue({ id: "m1", status: "COMPLETED", progress: 100, errorMessage: null });
  segs.listByMedia.mockResolvedValue(segments);
  chat.listByMedia.mockResolvedValue([]);
});

describe("summaryController", () => {
  it.each(["SIMPLE", "BY_SPEAKER", "BY_FILE_TYPE"] as const)("gera e persiste resumo %s", async (style) => {
    const res = await summaryController.generate(post({ style }), "m1");
    expect(res.status).toBe(200);
    expect(vi.mocked(summaryModel).upsert).toHaveBeenCalledWith(expect.objectContaining({ mediaFileId: "m1", style, provider: "mock" }));
  });

  it("recusa estilo inválido e mídia não concluída", async () => {
    expect((await summaryController.generate(post({ style: "LONG" }), "m1")).status).toBe(400);
    media.findById.mockResolvedValueOnce({ id: "m1", status: "PROCESSING" } as never);
    expect((await summaryController.generate(post({ style: "SIMPLE" }), "m1")).status).toBe(409);
  });
});

describe("chatController", () => {
  it("persiste pergunta e resposta vinculadas (replyToId)", async () => {
    const res = await chatController.ask(post({ question: "Qual o orçamento aprovado?" }), "m1");
    const body = (await res.json()) as { data: { user: { id: string }; assistant: { content: string; replyToId: string } } };
    expect(res.status).toBe(200);
    expect(body.data.assistant.replyToId).toBe("u1");
    expect(body.data.assistant.content).toContain("50 mil reais");
    expect((await chatController.ask(post({ question: "   " }), "m1")).status).toBe(400);
  });

  it("regenera apenas respostas da IA da mesma mídia", async () => {
    chat.findById.mockImplementation(async (id: string) =>
      id === "a1"
        ? ({ id: "a1", role: "ASSISTANT", content: "x", replyToId: "u1", mediaFileId: "m1", createdAt: "2026-12-27T00:00:01.000Z" } as never)
        : ({ id: "u1", role: "USER", content: "orçamento aprovado?", replyToId: null, mediaFileId: "m1", createdAt: "2026-12-27T00:00:00.000Z" } as never),
    );
    const res = await chatController.regenerate("m1", "a1");
    expect(res.status).toBe(200);
    expect(chat.updateContent).toHaveBeenCalledWith("a1", expect.stringContaining("50 mil"));
    expect((await chatController.regenerate("m1", "u1")).status).toBe(400);
    expect((await chatController.regenerate("outra", "a1")).status).toBe(404);
  });

  it("fixa resposta ao trecho citado e desafixa", async () => {
    chat.findById.mockResolvedValue({ id: "a1", role: "ASSISTANT", content: "Foi 50 mil [#1].", replyToId: null, mediaFileId: "m1" } as never);
    const res = await chatController.pin(post({ isPinned: true }, "PATCH"), "m1", "a1");
    expect(res.status).toBe(200);
    expect(chat.setPin).toHaveBeenCalledWith("a1", true, "s1");

    await chatController.pin(post({ isPinned: false }, "PATCH"), "m1", "a1");
    expect(chat.setPin).toHaveBeenLastCalledWith("a1", false, null);

    expect((await chatController.pin(post({ isPinned: true, pinnedSegmentId: "zz" }, "PATCH"), "m1", "a1")).status).toBe(400);
  });
});

describe("libraryController", () => {
  it("busca termos na biblioteca e devolve resposta com fontes", async () => {
    segs.searchLibrary.mockResolvedValue(segments.map((s) => ({ mediaFileId: "m1", mediaTitle: "Reunião", segment: s })));
    const res = await libraryController.ask(post({ question: "Qual foi o orçamento aprovado?" }));
    const body = (await res.json()) as { data: { sources: { segmentId: string }[] } };
    expect(segs.searchLibrary).toHaveBeenCalledWith({ terms: ["orçamento", "aprovado"], collectionId: undefined });
    expect(body.data.sources[0].segmentId).toBe("s1");
  });
});

describe("downloadController", () => {
  it("valida criação de download e bloqueia arquivo expirado", async () => {
    expect((await downloadController.create(post({ url: "https://vimeo.com/1", format: "MP4", quality: "720p" }))).status).toBe(415);
    expect((await downloadController.create(post({ url: "https://youtu.be/x", format: "MP3", quality: "1080p" }))).status).toBe(400);

    jobs.findInternalById.mockResolvedValueOnce({ id: "j1", status: "COMPLETED", filePath: "downloads/a.mp4", expiresAt: new Date(Date.now() - 1000) } as never);
    const expired = await downloadController.file("j1");
    expect(expired.status).toBe(404);
    expect(((await expired.json()) as { error: { message: string } }).error.message).toMatch(/expirou/);
  });

  it("listagem retorna jobs e dispara limpeza", async () => {
    const res = await downloadController.list(new Request("http://localhost/api/downloads"));
    expect(res.status).toBe(200);
    expect(jobs.findExpired).toHaveBeenCalled();
  });
});
