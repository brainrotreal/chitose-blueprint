import Constants from "expo-constants";
import { auth } from "../../services/FirebaseConfig";
import type { SakuAction } from "./SakuTypes";

/** Models the cloud brain accepts. The server holds the same list and refuses anything else. */
export const CLAUDE_MODELS = [
  { id: "claude-sonnet-5-5", label: "Sonnet 5.5" },
  { id: "claude-haiku-5-5", label: "Haiku 5.5" },
] as const;
export const DEFAULT_CLAUDE_MODEL = "claude-sonnet-5-5";

export interface CloudTurnRequest {
  text: string;
  history: { role: "user" | "saku"; text: string }[];
  localTime: string;
  model?: string;
}
export interface CloudTurnResponse {
  reply: string | null;
  actions: SakuAction[];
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
  return post<CloudTurnResponse>("/turn", req, 70_000);
}

/** Rephrase an impulse in Saku's voice (Claude Haiku on the server). */
export async function cloudVoice(req: { why: string; text: string }): Promise<string | null> {
  return (await post<{ text: string | null }>("/voice", req, 30_000)).text;
}
