/** Intervalo de bytes resolvido (inclusivo) a partir de um header HTTP `Range`. */
export type ByteRange = { start: number; end: number };

/**
 * Interpreta um header `Range: bytes=...` (apenas um intervalo).
 * - `null`: header ausente/ignorável → responder 200 com o arquivo inteiro.
 * - `"unsatisfiable"`: intervalo fora do arquivo → responder 416.
 */
export function parseRangeHeader(header: string | null | undefined, size: number): ByteRange | null | "unsatisfiable" {
  if (!header) return null;
  const match = /^bytes=(\d*)-(\d*)$/.exec(header.trim());
  if (!match) return null; // múltiplos intervalos ou formato desconhecido: ignora (RFC 7233 permite)
  const [, rawStart, rawEnd] = match;
  if (rawStart === "" && rawEnd === "") return null;
  if (size <= 0) return "unsatisfiable";

  if (rawStart === "") {
    const suffix = Number(rawEnd);
    if (suffix <= 0) return "unsatisfiable";
    return { start: Math.max(0, size - suffix), end: size - 1 };
  }

  const start = Number(rawStart);
  if (start >= size) return "unsatisfiable";
  const end = rawEnd === "" ? size - 1 : Math.min(Number(rawEnd), size - 1);
  if (end < start) return "unsatisfiable";
  return { start, end };
}

/** Valor de `Content-Disposition` seguro para nomes com acentos (RFC 6266 / 5987). */
export function contentDisposition(fileName: string, type: "attachment" | "inline" = "attachment"): string {
  const ascii = fileName
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^\x20-\x7e]/g, "_")
    .replace(/["\\]/g, "_");
  return `${type}; filename="${ascii}"; filename*=UTF-8''${encodeURIComponent(fileName)}`;
}
