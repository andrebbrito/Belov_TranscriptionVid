/** Domínios aceitos para transcrição por link e Downloader (specs/projeto/contratos.md, Seção 3.3). */
export const SUPPORTED_URL_DOMAINS: Record<string, "YOUTUBE" | "X" | "TIKTOK" | "INSTAGRAM"> = {
  "youtube.com": "YOUTUBE",
  "youtu.be": "YOUTUBE",
  "x.com": "X",
  "twitter.com": "X",
  "tiktok.com": "TIKTOK",
  "instagram.com": "INSTAGRAM",
};

export const PLATFORM_LABEL = { YOUTUBE: "YouTube", X: "X (Twitter)", TIKTOK: "TikTok", INSTAGRAM: "Instagram" } as const;

/** Identifica a plataforma de uma URL de mídia (inclui subdomínios como www. e m.); null se não suportada. */
export function detectPlatform(rawUrl: string): (typeof SUPPORTED_URL_DOMAINS)[string] | null {
  let host: string;
  try {
    const url = new URL(rawUrl.trim());
    if (url.protocol !== "https:" && url.protocol !== "http:") return null;
    host = url.hostname.toLowerCase();
  } catch {
    return null;
  }
  for (const [domain, platform] of Object.entries(SUPPORTED_URL_DOMAINS)) {
    if (host === domain || host.endsWith(`.${domain}`)) return platform;
  }
  return null;
}

/** Extensão (minúscula, com ponto) de um nome de arquivo. */
export function fileExtension(name: string): string {
  const i = name.lastIndexOf(".");
  return i >= 0 ? name.slice(i).toLowerCase() : "";
}

/** Nome do arquivo sem extensão (usado como título padrão). */
export function fileBaseName(name: string): string {
  const i = name.lastIndexOf(".");
  return i > 0 ? name.slice(0, i) : name;
}
