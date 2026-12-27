import { LANGUAGES } from "@/lib/constants";
import { getEnv } from "@/lib/env";
import { createAiProvider, extractJson } from "./ai.factory";
import type { AiProvider } from "./ai.interface";

const BATCH_SIZE = 25;

function languageName(code: string): string {
  return LANGUAGES.find((l) => l.code === code)?.label ?? code;
}

async function translateWithProvider(provider: AiProvider, texts: string[], targetLanguage: string): Promise<string[]> {
  const { text } = await provider.generate({
    temperature: 0.1,
    responseFormat: "json",
    messages: [
      {
        role: "system",
        content: `Traduza cada frase do array JSON para ${languageName(targetLanguage)} (${targetLanguage}). Responda exclusivamente com JSON no formato {"translations": ["..."]} mantendo exatamente o mesmo número de itens (${texts.length}) e a mesma ordem.`,
      },
      { role: "user", content: JSON.stringify({ texts }) },
    ],
  });
  const parsed = extractJson(text) as { translations?: unknown };
  if (!Array.isArray(parsed.translations) || parsed.translations.length !== texts.length) {
    throw new Error(`Resposta de tradução (${provider.name}) em formato inesperado.`);
  }
  return parsed.translations.map((item) => String(item));
}

function translateWithMock(texts: string[], targetLanguage: string): string[] {
  const tag = targetLanguage.toUpperCase();
  return texts.map((t) => `[${tag}] ${t}`);
}

export const translationService = {
  /** Traduz uma lista de segmentos para `targetLanguage` usando `AI_PROVIDER` (`openai` | `gemini` | `mock`). */
  async translateBatch(texts: string[], targetLanguage: string): Promise<string[]> {
    if (texts.length === 0) return [];
    if (getEnv().AI_PROVIDER === "mock") return translateWithMock(texts, targetLanguage);

    const provider = createAiProvider();
    const out: string[] = [];
    for (let i = 0; i < texts.length; i += BATCH_SIZE) {
      out.push(...(await translateWithProvider(provider, texts.slice(i, i + BATCH_SIZE), targetLanguage)));
    }
    return out;
  },
};
