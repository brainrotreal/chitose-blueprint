/**
 * Saku's cloud brain (Cloudflare Worker, free plan).
 *
 *   POST /turn    one chat turn on Claude: recalls memories, answers, proposes actions
 *   POST /voice   rephrases an in-app nudge in Saku's voice (Claude Haiku)
 *   cron          every 30 min, see sweep.ts
 *
 * Rules:
 *  - the uid always comes from the verified Firebase ID token, never from the request body
 *  - the model only proposes actions; they are validated (validateActions) and the app applies them
 *  - the Anthropic key and the service account are Worker secrets and never reach the device
 */
import { ask, pickChatModel, toMessages } from "./claude";
import type { Env } from "./env";
import { Firestore } from "./firestore";
import { verifyUser } from "./google";
import { consumeQuota, loadMemories, loadPendingIntents, voice } from "./saku";
import { sweep } from "./sweep";
import {
  ACTION_RULES,
  buildTurnContext,
  PERSONA,
  recallMemories,
  SAKU_REPLY_SCHEMA,
  validateActions,
} from "../../src/ai/saku/SakuPolicy";

const MAX_BODY_CHARS = 100_000;

// Any origin is fine: access is decided by the bearer token, not by cookies.
const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "Authorization, Content-Type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Max-Age": "86400",
};

class HttpError extends Error {
  constructor(readonly status: number, message: string) {
    super(message);
  }
}

type Body = Record<string, unknown>;

function str(v: unknown, field: string, max: number): string {
  if (typeof v !== "string" || !v.trim()) throw new HttpError(400, `${field} is required.`);
  return v.trim().slice(0, max);
}

async function readBody(req: Request): Promise<Body> {
  const raw = await req.text();
  if (raw.length > MAX_BODY_CHARS) throw new HttpError(413, "Request too large.");
  try {
    const body = JSON.parse(raw) as unknown;
    if (body && typeof body === "object" && !Array.isArray(body)) return body as Body;
  } catch {}
  throw new HttpError(400, "Expected a JSON object.");
}

async function requireQuota(db: Firestore, uid: string): Promise<void> {
  if (!(await consumeQuota(db, uid))) throw new HttpError(429, "Saku has talked a lot today. Try again tomorrow.");
}

async function turn(env: Env, db: Firestore, uid: string, body: Body) {
  const text = str(body.text, "text", 4000);
  const localTime = typeof body.localTime === "string" ? body.localTime.slice(0, 80) : new Date().toISOString();
  const history = (Array.isArray(body.history) ? body.history : [])
    .slice(-12)
    .filter(
      (h): h is { role: "user" | "saku"; text: string } =>
        !!h && (h.role === "user" || h.role === "saku") && typeof h.text === "string" && h.text.trim().length > 0
    )
    .map((h) => ({ role: h.role, text: h.text.slice(0, 2000) }));

  await requireQuota(db, uid);
  const [memories, intents, [progress]] = await Promise.all([
    loadMemories(db, uid),
    loadPendingIntents(db, uid),
    db.getAll([`users/${uid}`]),
  ]);

  const res = await ask(env.ANTHROPIC_API_KEY, {
    model: pickChatModel(body.model),
    maxTokens: 4000,
    system: [
      `${PERSONA}\n\n${ACTION_RULES}`,
      buildTurnContext({ localTime, progress, recalled: recallMemories(memories, text, 10), intents }),
    ],
    messages: toMessages(history, text),
    schema: SAKU_REPLY_SCHEMA as unknown as Record<string, unknown>,
  });
  console.log("turn", { uid, model: res.model, refused: res.refused, usage: res.usage });
  if (!res.text) return { reply: null, actions: [], model: res.model };

  const parsed = JSON.parse(res.text) as { reply?: unknown; actions?: unknown };
  const reply = typeof parsed.reply === "string" && parsed.reply.trim() ? parsed.reply.trim() : null;
  return { reply, actions: validateActions(parsed.actions), model: res.model };
}

async function voiceNudge(env: Env, db: Firestore, uid: string, body: Body) {
  const why = str(body.why, "why", 300);
  const draft = str(body.text, "text", 400);
  await requireQuota(db, uid);
  return { text: await voice(env, why, draft, await loadMemories(db, uid)) };
}

const ROUTES: Record<string, typeof turn | typeof voiceNudge> = { "/turn": turn, "/voice": voiceNudge };

export default {
  async fetch(req, env) {
    if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: CORS });
    const path = new URL(req.url).pathname;
    try {
      const route = Object.hasOwn(ROUTES, path) ? ROUTES[path] : null;
      if (!route) throw new HttpError(404, "Not found.");
      if (req.method !== "POST") throw new HttpError(405, "Use POST.");
      const uid = await verifyUser(req, env);
      if (!uid) throw new HttpError(401, "Sign in first.");
      return Response.json(await route(env, new Firestore(env), uid, await readBody(req)), { headers: CORS });
    } catch (e) {
      if (e instanceof HttpError) return Response.json({ error: e.message }, { status: e.status, headers: CORS });
      console.error("request failed", { path, error: String(e) });
      return Response.json({ error: "Saku's cloud brain is unavailable right now." }, { status: 503, headers: CORS });
    }
  },

  async scheduled(_event, env) {
    await sweep(env);
  },
} satisfies ExportedHandler<Env>;
