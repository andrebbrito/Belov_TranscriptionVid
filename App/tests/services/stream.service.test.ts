import { mkdtemp, rm, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { createFileResponse } from "@/services/media/stream.service";

const tempDirs: string[] = [];

afterEach(async () => {
  while (tempDirs.length > 0) {
    const dir = tempDirs.pop()!;
    await rm(dir, { recursive: true, force: true });
  }
});

describe("createFileResponse", () => {
  it("retorna 206 Partial Content e tolera cancelamento antecipado do stream sem erro", async () => {
    const dir = await mkdtemp(path.join(os.tmpdir(), "belov-stream-"));
    tempDirs.push(dir);
    const file = path.join(dir, "sample.mp4");
    await writeFile(file, Buffer.alloc(128 * 1024, 0x41));

    const res = await createFileResponse({
      absolutePath: file,
      mimeType: "video/mp4",
      rangeHeader: "bytes=0-65535",
    });

    expect(res.status).toBe(206);
    expect(res.headers.get("Content-Range")).toBe("bytes 0-65535/131072");

    const reader = res.body!.getReader();
    const first = await reader.read();
    expect(first.done).toBe(false);
    await expect(reader.cancel("client aborted")).resolves.toBeUndefined();
  });

  it("retorna 416 quando Range é inválido", async () => {
    const dir = await mkdtemp(path.join(os.tmpdir(), "belov-stream-"));
    tempDirs.push(dir);
    const file = path.join(dir, "small.mp3");
    await writeFile(file, Buffer.from("hello"));

    const res = await createFileResponse({
      absolutePath: file,
      mimeType: "audio/mpeg",
      rangeHeader: "bytes=999-1000",
    });

    expect(res.status).toBe(416);
  });
});
