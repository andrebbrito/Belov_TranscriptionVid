export type AiProviderName = "openai" | "gemini" | "mock";

export interface AiMessage {
  role: "system" | "user" | "assistant";
  content: string;
}

export interface AiGenerateParams {
  messages: AiMessage[];
  responseFormat?: "text" | "json";
  temperature?: number;
}

export interface AiProvider {
  readonly name: AiProviderName;
  generate(params: AiGenerateParams): Promise<{ text: string; model: string }>;
}
