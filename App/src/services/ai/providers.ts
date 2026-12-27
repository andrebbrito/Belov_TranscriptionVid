import { getEnv } from "@/lib/env";
import { AppError } from "@/lib/http";
import type { AiGenerateParams, AiProvider } from "./ai.interface";

const REQUEST_TIMEOUT_MS = 120_000;

function requireKey(value: string | undefined, name: string): string {
  if (!value || value === "<sua-chave>") {
    throw new AppError("PROVIDER_ERROR", `${name} não configurada. Defina a chave no .env ou use AI_PROVIDER=mock.`);
  }
  return value;
}

async function postJson(url: string, init: RequestInit, label: string): Promise<unknown> {
  let res: Response;
  try {
    res = await fetch(url, { ...init, signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS) });
  } catch (err) {
    throw new AppError("PROVIDER_ERROR", `Falha de comunicação com ${label}: ${(err as Error).message}`);
  }
  if (!res.ok) {
    throw new AppError("PROVIDER_ERROR", `${label} retornou HTTP ${res.status}.`);
  }
  return res.json();
}

export class OpenAiProvider implements AiProvider {
  readonly name = "openai" as const;

  async generate(params: AiGenerateParams) {
    const env = getEnv();
    const apiKey = requireKey(env.OPENAI_API_KEY, "OPENAI_API_KEY");
    const model = env.OPENAI_MODEL ?? "gpt-4o-mini";
    const data = (await postJson(
      "https://api.openai.com/v1/chat/completions",
      {
        method: "POST",
        headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
        body: JSON.stringify({
          model,
          temperature: params.temperature ?? 0.2,
          messages: params.messages,
          ...(params.responseFormat === "json" && { response_format: { type: "json_object" } }),
        }),
      },
      "OpenAI",
    )) as { choices?: { message?: { content?: string } }[] };
    const text = data.choices?.[0]?.message?.content ?? "";
    if (!text.trim()) throw new AppError("PROVIDER_ERROR", "OpenAI retornou resposta vazia.");
    return { text, model };
  }
}

export class GeminiProvider implements AiProvider {
  readonly name = "gemini" as const;

  async generate(params: AiGenerateParams) {
    const env = getEnv();
    const apiKey = requireKey(env.GEMINI_API_KEY, "GEMINI_API_KEY");
    const model = env.GEMINI_MODEL ?? "gemini-2.0-flash";
    const system = params.messages.filter((m) => m.role === "system").map((m) => m.content).join("\n\n");
    const contents = params.messages
      .filter((m) => m.role !== "system")
      .map((m) => ({ role: m.role === "assistant" ? "model" : "user", parts: [{ text: m.content }] }));

    const data = (await postJson(
      `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-goog-api-key": apiKey },
        body: JSON.stringify({
          ...(system && { systemInstruction: { parts: [{ text: system }] } }),
          contents,
          generationConfig: {
            temperature: params.temperature ?? 0.2,
            ...(params.responseFormat === "json" && { responseMimeType: "application/json" }),
          },
        }),
      },
      "Gemini",
    )) as { candidates?: { content?: { parts?: { text?: string }[] } }[] };
    const text = (data.candidates?.[0]?.content?.parts ?? []).map((p) => p.text ?? "").join("");
    if (!text.trim()) throw new AppError("PROVIDER_ERROR", "Gemini retornou resposta vazia.");
    return { text, model };
  }
}

/**
 * Provider determinístico, sem rede. Os serviços de resumo/chat detectam `name === "mock"` e usam
 * heurísticas extrativas sobre a própria transcrição; este método atende chamadas genéricas.
 */
export class MockAiProvider implements AiProvider {
  readonly name = "mock" as const;

  async generate(params: AiGenerateParams) {
    const last = [...params.messages].reverse().find((m) => m.role === "user")?.content ?? "";
    const text = params.responseFormat === "json" ? JSON.stringify({ text: last.slice(0, 200) }) : last.slice(0, 200);
    return { text, model: "mock" };
  }
}
