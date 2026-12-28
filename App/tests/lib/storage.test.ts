import path from "node:path";
import { describe, expect, it } from "vitest";
import { AppError } from "@/lib/http";
import { resolveStoragePath, sanitizeFilename, validateMediaUpload } from "@/lib/storage";

const root = path.resolve("/tmp/belov-storage");

describe("resolveStoragePath", () => {
  it("resolve caminhos dentro da raiz", () => {
    expect(resolveStoragePath("media/a.mp4", root)).toBe(path.join(root, "media", "a.mp4"));
  });

  it.each(["../fora.txt", "media/../../fora.txt", "", path.resolve("/etc/passwd")])("bloqueia path traversal: %s", (p) => {
    expect(() => resolveStoragePath(p, root)).toThrow();
  });
});

describe("sanitizeFilename", () => {
  it("remove acentos, espaços e path separators preservando a extensão", () => {
    expect(sanitizeFilename("../../Reunião de Alinhamento (2026).mp4")).toBe("Reuniao-de-Alinhamento-2026.mp4");
  });

  it("usa fallback 'media' quando o nome fica vazio", () => {
    expect(sanitizeFilename("!!!.mp4")).toBe("media.mp4");
  });
});

describe("validateMediaUpload", () => {
  it("aceita vídeo .mp4 no upload", () => {
    const res = validateMediaUpload({
      fileName: "reuniao.mp4",
      mimeType: "video/mp4",
      sizeBytes: 1024,
      sourceType: "UPLOAD",
      maxUploadSizeMb: 10,
    });
    expect(res).toEqual({ extension: ".mp4", mimeType: "video/mp4" });
  });

  it("aceita áudio .webm quando sourceType = RECORDING (microfone)", () => {
    const res = validateMediaUpload({
      fileName: "gravacao.webm",
      mimeType: "audio/webm",
      sizeBytes: 1024,
      sourceType: "RECORDING",
      maxUploadSizeMb: 10,
    });
    expect(res).toEqual({ extension: ".webm", mimeType: "audio/webm" });
  });

  it("rejeita extensões diferentes de .mp4 no upload com 415 UNSUPPORTED_MEDIA", () => {
    for (const fileName of ["audio.mp3", "video.mov", "doc.pdf"]) {
      try {
        validateMediaUpload({ fileName, mimeType: "video/mp4", sizeBytes: 100, sourceType: "UPLOAD", maxUploadSizeMb: 10 });
        expect.unreachable();
      } catch (err) {
        expect(err).toBeInstanceOf(AppError);
        expect((err as AppError).code).toBe("UNSUPPORTED_MEDIA");
        expect((err as AppError).status).toBe(415);
      }
    }
  });

  it("rejeita MIME não áudio/vídeo com 415 UNSUPPORTED_MEDIA", () => {
    try {
      validateMediaUpload({ fileName: "falso.mp4", mimeType: "text/plain", sizeBytes: 100, maxUploadSizeMb: 10 });
      expect.unreachable();
    } catch (err) {
      expect(err).toBeInstanceOf(AppError);
      expect((err as AppError).code).toBe("UNSUPPORTED_MEDIA");
    }
  });

  it("rejeita arquivo acima do limite com 413 PAYLOAD_TOO_LARGE", () => {
    try {
      validateMediaUpload({
        fileName: "grande.mp4",
        mimeType: "video/mp4",
        sizeBytes: 2 * 1024 * 1024,
        maxUploadSizeMb: 1,
      });
      expect.unreachable();
    } catch (err) {
      expect(err).toBeInstanceOf(AppError);
      expect((err as AppError).code).toBe("PAYLOAD_TOO_LARGE");
      expect((err as AppError).status).toBe(413);
    }
  });
});
