import type { LLMProvider, LLMRequest, LLMResponse } from "./LLMProvider";
import { ApiKeyService } from "../../services/ApiKeyService";

type OpenAIResponseJson = {
  output_text?: string;
  output?: Array<{
    type?: string;
    role?: string;
    content?: Array<{ type?: string; text?: string }>;
  }>;
  usage?: { input_tokens?: number; output_tokens?: number };
  error?: { message?: string; type?: string };
};

function extractOutputText(payload: OpenAIResponseJson): string {
  if (typeof payload.output_text === "string" && payload.output_text.trim()) {
    return payload.output_text;
  }

  const chunks: string[] = [];
  for (const item of payload.output ?? []) {
    if (item?.type !== "message") continue;
    for (const c of item?.content ?? []) {
      if (c?.type === "output_text" && typeof c.text === "string") {
        chunks.push(c.text);
      }
    }
  }
  return chunks.join("").trim();
}

export class OpenAIProvider implements LLMProvider {
  async generate(request: LLMRequest): Promise<LLMResponse> {
    if (request.provider !== "openai") {
      throw new Error(`OpenAIProvider received provider=${request.provider}`);
    }

    const apiKey = ApiKeyService.getOpenAIKey();
    if (!apiKey) {
      throw new Error("Missing OpenAI API key. Set it in Settings or via EXPO_PUBLIC_OPENAI_API_KEY.");
    }

    const input = request.messages.map((m) => ({
      role: m.role,
      content: m.content,
    }));

    const body: any = {
      model: request.model,
      input,
      temperature: request.temperature,
    };

    if (typeof request.maxOutputTokens === "number") {
      body.max_output_tokens = request.maxOutputTokens;
    }

    if (request.responseFormat === "json") {
      // "json_object" is broadly supported; the prompt should still instruct JSON-only output.
      body.text = { format: { type: "json_object" } };
    }

    const res = await fetch("https://api.openai.com/v1/responses", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify(body),
    });

    const payload = (await res.json()) as OpenAIResponseJson;

    if (!res.ok) {
      const msg =
        payload?.error?.message ||
        `OpenAI request failed (${res.status}). Check your key, model, and network.`;
      throw new Error(msg);
    }

    const rawText = extractOutputText(payload);
    if (!rawText) {
      throw new Error("OpenAI returned an empty response.");
    }

    return {
      rawText,
      usage: {
        inputTokens: payload.usage?.input_tokens,
        outputTokens: payload.usage?.output_tokens,
      },
      providerMeta: payload as any,
    };
  }
}

