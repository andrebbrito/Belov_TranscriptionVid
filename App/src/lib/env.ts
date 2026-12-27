import { z } from "zod";

const optionalString = z
  .string()
  .optional()
  .transform((v) => (v && v.trim().length > 0 ? v.trim() : undefined));

const envSchema = z.object({
  DATABASE_URL: z.string().min(1),
  APP_URL: z.string().url().default("http://localhost:3000"),
  STORAGE_DIR: z.string().min(1).default("./storage"),
  MAX_UPLOAD_SIZE_MB: z.coerce.number().int().positive().default(2048),
  TRANSCRIPTION_PROVIDER: z.enum(["deepgram", "assemblyai", "local", "mock"]).default("mock"),
  TRANSCRIPTION_CONCURRENCY: z.coerce.number().int().min(1).max(16).default(2),
  DEEPGRAM_API_KEY: optionalString,
  DEEPGRAM_MODEL: optionalString,
  ASSEMBLYAI_API_KEY: optionalString,
  LOCAL_WHISPER_COMMAND: optionalString,
  LOCAL_WHISPER_MODEL: z.string().default("base"),
  AI_PROVIDER: z.enum(["openai", "gemini", "mock"]).default("mock"),
  OPENAI_API_KEY: optionalString,
  OPENAI_MODEL: optionalString,
  GEMINI_API_KEY: optionalString,
  GEMINI_MODEL: optionalString,
  FFMPEG_PATH: optionalString,
  YTDLP_PATH: optionalString,
  DOWNLOAD_RETENTION_DAYS: z.coerce.number().int().min(1).default(7),
});

export type Env = z.infer<typeof envSchema>;

let cached: Env | null = null;

/** Limpa cache de variáveis de ambiente (útil em testes). */
export function resetEnvCache(): void {
  cached = null;
}

/**
 * Lê e valida as variáveis de ambiente do servidor.
 * Chaves de API (`*_API_KEY`) são lidas apenas pelos providers no servidor e nunca expostas ao cliente.
 */
export function getEnv(): Env {
  if (cached) return cached;
  const parsed = envSchema.safeParse(process.env);
  if (!parsed.success) {
    const campos = parsed.error.issues.map((i) => i.path.join(".")).join(", ");
    throw new Error(`Variáveis de ambiente inválidas: ${campos}. Consulte .env.example.`);
  }
  cached = parsed.data;
  return cached;
}
