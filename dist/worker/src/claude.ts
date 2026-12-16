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
  /** Lookups Claude may make before it answers. */
  tools?: Anthropic.Beta.BetaTool[];
  runTool?: (name: string, input: unknown) => Promise<{ content: string; isError?: boolean }>;
  /** Asked before each follow-up request. False makes Claude answer with what it has. */
  mayContinue?: () => Promise<boolean>;
}

/** Rounds of lookups per answer. The request after the last one can't call tools, so it has to answer. */
const MAX_TOOL_ROUNDS = 4;
/** Lookups run per round, to stay inside the free plan's 50 outgoing requests. */
const MAX_TOOLS_PER_ROUND = 5;

export interface AskResult {
  text: string | null;
  refused: boolean;
  model: string;
  /** Names of the tools Claude used, in order. */
  toolCalls: string[];
  usage: { input: number; output: number };
}

export async function ask(apiKey: string, input: AskInput): Promise<AskResult> {
  const anthropic = new Anthropic({ apiKey, maxRetries: input.maxRetries ?? 2, timeout: 90_000 });
  const withFallback = input.model !== "claude-haiku-5-5";
  const { runTool } = input;
  const messages = [...input.messages];
  const toolCalls: string[] = [];
  const usage = { input: 0, output: 0 };
  let mayUseTools = !!input.tools && !!runTool;

  for (let round = 1; ; round++) {
    const res = await anthropic.beta.messages.create({
      model: input.model,
      max_tokens: input.maxTokens,
      system: input.system.map((text) => ({ type: "text" as const, text })),
      messages,
      // The tools stay listed on the last request too: the conversation already contains calls to them.
      ...(input.tools ? { tools: input.tools, tool_choice: { type: mayUseTools ? ("auto" as const) : ("none" as const) } } : {}),
      output_config: {
        effort: "low",
        ...(input.schema ? { format: { type: "json_schema" as const, schema: input.schema } } : {}),
      },
      ...(withFallback ? { betas: [FALLBACK_BETA], fallbacks: "default" as const } : {}),
    });
    usage.input += res.usage.input_tokens;
    usage.output += res.usage.output_tokens;
    if (res.stop_reason === "refusal") return { text: null, refused: true, model: res.model, toolCalls, usage };

    if (res.stop_reason === "tool_use" && mayUseTools && runTool) {
      const uses = res.content.filter((b): b is Anthropic.Beta.BetaToolUseBlock => b.type === "tool_use");
      // The whole turn goes back unchanged: thinking blocks must stay with the calls they led to.
      messages.push({ role: "assistant", content: res.content as Anthropic.Beta.BetaContentBlockParam[] });
      const results = await Promise.all(
        uses.map(async (u, i) => {
          const r =
            i < MAX_TOOLS_PER_ROUND
              ? await runTool(u.name, u.input).catch((e) => {
                  console.warn("tool failed", { tool: u.name, error: String(e) });
                  return { content: "The lookup failed. Answer without it and say you couldn't open it.", isError: true };
                })
              : { content: "Too many lookups at once. Ask for this one again if you still need it.", isError: true };
          toolCalls.push(u.name);
          return { type: "tool_result" as const, tool_use_id: u.id, content: r.content, is_error: r.isError ?? false };
        })
      );
      messages.push({ role: "user", content: results });
      mayUseTools = round < MAX_TOOL_ROUNDS && (!input.mayContinue || (await input.mayContinue()));
      continue;
    }

    const text = res.content
      .filter((b): b is Anthropic.Beta.BetaTextBlock => b.type === "text")
      .map((b) => b.text)
      .join("")
      .trim();
    return { text: text || null, refused: false, model: res.model, toolCalls, usage };
  }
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
