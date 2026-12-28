import crypto from "node:crypto";
import path from "node:path";
import { mkdir, rm, writeFile } from "node:fs/promises";
import {
  RECORDING_MEDIA_EXTENSIONS,
  SUPPORTED_MEDIA_EXTENSIONS,
  type MediaSourceType,
} from "@/lib/constants";
import { getEnv } from "@/lib/env";
import { AppError } from "@/lib/http";
import { fileExtension } from "@/lib/url";

export type StorageSubdir = "media" | "tmp";

export const SUPPORTED_MIME_PREFIXES = ["audio/", "video/"] as const;

const MIME_BY_EXTENSION: Record<string, string> = {
  ".mp4": "video/mp4",
  ".webm": "audio/webm",
};

/** Diretório raiz absoluto de armazenamento (STORAGE_DIR). */
export function storageRoot(): string {
  return path.resolve(/*turbopackIgnore: true*/ process.cwd(), getEnv().STORAGE_DIR);
}

/**
 * Resolve um caminho relativo a STORAGE_DIR impedindo path traversal (`..`, caminhos absolutos).
 * Lança erro se o caminho resultante sair da raiz de armazenamento.
 */
export function resolveStoragePath(relativePath: string, root: string = storageRoot()): string {
  const resolved = path.resolve(/*turbopackIgnore: true*/ root, relativePath);
  const rel = path.relative(root, resolved);
  if (!rel || rel.startsWith("..") || path.isAbsolute(rel)) {
    throw new Error("Caminho de armazenamento inválido.");
  }
  return resolved;
}

/** Garante a existência das subpastas padrão (`media/`, `tmp/`). */
export async function ensureStorageDirs(root: string = storageRoot()): Promise<void> {
  await Promise.all([
    mkdir(path.join(root, "media"), { recursive: true }),
    mkdir(path.join(root, "tmp"), { recursive: true }),
  ]);
}

/** Sanitiza um nome de arquivo removendo caracteres perigosos e preservando a extensão. */
export function sanitizeFilename(rawName: string): string {
  const base = path.basename(rawName).trim();
  const ext = fileExtension(base);
  const stem = ext ? base.slice(0, -ext.length) : base;
  const normalized = stem
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-zA-Z0-9._-]+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 80);
  const safeStem = normalized || "media";
  return `${safeStem}${ext}`;
}

/**
 * Valida extensão, MIME e tamanho máximo de um arquivo de mídia.
 * - `UPLOAD`: aceita exclusivamente vídeos `.mp4`.
 * - `RECORDING`: aceita `.webm` (gravação via microfone no navegador).
 */
export function validateMediaUpload(params: {
  fileName: string;
  mimeType?: string | null;
  sizeBytes: number;
  sourceType?: MediaSourceType;
  maxUploadSizeMb?: number;
}): { extension: string; mimeType: string } {
  const ext = fileExtension(params.fileName);
  const sourceType = params.sourceType ?? "UPLOAD";
  const allowed: readonly string[] =
    sourceType === "RECORDING"
      ? [...RECORDING_MEDIA_EXTENSIONS, ...SUPPORTED_MEDIA_EXTENSIONS]
      : SUPPORTED_MEDIA_EXTENSIONS;

  if (!allowed.includes(ext)) {
    const expected = sourceType === "RECORDING" ? ".webm" : ".mp4";
    throw new AppError(
      "UNSUPPORTED_MEDIA",
      `Formato não suportado (${ext || "sem extensão"}). Envie um arquivo ${expected}.`,
    );
  }

  const rawMime = (params.mimeType ?? "").split(";")[0].trim().toLowerCase();
  if (
    rawMime &&
    rawMime !== "application/octet-stream" &&
    !SUPPORTED_MIME_PREFIXES.some((prefix) => rawMime.startsWith(prefix))
  ) {
    throw new AppError("UNSUPPORTED_MEDIA", `Tipo MIME não suportado: ${rawMime}.`);
  }

  if (params.sizeBytes <= 0) {
    throw new AppError("VALIDATION_ERROR", "O arquivo enviado está vazio.");
  }

  const maxMb = params.maxUploadSizeMb ?? getEnv().MAX_UPLOAD_SIZE_MB;
  const maxBytes = maxMb * 1024 * 1024;
  if (params.sizeBytes > maxBytes) {
    throw new AppError("PAYLOAD_TOO_LARGE", `Arquivo excede o limite máximo de ${maxMb} MB.`);
  }

  const resolvedMime =
    rawMime && rawMime !== "application/octet-stream" ? rawMime : (MIME_BY_EXTENSION[ext] ?? "application/octet-stream");

  return { extension: ext, mimeType: resolvedMime };
}

/** Gera um caminho relativo único dentro de uma subpasta de storage. */
export function buildStorageRelativePath(subdir: StorageSubdir, fileName: string): string {
  const safe = sanitizeFilename(fileName);
  const unique = `${Date.now()}-${crypto.randomBytes(6).toString("hex")}-${safe}`;
  return `${subdir}/${unique}`;
}

/** Salva um buffer de mídia em `storage/media/` e retorna o caminho relativo e absoluto. */
export async function saveMediaBuffer(params: {
  buffer: Buffer;
  fileName: string;
  subdir?: StorageSubdir;
  root?: string;
}): Promise<{ storagePath: string; absolutePath: string; sizeBytes: number }> {
  const root = params.root ?? storageRoot();
  await ensureStorageDirs(root);
  const storagePath = buildStorageRelativePath(params.subdir ?? "media", params.fileName);
  const absolutePath = resolveStoragePath(storagePath, root);
  await writeFile(absolutePath, params.buffer);
  return { storagePath, absolutePath, sizeBytes: params.buffer.byteLength };
}

/** Cria um caminho absoluto único em `storage/tmp/` para arquivos intermediários. */
export async function allocateTempFilePath(extension: string, root: string = storageRoot()): Promise<string> {
  await ensureStorageDirs(root);
  const ext = extension.startsWith(".") ? extension : `.${extension}`;
  const rel = `tmp/${Date.now()}-${crypto.randomBytes(6).toString("hex")}${ext}`;
  return resolveStoragePath(rel, root);
}

/** Remove um arquivo armazenado (ignora inexistente). */
export async function removeStoredFile(relativePath: string, root: string = storageRoot()): Promise<void> {
  await rm(resolveStoragePath(relativePath, root), { force: true });
}
