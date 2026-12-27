import { mkdtemp, rm, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/models/mediaFile.model", () => ({
  mediaFileModel: {
    findById: vi.fn(),
    findInternalById: vi.fn(),
    findStatus: vi.fn(),
    getShareToken: vi.fn(),
    setShareToken: vi.fn(),
    findByShareToken: vi.fn(),
  },
}));
vi.mock("@/models/transcriptSegment.model", () => ({
  transcriptSegmentModel: {
    listByMedia: vi.fn(),
    findById: vi.fn(),
    updateText: vi.fn(),
    renameSpeaker: vi.fn(),
  },
}));
vi.mock("@/models/summary.model", () => ({
  summaryModel: { latestForMedia: vi.fn() },
}));

import { exportController } from "@/controllers/export.controller";
import { shareController } from "@/controllers/share.controller";
import { transcriptController } from "@/controllers/transcript.controller";
import { resetEnvCache } from "@/lib/env";
import { mediaFileModel } from "@/models/mediaFile.model";
import { summaryModel } from "@/models/summary.model";
import { transcriptSegmentModel } from "@/models/transcriptSegment.model";

const mediaModel = vi.mocked(mediaFileModel);
const segModel = vi.mocked(transcriptSegmentModel);
const sumModel = vi.mocked(summaryModel);

let storageDir: string;

beforeAll(async () => {
  storageDir = await mkdtemp(path.join(os.tmpdir(), "belov-ws-"));
  await writeFile(path.join(storageDir, "audio.mp3"), Buffer.from("0123456789abcdefghij"));
});
afterAll(async () => {
  await rm(storageDir, { recursive: true, force: true });
});

beforeEach(() => {
  vi.clearAllMocks();
  process.env.DATABASE_URL = "file:./dev.db";
  process.env.STORAGE_DIR = storageDir;
  process.env.APP_URL = "http://localhost:3000";
  resetEnvCache();
});

const json = (body: unknown, method = "PATCH") =>
  new Request("http://localhost/x", { method, body: JSON.stringify(body), headers: { "Content-Type": "application/json" } });

const segment = { id: "s1", index: 0, startMs: 0, endMs: 1000, speakerId: "0", speakerLabel: "Falante 1", text: "Oi", translatedText: null, editedAt: null };
const internal = {
  id: "m1", title: "Aula", originalName: "aula.mp3", sourceType: "UPLOAD", sourceUrl: null, storagePath: "audio.mp3",
  mimeType: "audio/mpeg", sizeBytes: 20, durationSec: 1, status: "COMPLETED", progress: 100, errorMessage: null,
  language: "pt", translateTo: null, diarization: true,
} as const;

describe("transcriptController", () => {
  it("edita texto do segmento e retorna 404 para segmento inexistente", async () => {
    segModel.findById.mockResolvedValueOnce({ ...segment, mediaFileId: "m1" });
    segModel.updateText.mockResolvedValueOnce({ ...segment, text: "Olá", editedAt: "2026-12-27T00:00:00.000Z" });
    const res = await transcriptController.updateSegment(json({ text: "  Olá " }), "s1");
    expect(res.status).toBe(200);
    expect(segModel.updateText).toHaveBeenCalledWith("s1", { text: "Olá" });

    segModel.findById.mockResolvedValueOnce(null);
    expect((await transcriptController.updateSegment(json({ text: "x" }), "nope")).status).toBe(404);
  });

  it("rejeita texto vazio", async () => {
    const res = await transcriptController.updateSegment(json({ text: "   " }), "s1");
    expect(res.status).toBe(400);
  });

  it("renomeia falante em lote", async () => {
    mediaModel.findStatus.mockResolvedValue({ id: "m1", status: "COMPLETED", progress: 100, errorMessage: null });
    segModel.renameSpeaker.mockResolvedValueOnce(3);
    const res = await transcriptController.renameSpeaker(json({ speakerId: "0", speakerLabel: "Ana" }), "m1");
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ data: { updated: 3 } });
    expect(segModel.renameSpeaker).toHaveBeenCalledWith("m1", "0", "Ana");
  });
});

describe("exportController", () => {
  it("stream responde 206 com Content-Range para requisições Range", async () => {
    mediaModel.findInternalById.mockResolvedValue({ ...internal });
    const req = new Request("http://localhost/api/media/m1/stream", { headers: { Range: "bytes=5-9" } });
    const res = await exportController.stream(req, "m1");
    expect(res.status).toBe(206);
    expect(res.headers.get("Content-Range")).toBe("bytes 5-9/20");
    expect(res.headers.get("Accept-Ranges")).toBe("bytes");
    expect(await res.text()).toBe("56789");
  });

  it("stream sem Range devolve 200 e arquivo inteiro; Range inválido devolve 416", async () => {
    mediaModel.findInternalById.mockResolvedValue({ ...internal });
    const full = await exportController.stream(new Request("http://localhost/s"), "m1");
    expect(full.status).toBe(200);
    expect((await full.text()).length).toBe(20);
    const bad = await exportController.stream(new Request("http://localhost/s", { headers: { Range: "bytes=50-" } }), "m1");
    expect(bad.status).toBe(416);
  });

  it("download da mídia original usa Content-Disposition attachment", async () => {
    mediaModel.findInternalById.mockResolvedValue({ ...internal });
    const res = await exportController.originalFile("m1");
    expect(res.status).toBe(200);
    expect(res.headers.get("Content-Disposition")).toContain('attachment; filename="aula.mp3"');
  });

  it("exporta arquivo binário com resumo quando solicitado", async () => {
    mediaModel.findById.mockResolvedValue({ id: "m1", title: "Aula", durationSec: 1 } as never);
    segModel.listByMedia.mockResolvedValue([segment]);
    sumModel.latestForMedia.mockResolvedValue({
      id: "sum1", style: "SIMPLE", provider: "mock", model: null, updatedAt: "",
      content: { topics: ["Tema"], keyPoints: [], nextSteps: [] },
    });
    const res = await exportController.export(json({ format: "txt", includeSummary: true }, "POST"), "m1");
    expect(res.status).toBe(200);
    expect(res.headers.get("Content-Disposition")).toContain("Aula.txt");
    const text = await res.text();
    expect(text).toContain("RESUMO DA IA");
    expect(text).toContain("[00:00] Falante 1: Oi");
  });

  it("exportação falha com 400 para formato previsto e sem transcrição", async () => {
    expect((await exportController.export(json({ format: "xml" }, "POST"), "m1")).status).toBe(400);
    mediaModel.findById.mockResolvedValue({ id: "m1", title: "Aula" } as never);
    segModel.listByMedia.mockResolvedValue([]);
    expect((await exportController.export(json({ format: "txt" }, "POST"), "m1")).status).toBe(400);
  });
});

describe("shareController", () => {
  it("gera token novo para mídia concluída e reaproveita token existente", async () => {
    mediaModel.getShareToken.mockResolvedValueOnce(null);
    mediaModel.findStatus.mockResolvedValue({ id: "m1", status: "COMPLETED", progress: 100, errorMessage: null });
    const res = await shareController.create("m1");
    const { data } = (await res.json()) as { data: { shareToken: string; shareUrl: string } };
    expect(data.shareToken).toMatch(/^[A-Za-z0-9_-]{32}$/);
    expect(data.shareUrl).toBe(`http://localhost:3000/share/${data.shareToken}`);
    expect(mediaModel.setShareToken).toHaveBeenCalledWith("m1", data.shareToken);

    mediaModel.getShareToken.mockResolvedValueOnce("existing_token_abcdefgh");
    const again = (await (await shareController.create("m1")).json()) as { data: { shareToken: string } };
    expect(again.data.shareToken).toBe("existing_token_abcdefgh");
    expect(mediaModel.setShareToken).toHaveBeenCalledTimes(1);
  });

  it("não compartilha mídia em processamento e revoga link", async () => {
    mediaModel.getShareToken.mockResolvedValueOnce(null);
    mediaModel.findStatus.mockResolvedValue({ id: "m1", status: "PROCESSING", progress: 10, errorMessage: null });
    expect((await shareController.create("m1")).status).toBe(409);

    mediaModel.getShareToken.mockResolvedValueOnce("tok_abcdefghijklmnop");
    expect((await shareController.revoke("m1")).status).toBe(204);
    expect(mediaModel.setShareToken).toHaveBeenCalledWith("m1", null);
  });

  it("página pública expõe apenas dados públicos e recusa token inválido/revogado", async () => {
    mediaModel.findByShareToken.mockResolvedValueOnce({
      id: "m1", status: "COMPLETED", storagePath: "audio.mp3",
      dto: { title: "Aula", durationSec: 1, mimeType: "audio/mpeg", language: "pt", createdAt: "2026-12-27T00:00:00.000Z" },
    });
    segModel.listByMedia.mockResolvedValueOnce([segment]);
    const res = await shareController.getPublic("tok_abcdefghijklmnop");
    const body = (await res.json()) as { data: { media: Record<string, unknown> } };
    expect(res.status).toBe(200);
    expect(Object.keys(body.data.media).sort()).toEqual(["createdAt", "durationSec", "language", "mimeType", "title"]);

    expect((await shareController.getPublic("../etc")).status).toBe(404);
    mediaModel.findByShareToken.mockResolvedValueOnce(null);
    expect((await shareController.getPublic("tok_revogado_123456")).status).toBe(404);
  });
});
