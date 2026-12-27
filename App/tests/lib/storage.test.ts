import path from "node:path";
import { describe, expect, it } from "vitest";
import { AppError } from "@/lib/http";
import { resolveStoragePath, sanitizeFilename, validateMediaUpload } from "@/lib/storage";

const root = path.resolve("/tmp/belov-storage");

describe("resolveStoragePath", () => {
  it("resolve caminhos dentro da raiz", () => {
    expect(resolveStoragePath("media/a.mp3", root)).toBe(path.join(root, "media", "a.mp3"));
  });

  it.each(["../fora.txt", "media/../../fora.txt", "", path.resolve("/etc/passwd")])("bloqueia path traversal: %s", (p) => {
    expect(() => resolveStoragePath(p, root)).toThrow();
  });
});

describe("sanitizeFilename", () => {
  it("remove acentos, espaços e path separators preservando a extensão", () => {
    expect(sanitizeFilename("../../Reunião de Alinhamento (2026).mp3")).toBe("Reuniao-de-Alinhamento-2026.mp3");
  });

  it("usa fallback 'media' quando o nome fica vazio", () => {
    expect(sanitizeFilename("!!!.wav")).toBe("media.wav");
  });
});

describe("validateMediaUpload", () => {
  it("aceita extensão e MIME válidos", () => {
    const res = validateMediaUpload({
      fileName: "aula.mp3",
      mimeType: "audio/mpeg",
      sizeBytes: 1024,
      maxUploadSizeMb: 10,
    });
    expect(res).toEqual({ extension: ".mp3", mimeType: "audio/mpeg" });
  });

  it("rejeita extensão não suportada com 415 UNSUPPORTED_MEDIA", () => {
    try {
      validateMediaUpload({ fileName: "doc.pdf", mimeType: "application/pdf", sizeBytes: 100, maxUploadSizeMb: 10 });
      expect.unreachable();
    } catch (err) {
      expect(err).toBeInstanceOf(AppError);
      expect((err as AppError).code).toBe("UNSUPPORTED_MEDIA");
      expect((err as AppError).status).toBe(415);
    }
  });

  it("rejeita MIME não áudio/vídeo com 415 UNSUPPORTED_MEDIA", () => {
    try {
      validateMediaUpload({ fileName: "falso.mp3", mimeType: "text/plain", sizeBytes: 100, maxUploadSizeMb: 10 });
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
