import { describe, expect, it } from "vitest";
import { createCollectionSchema, updateCollectionSchema } from "@/lib/validators/collection";
import { listDownloadsQuerySchema } from "@/lib/validators/download";
import { createMediaSchema, listMediaQuerySchema, updateMediaSchema } from "@/lib/validators/media";

describe("collection validators", () => {
  it("aceita nome válido e normaliza espaços", () => {
    expect(createCollectionSchema.parse({ name: "  Podcasts  ", color: "#2563eb" })).toEqual({
      name: "Podcasts",
      color: "#2563eb",
    });
  });

  it("rejeita nome vazio, longo ou cor inválida", () => {
    expect(createCollectionSchema.safeParse({ name: "   " }).success).toBe(false);
    expect(createCollectionSchema.safeParse({ name: "x".repeat(61) }).success).toBe(false);
    expect(createCollectionSchema.safeParse({ name: "Ok", color: "azul" }).success).toBe(false);
  });

  it("update exige ao menos um campo", () => {
    expect(updateCollectionSchema.safeParse({}).success).toBe(false);
    expect(updateCollectionSchema.safeParse({ color: "#000000" }).success).toBe(true);
  });
});

describe("media validators", () => {
  it("aplica padrões do Modal de Configurações de Transcrição", () => {
    expect(createMediaSchema.parse({ title: "Aula 1" })).toEqual({
      title: "Aula 1",
      tagIds: [],
      sourceType: "UPLOAD",
      language: "auto",
      diarization: true,
    });
  });

  it("exige sourceUrl quando sourceType = URL", () => {
    const r = createMediaSchema.safeParse({ title: "Vídeo", sourceType: "URL" });
    expect(r.success).toBe(false);
    expect(createMediaSchema.safeParse({ title: "Vídeo", sourceType: "URL", sourceUrl: "https://youtu.be/x" }).success).toBe(true);
  });

  it("valida códigos de idioma", () => {
    expect(createMediaSchema.safeParse({ title: "A", language: "pt", translateTo: "en" }).success).toBe(true);
    expect(createMediaSchema.safeParse({ title: "A", language: "portugues" }).success).toBe(false);
    expect(createMediaSchema.safeParse({ title: "A", translateTo: "auto" }).success).toBe(false);
  });

  it("update aceita collectionId null (remover da coleção) e rejeita corpo vazio", () => {
    expect(updateMediaSchema.safeParse({ collectionId: null }).success).toBe(true);
    expect(updateMediaSchema.safeParse({}).success).toBe(false);
  });

  it("query de listagem converte paginação e tags CSV", () => {
    expect(listMediaQuerySchema.parse({ tagIds: "a, b,,c", page: "2", pageSize: "50" })).toEqual({
      tagIds: ["a", "b", "c"],
      page: 2,
      pageSize: 50,
    });
    expect(listMediaQuerySchema.parse({})).toMatchObject({ page: 1, pageSize: 20 });
    expect(listMediaQuerySchema.safeParse({ pageSize: "500" }).success).toBe(false);
    expect(listMediaQuerySchema.safeParse({ status: "DONE" }).success).toBe(false);
  });
});

describe("download validators", () => {
  it("interpreta includeExpired", () => {
    expect(listDownloadsQuerySchema.parse({}).includeExpired).toBe(false);
    expect(listDownloadsQuerySchema.parse({ includeExpired: "true" }).includeExpired).toBe(true);
    expect(listDownloadsQuerySchema.parse({ includeExpired: "0" }).includeExpired).toBe(false);
  });
});
