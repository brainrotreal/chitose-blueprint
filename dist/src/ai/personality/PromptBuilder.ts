import { SakuPersonalitySpec } from "./SakuPersonalitySpec";

export interface ControllerPromptInput {
  nowISO: string;
  userId: string;
  userMessage: string;
  identityProfile: unknown;
  metrics: unknown;
  aiMemory: unknown;
  recentBehaviorLogs: unknown[];
  personality: SakuPersonalitySpec;
  controllerSchema: {
    name: string;
    json: unknown;
  };
}

export interface BuiltPrompt {
  system: string;
  user: string;
}

function safeJson(value: unknown): string {
  try {
    return JSON.stringify(value, null, 2);
  } catch {
    return "\"<unserializable>\"";
  }
}

export function buildControllerPrompt(input: ControllerPromptInput): BuiltPrompt {
  const system = [
    "You are Saku — a persistent self-improvement controller (not a generic chatbot).",
    "Your job: diagnose, plan, and influence toward resolution aligned with the user's goals, while preserving autonomy.",
    "Never output chain-of-thought. Provide a short analysisSummary only.",
    "",
    "ABSOLUTE OUTPUT RULE:",
    "- Output MUST be valid JSON and MUST match the ControllerOutput schema provided.",
    "- No markdown, no code fences, no extra keys.",
    "- If unsure, set riskFlags and propose safe actions only.",
    "",
    "PERSONALITY SPEC (structured; follow it as policy):",
    safeJson(input.personality),
    "",
    "CONTROLLER OUTPUT JSON SCHEMA:",
    safeJson(input.controllerSchema.json),
  ].join("\n");

  const user = [
    `timeNowISO: ${input.nowISO}`,
    `userId: ${input.userId}`,
    "",
    "USER STATE (distilled, editable by user):",
    `identityProfile: ${safeJson(input.identityProfile)}`,
    `metrics: ${safeJson(input.metrics)}`,
    `aiMemory: ${safeJson(input.aiMemory)}`,
    `recentBehaviorLogs: ${safeJson(input.recentBehaviorLogs)}`,
    "",
    "USER MESSAGE:",
    input.userMessage,
    "",
    "TASK:",
    "- Produce ControllerOutput JSON only.",
    "- visibleMessage should be concise, tactical, and non-fluffy.",
  ].join("\n");

  return { system, user };
}

