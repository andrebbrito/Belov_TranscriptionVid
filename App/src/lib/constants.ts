export const MEDIA_STATUSES = ["QUEUED", "PROCESSING", "COMPLETED", "ERROR"] as const;
export type MediaStatus = (typeof MEDIA_STATUSES)[number];

export const MEDIA_STATUS_LABEL: Record<MediaStatus, string> = {
  QUEUED: "Na fila",
  PROCESSING: "Processando",
  COMPLETED: "Concluído",
  ERROR: "Erro",
};

export const MEDIA_SOURCE_TYPES = ["UPLOAD", "RECORDING"] as const;
export type MediaSourceType = (typeof MEDIA_SOURCE_TYPES)[number];

/** Extensões aceitas no upload de arquivos de vídeo. */
export const SUPPORTED_MEDIA_EXTENSIONS = [".mp4"] as const;

/** Extensões aceitas exclusivamente para gravação ao vivo pelo microfone do navegador. */
export const RECORDING_MEDIA_EXTENSIONS = [".webm"] as const;

/** Idiomas oferecidos nas Configurações de Transcrição (ISO 639-1). */
export const LANGUAGES: { code: string; label: string }[] = [
  { code: "pt", label: "Português" },
  { code: "en", label: "Inglês" },
  { code: "es", label: "Espanhol" },
  { code: "fr", label: "Francês" },
  { code: "de", label: "Alemão" },
  { code: "it", label: "Italiano" },
  { code: "ja", label: "Japonês" },
  { code: "zh", label: "Chinês" },
  { code: "ko", label: "Coreano" },
  { code: "ru", label: "Russo" },
  { code: "ar", label: "Árabe" },
  { code: "hi", label: "Hindi" },
];

export const COLLECTION_COLORS = [
  "#2563eb",
  "#7c3aed",
  "#059669",
  "#d97706",
  "#dc2626",
  "#db2777",
  "#0891b2",
  "#64748b",
];
