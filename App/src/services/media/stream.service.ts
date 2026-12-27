import { createReadStream } from "node:fs";
import { stat } from "node:fs/promises";
import { Readable } from "node:stream";
import { AppError } from "@/lib/http";
import { contentDisposition, parseRangeHeader } from "@/lib/range";

/**
 * Cria uma Response de streaming de arquivo local com suporte a HTTP `Range`
 * (`206 Partial Content`), permitindo navegação instantânea no player.
 */
export async function createFileResponse(params: {
  absolutePath: string;
  mimeType: string;
  rangeHeader?: string | null;
  downloadName?: string;
}): Promise<Response> {
  let size: number;
  try {
    const info = await stat(params.absolutePath);
    if (!info.isFile()) throw new Error("não é arquivo");
    size = info.size;
  } catch {
    throw new AppError("NOT_FOUND", "Arquivo de mídia não encontrado no armazenamento.");
  }

  const headers = new Headers({
    "Content-Type": params.mimeType,
    "Accept-Ranges": "bytes",
    "Cache-Control": "private, no-store",
  });
  if (params.downloadName) headers.set("Content-Disposition", contentDisposition(params.downloadName));

  const range = params.downloadName ? null : parseRangeHeader(params.rangeHeader, size);
  if (range === "unsatisfiable") {
    headers.set("Content-Range", `bytes */${size}`);
    return new Response(null, { status: 416, headers });
  }

  const start = range?.start ?? 0;
  const end = range?.end ?? size - 1;
  headers.set("Content-Length", String(size === 0 ? 0 : end - start + 1));
  if (range) headers.set("Content-Range", `bytes ${start}-${end}/${size}`);

  if (size === 0) return new Response(null, { status: 200, headers });
  const nodeStream = createReadStream(params.absolutePath, { start, end });
  const body = Readable.toWeb(nodeStream) as ReadableStream<Uint8Array>;
  return new Response(body, { status: range ? 206 : 200, headers });
}
