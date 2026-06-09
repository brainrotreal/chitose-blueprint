export interface LLMMessage {
  role: "system" | "user" | "assistant";
  content: string;
}

export interface LLMRequest {
  provider: "openai" | "anthropic" | "gemini" | "local";
  model: string;
  messages: LLMMessage[];
  temperature?: number;
  maxOutputTokens?: number;
  responseFormat?: "json";
}

export interface LLMResponse {
  rawText: string;
  usage?: {
    inputTokens?: number;
    outputTokens?: number;
  };
  providerMeta?: Record<string, unknown>;
}

export interface LLMProvider {
  generate(request: LLMRequest): Promise<LLMResponse>;
}

export class UnsupportedModelError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "UnsupportedModelError";
  }
}

