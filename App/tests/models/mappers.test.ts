import { describe, expect, it } from "vitest";
import { toCollectionDTO } from "@/models/collection.model";
import { toMediaFileDTO } from "@/models/mediaFile.model";

const date = new Date("2026-12-27T12:00:00Z");

describe("toMediaFileDTO", () => {
  const base = {
    id: "m1",
    title: "Entrevista",
    originalName: "entrevista.mp4",
    sourceType: "UPLOAD",
    sourceUrl: null,
    storagePath: "media/m1.mp4",
    mimeType: "video/mp4",
    sizeBytes: 1000,
    durationSec: 3725,
    status: "QUEUED",
    progress: 0,
    errorMessage: null,
    language: "pt",
    detectedLanguage: null,
    translateTo: null,
    diarization: true,
    provider: null,
    shareToken: null,
    sharedAt: null,
    collectionId: "c1",
    collection: { id: "c1", name: "Interview" },
    tags: [{ mediaFileId: "m1", tagId: "t1", tag: { id: "t1", name: "Importante", color: "#dc2626" } }],
    transcribedAt: null,
    createdAt: date,
    updatedAt: date,
  };

  it("expõe duração formatada, tags achatadas e datas ISO sem caminho de storage", () => {
    const dto = toMediaFileDTO(base);
    expect(dto.durationLabel).toBe("01:02:05");
    expect(dto.tags).toEqual([{ id: "t1", name: "Importante", color: "#dc2626" }]);
    expect(dto.createdAt).toBe("2026-12-27T12:00:00.000Z");
    expect(dto.isShared).toBe(false);
    expect(dto).not.toHaveProperty("storagePath");
    expect(dto).not.toHaveProperty("shareToken");
  });

  it("isShared reflete existência de shareToken", () => {
    expect(toMediaFileDTO({ ...base, shareToken: "tok" }).isShared).toBe(true);
  });
});

describe("toCollectionDTO", () => {
  it("usa a contagem de arquivos", () => {
    const dto = toCollectionDTO({
      id: "c1",
      name: "Vlog",
      color: null,
      isDefault: true,
      createdAt: date,
      updatedAt: date,
      _count: { mediaFiles: 4 },
    });
    expect(dto).toEqual({ id: "c1", name: "Vlog", color: null, isDefault: true, mediaCount: 4, updatedAt: date.toISOString() });
  });
});
