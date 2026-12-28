import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/models/mediaFile.model", () => ({
  mediaFileModel: {
    list: vi.fn(),
    recent: vi.fn(),
    findById: vi.fn(),
    findInternalById: vi.fn(),
    findStatus: vi.fn(),
    create: vi.fn(),
    createWithFile: vi.fn(),
    resetForTranscription: vi.fn(),
    update: vi.fn(),
    delete: vi.fn(),
    requeueInterrupted: vi.fn().mockResolvedValue([]),
  },
}));

vi.mock("@/lib/storage", async () => {
  const actual = await vi.importActual<typeof import("@/lib/storage")>("@/lib/storage");
  return {
    ...actual,
    removeStoredFile: vi.fn(),
    saveMediaBuffer: vi.fn().mockResolvedValue({
      storagePath: "media/test-aula.mp3",
      absolutePath: "/tmp/media/test-aula.mp3",
      sizeBytes: 12,
    }),
  };
});

vi.mock("@/services/media/ffmpeg.service", () => ({
  ffmpegService: {
    probe: vi.fn().mockResolvedValue({ durationSec: 42.5, mimeType: "audio/mpeg", hasVideo: false }),
  },
}));

vi.mock("@/services/transcription/pipeline.service", () => ({
  transcriptionPipeline: {
    enqueue: vi.fn(),
    cancel: vi.fn(),
    getTelemetry: vi.fn().mockReturnValue(null),
    isRunning: vi.fn().mockReturnValue(false),
    recoverInterrupted: vi.fn().mockResolvedValue(undefined),
  },
}));

import { mediaController } from "@/controllers/media.controller";
import { resetEnvCache } from "@/lib/env";
import { removeStoredFile, saveMediaBuffer } from "@/lib/storage";
import { mediaFileModel } from "@/models/mediaFile.model";
import { transcriptionPipeline } from "@/services/transcription/pipeline.service";

const model = vi.mocked(mediaFileModel);
const pipeline = vi.mocked(transcriptionPipeline);
const media = { id: "m1", title: "Aula", status: "QUEUED", progress: 0 } as Awaited<
  ReturnType<typeof mediaFileModel.findById>
>;

beforeEach(() => {
  vi.clearAllMocks();
  process.env.DATABASE_URL = "file:./dev.db";
  resetEnvCache();
});

describe("mediaController", () => {
  it("list repassa filtros validados ao model", async () => {
    model.list.mockResolvedValue({ items: [], total: 0, page: 2, pageSize: 5 });
    const res = await mediaController.list(new Request("http://localhost/api/media?q=aula&tagIds=t1,t2&page=2&pageSize=5"));
    expect(res.status).toBe(200);
    expect(model.list).toHaveBeenCalledWith({ q: "aula", tagIds: ["t1", "t2"], page: 2, pageSize: 5 });
  });

  it("list rejeita status inválido", async () => {
    const res = await mediaController.list(new Request("http://localhost/api/media?status=FOO"));
    expect(res.status).toBe(400);
    expect(model.list).not.toHaveBeenCalled();
  });

  it("create aplica padrões e retorna 201", async () => {
    model.create.mockResolvedValue(media!);
    const req = new Request("http://localhost/api/media", { method: "POST", body: JSON.stringify({ title: "Aula", tagIds: ["t1"] }) });
    const res = await mediaController.create(req);
    expect(res.status).toBe(201);
    expect(model.create).toHaveBeenCalledWith(
      expect.objectContaining({ title: "Aula", tagIds: ["t1"], sourceType: "UPLOAD", language: "auto", diarization: true }),
    );
  });

  it("create retorna 400 para referência inexistente (P2003)", async () => {
    model.create.mockRejectedValue(Object.assign(new Error("fk"), { name: "PrismaClientKnownRequestError", code: "P2003" }));
    const req = new Request("http://localhost/api/media", { method: "POST", body: JSON.stringify({ title: "A", collectionId: "zzz" }) });
    expect((await mediaController.create(req)).status).toBe(400);
  });

  it("upload salva arquivo, cria registro e enfileira pipeline retornando 202", async () => {
    model.createWithFile.mockResolvedValue(media!);
    const form = new FormData();
    form.append("file", new File([new Uint8Array([1, 2, 3, 4])], "reuniao.mp3", { type: "audio/mpeg" }));
    form.append("settings", JSON.stringify({ language: "pt", translateTo: "en", diarization: true }));

    const req = new Request("http://localhost/api/media/upload", { method: "POST", body: form });
    const res = await mediaController.upload(req);
    expect(res.status).toBe(202);
    expect(saveMediaBuffer).toHaveBeenCalled();
    expect(model.createWithFile).toHaveBeenCalledWith(
      expect.objectContaining({
        title: "reuniao",
        sourceType: "UPLOAD",
        durationSec: 42.5,
        language: "pt",
        translateTo: "en",
      }),
    );
    expect(pipeline.enqueue).toHaveBeenCalledWith("m1");
  });

  it("upload rejeita extensão não suportada com 415", async () => {
    const form = new FormData();
    form.append("file", new File(["abc"], "planilha.xlsx", { type: "application/vnd.ms-excel" }));
    const req = new Request("http://localhost/api/media/upload", { method: "POST", body: form });
    const res = await mediaController.upload(req);
    expect(res.status).toBe(415);
    expect(pipeline.enqueue).not.toHaveBeenCalled();
  });

  it("fromUrl aceita URL suportada e enfileira retornando 202", async () => {
    model.createWithFile.mockResolvedValue(media!);
    const req = new Request("http://localhost/api/media/from-url", {
      method: "POST",
      body: JSON.stringify({
        url: "https://www.youtube.com/watch?v=dQw4w9WgXcQ",
        settings: { language: "pt", translateTo: null, diarization: true },
      }),
    });
    const res = await mediaController.fromUrl(req);
    expect(res.status).toBe(202);
    expect(model.createWithFile).toHaveBeenCalledWith(
      expect.objectContaining({
        sourceType: "URL",
        sourceUrl: "https://www.youtube.com/watch?v=dQw4w9WgXcQ",
      }),
    );
    expect(pipeline.enqueue).toHaveBeenCalledWith("m1");
  });

  it("fromUrl rejeita domínio não suportado com 415", async () => {
    const req = new Request("http://localhost/api/media/from-url", {
      method: "POST",
      body: JSON.stringify({
        url: "https://vimeo.com/12345",
        settings: { language: "auto", translateTo: null, diarization: true },
      }),
    });
    const res = await mediaController.fromUrl(req);
    expect(res.status).toBe(415);
    expect(pipeline.enqueue).not.toHaveBeenCalled();
  });

  it("transcribe retorna 409 quando já está em andamento", async () => {
    model.findInternalById.mockResolvedValue({
      id: "m1",
      title: "Aula",
      originalName: "a.mp3",
      sourceType: "UPLOAD",
      sourceUrl: null,
      storagePath: "media/a.mp3",
      mimeType: "audio/mpeg",
      sizeBytes: 100,
      durationSec: 10,
      status: "PROCESSING",
      progress: 50,
      errorMessage: null,
      language: "pt",
      translateTo: null,
      diarization: true,
    });
    const req = new Request("http://localhost/api/media/m1/transcribe", {
      method: "POST",
      body: JSON.stringify({ language: "pt", translateTo: null, diarization: true }),
    });
    const res = await mediaController.transcribe(req, "m1");
    expect(res.status).toBe(409);
  });

  it("status retorna 200 com progresso atual e telemetria ou 404 se inexistente", async () => {
    model.findStatus.mockResolvedValue({ id: "m1", status: "PROCESSING", progress: 25, errorMessage: null });
    pipeline.getTelemetry.mockReturnValue({
      progress: 42,
      stage: "Transcrevendo áudio (01:00 / 02:00)",
      steps: [{ id: "transcribe", label: "Transcrever áudio", status: "active" }],
      logs: ["[01:00] Olá"],
    });
    const resOk = await mediaController.status("m1");
    expect(resOk.status).toBe(200);
    expect(await resOk.json()).toEqual({
      data: {
        id: "m1",
        status: "PROCESSING",
        progress: 42,
        errorMessage: null,
        stage: "Transcrevendo áudio (01:00 / 02:00)",
        steps: [{ id: "transcribe", label: "Transcrever áudio", status: "active" }],
        logs: ["[01:00] Olá"],
      },
    });

    pipeline.getTelemetry.mockReturnValue(null);
    model.findStatus.mockResolvedValue(null);
    const res404 = await mediaController.status("missing");
    expect(res404.status).toBe(404);
  });

  it("get retorna 404 quando não encontrado", async () => {
    model.findById.mockResolvedValue(null);
    const res = await mediaController.get("x");
    expect(res.status).toBe(404);
    expect(((await res.json()) as { error: { code: string } }).error.code).toBe("NOT_FOUND");
  });

  it("remove cancela pipeline, apaga registro e arquivo físico", async () => {
    model.findById.mockResolvedValue(media);
    model.delete.mockResolvedValue({ storagePath: "media/m1.mp3" });
    const res = await mediaController.remove("m1");
    expect(res.status).toBe(204);
    expect(pipeline.cancel).toHaveBeenCalledWith("m1");
    expect(removeStoredFile).toHaveBeenCalledWith("media/m1.mp3");
  });

  it("remove não tenta apagar arquivo quando não há storagePath", async () => {
    model.findById.mockResolvedValue(media);
    model.delete.mockResolvedValue({ storagePath: null });
    await mediaController.remove("m1");
    expect(removeStoredFile).not.toHaveBeenCalled();
  });
});
