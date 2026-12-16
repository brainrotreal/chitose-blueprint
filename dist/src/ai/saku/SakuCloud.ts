import Constants from "expo-constants";
import { auth } from "../../services/FirebaseConfig";
import { SettingsService } from "../../services/SettingsService";
import type { LessonChange } from "./Lessons";
import type { SakuAction } from "./SakuTypes";
import type { GradedModule } from "./SakuWork";

/** Models the cloud brain accepts. The server holds the same list and refuses anything else. */
export const CLAUDE_MODELS = [
  { id: "claude-sonnet-5-5", label: "Sonnet 5.5" },
  { id: "claude-haiku-5-5", label: "Haiku 5.5" },
] as const;
export const DEFAULT_CLAUDE_MODEL = "claude-sonnet-5-5";

/** Claude model to use, or null when the user picked the offline brain. */
export async function cloudModel(uid: string): Promise<string | null> {
  const s = await new SettingsService().getSettings(uid);
  if (s.aiProvider === "local") return null;
  return CLAUDE_MODELS.some((m) => m.id === s.selectedModel) ? s.selectedModel : DEFAULT_CLAUDE_MODEL;
}

export interface CloudTurnRequest {
  text: string;
  history: { role: "user" | "saku"; text: string }[];
  localTime: string;
  /** From Date.getTimezoneOffset(), so "last Tuesday" means the user's Tuesday. */
  tzOffsetMin: number;
  model?: string;
}
export interface CloudTurnResponse {
  reply: string | null;
  actions: SakuAction[];
  /** Lookups in the user's past work. Missing on older Workers. */
  looked?: number;
  /** Lessons Saku made or edited. Missing on older Workers. */
  changed?: LessonChange[];
  model: string;
}

/** The Worker's address, from app.json > extra.sakuUrl. Saku uses the offline brain while it is empty. */
const SAKU_URL = ((Constants.expoConfig?.extra as { sakuUrl?: string } | undefined)?.sakuUrl ?? "").replace(/\/+$/, "");

async function post<T>(path: string, body: unknown, timeoutMs: number): Promise<T> {
  if (!SAKU_URL) throw new Error("Saku's cloud brain is not set up (app.json > extra.sakuUrl is empty)");
  const token = await auth.currentUser?.getIdToken();
  if (!token) throw new Error("Not signed in");
  const abort = new AbortController();
  const timer = setTimeout(() => abort.abort(), timeoutMs);
  try {
    const res = await fetch(`${SAKU_URL}${path}`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
      body: JSON.stringify(body),
      signal: abort.signal,
    });
    if (!res.ok) throw new Error(`Saku's cloud brain answered ${res.status}`);
    return (await res.json()) as T;
  } finally {
    clearTimeout(timer);
  }
}

/** One chat turn on Claude via the Cloudflare Worker (dist/worker). The API key never leaves the server. */
export function cloudTurn(req: CloudTurnRequest): Promise<CloudTurnResponse> {
  return post<CloudTurnResponse>("/turn", req, 180_000);
}

/** Marks an exercise. The result is unchecked: pass it through validateGrade. */
export async function cloudGrade(req: {
  module: GradedModule;
  prompt: string;
  text: string;
  reference?: string;
  model: string;
}): Promise<unknown> {
  return (await post<{ grade: unknown }>("/grade", req, 70_000)).grade;
}

/** The other person's next line in a rehearsed conversation. */
export async function cloudRehearse(req: {
  scenarioId: string;
  history: { role: "user" | "saku"; text: string }[];
  model: string;
}): Promise<string | null> {
  return (await post<{ text: string | null }>("/rehearse", req, 45_000)).text;
}

/** Rephrase an impulse in Saku's voice (Claude Haiku on the server). */
export async function cloudVoice(req: { why: string; text: string }): Promise<string | null> {
  return (await post<{ text: string | null }>("/voice", req, 30_000)).text;
}
