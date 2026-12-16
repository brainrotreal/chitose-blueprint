/**
 * Thin wrapper over the official Anthropic SDK for Saku.
 *
 * - Chat runs on Claude Sonnet 5.5 (or Haiku 5.5 if the user picks it); nudges on Haiku 5.5.
 * - JSON replies use structured outputs (output_config.format), so no parsing tricks.
 * - effort "low": these are short conversational turns, not long reasoning jobs.
 * - Sonnet requests opt into server-side fallback ("default"), so a false-positive
 *   safety decline is retried on another model instead of failing. Haiku 5.5 has no
 *   server-side fallback, so its declines come back as refusals and the app falls back
 *   to the offline brain.
 */
import Anthropic from "@anthropic-ai/sdk";

export const CHAT_MODELS = ["claude-sonnet-5-5", "claude-haiku-5-5"] as const;
export type ChatModel = (typeof CHAT_MODELS)[number];
export const DEFAULT_CHAT_MODEL: ChatModel = "claude-sonnet-5-5";
export const VOICE_MODEL: ChatModel = "claude-haiku-5-5";

const FALLBACK_BETA = "server-side-fallback-2026-07-01";

export function pickChatModel(requested: unknown): ChatModel {
  return (CHAT_MODELS as readonly string[]).includes(requested as string) ? (requested as ChatModel) : DEFAULT_CHAT_MODEL;
}

export interface AskInput {
  model: ChatModel;
  system: string[];
  messages: Anthropic.Beta.BetaMessageParam[];
  maxTokens: number;
  /** When set, the reply is constrained to this JSON Schema. */
  schema?: Record<string, unknown>;
  maxRetries?: number;
}

export interface AskResult {
  text: string | null;
  refused: boolean;
  model: string;
  usage: { input: number; output: number };
}

export async function ask(apiKey: string, input: AskInput): Promise<AskResult> {
  const anthropic = new Anthropic({ apiKey, maxRetries: input.maxRetries ?? 2, timeout: 60_000 });
  const withFallback = input.model !== "claude-haiku-5-5";
  const res = await anthropic.beta.messages.create({
    model: input.model,
    max_tokens: input.maxTokens,
    system: input.system.map((text) => ({ type: "text" as const, text })),
    messages: input.messages,
    output_config: {
      effort: "low",
      ...(input.schema ? { format: { type: "json_schema" as const, schema: input.schema } } : {}),
    },
    ...(withFallback ? { betas: [FALLBACK_BETA], fallbacks: "default" as const } : {}),
  });

  const usage = { input: res.usage.input_tokens, output: res.usage.output_tokens };
  if (res.stop_reason === "refusal") return { text: null, refused: true, model: res.model, usage };
  const text = res.content
    .filter((b): b is Anthropic.Beta.BetaTextBlock => b.type === "text")
    .map((b) => b.text)
    .join("")
    .trim();
  return { text: text || null, refused: false, model: res.model, usage };
}

/** Turns the app's chat history into a valid Messages API list (first turn must be the user's). */
export function toMessages(
  history: { role: "user" | "saku"; text: string }[],
  latestUserText: string
): Anthropic.Beta.BetaMessageParam[] {
  const out: Anthropic.Beta.BetaMessageParam[] = history.map((h) => ({
    role: h.role === "user" ? "user" : "assistant",
    content: h.text,
  }));
  while (out.length && out[0].role !== "user") out.shift();
  out.push({ role: "user", content: latestUserText });
  return out;
}
