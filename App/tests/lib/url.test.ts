import { describe, expect, it } from "vitest";
import { detectPlatform, fileBaseName, fileExtension } from "@/lib/url";

describe("detectPlatform", () => {
  it.each([
    ["https://www.youtube.com/watch?v=abc", "YOUTUBE"],
    ["https://youtu.be/abc", "YOUTUBE"],
    ["https://m.youtube.com/watch?v=abc", "YOUTUBE"],
    ["https://x.com/user/status/1", "X"],
    ["https://twitter.com/user/status/1", "X"],
    ["https://www.tiktok.com/@user/video/1", "TIKTOK"],
    ["https://www.instagram.com/reel/abc/", "INSTAGRAM"],
  ])("reconhece %s", (url, platform) => {
    expect(detectPlatform(url)).toBe(platform);
  });

  it.each([
    "https://vimeo.com/123",
    "https://notyoutube.com/watch",
    "https://youtube.com.evil.example/watch",
    "ftp://youtube.com/video",
    "não é url",
    "",
  ])("rejeita %s", (url) => {
    expect(detectPlatform(url)).toBeNull();
  });
});

describe("nomes de arquivo", () => {
  it("extrai extensão em minúsculas e nome base", () => {
    expect(fileExtension("Reunião Final.MP4")).toBe(".mp4");
    expect(fileExtension("sem-extensao")).toBe("");
    expect(fileBaseName("Reunião Final.MP4")).toBe("Reunião Final");
    expect(fileBaseName("a.b.wav")).toBe("a.b");
    expect(fileBaseName(".oculto")).toBe(".oculto");
  });
});
