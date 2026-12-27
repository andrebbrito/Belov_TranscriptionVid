import { getEnv } from "@/lib/env";
import type { AiProvider, AiProviderName } from "./ai.interface";
import { GeminiProvider, MockAiProvider, OpenAiProvider } from "./providers";

/** Resolve o provider de IA configurado em `AI_PROVIDER` (padrão `mock`). */
export function createAiProvider(name: AiProviderName = getEnv().AI_PROVIDER): AiProvider {
  switch (name) {
    case "openai":
      return new OpenAiProvider();
    case "gemini":
      return new GeminiProvider();
    default:
      return new MockAiProvider();
  }
}

/** Extrai o primeiro objeto JSON de uma resposta de modelo (tolera cercas ```json e texto extra). */
export function extractJson(text: string): unknown {
  const fenced = /```(?:json)?\s*([\s\S]*?)```/i.exec(text);
  const candidate = (fenced ? fenced[1] : text).trim();
  try {
    return JSON.parse(candidate);
  } catch {
    const start = candidate.indexOf("{");
    const end = candidate.lastIndexOf("}");
    if (start >= 0 && end > start) return JSON.parse(candidate.slice(start, end + 1));
    throw new Error("Resposta da IA não contém JSON válido.");
  }
}
