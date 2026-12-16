/**
 * Saku's cloud brain (Cloudflare Worker, free plan).
 *
 *   POST /turn      one chat turn on Claude: recalls memories, opens past exercises, writes lessons, answers, proposes actions
 *   POST /grade     marks a finished exercise
 *   POST /rehearse  plays the other person in a rehearsed conversation
 *   POST /voice     rephrases an in-app nudge in Saku's voice (Claude Haiku)
 *   cron            every 30 min, see sweep.ts
 *
 * Rules:
 *  - the uid always comes from the verified Firebase ID token, never from the request body
 *  - the model only proposes actions; they are validated (validateActions) and the app applies them.
 *    Lessons are the exception: they are checked and saved here (lessons.ts), so Saku can correct a rejected one
 *  - the Anthropic key and the service account are Worker secrets and never reach the device
 */
import { runWorkTool } from "./archive";
import { ask, pickChatModel, toMessages } from "./claude";
import type { Env } from "./env";
import { Firestore } from "./firestore";
import { verifyUser } from "./google";
import { loadLesson, runLessonTool } from "./lessons";
import { consumeQuota, loadMemories, loadPendingIntents, voice } from "./saku";
import { sweep } from "./sweep";
import {
  ACTION_RULES,
  buildTurnContext,
  PAST_WORK_RULES,
  PERSONA,
  recallMemories,
  SAKU_REPLY_SCHEMA,
  validateActions,
} from "../../src/ai/saku/SakuPolicy";
import { LESSON_RULES, LESSON_TOOLS, LessonChange, LIST_LESSONS, SAVE_LESSON } from "../../src/ai/saku/Lessons";
import { REHEARSAL_MAX_LINES, rehearsalSystem, RehearsalScenario } from "../../src/ai/saku/RehearsalScenarios";
import { graderPrompt, graderSystem, gradeSchema, isGradedModule, validateGrade, WORK_TOOLS } from "../../src/ai/saku/SakuWork";

const MAX_BODY_CHARS = 100_000;
/** Firestore requests the tools may make in one answer. With everything else a turn does, this stays below the free plan's 50. */
const TOOL_REQUESTS = 28;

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

type Line = { role: "user" | "saku"; text: string };

function readHistory(raw: unknown, max: number): Line[] {
  return (Array.isArray(raw) ? raw : [])
    .slice(-max)
    .filter(
      (h): h is Line =>
        !!h && (h.role === "user" || h.role === "saku") && typeof h.text === "string" && h.text.trim().length > 0
    )
    .map((h) => ({ role: h.role, text: h.text.slice(0, 2000) }));
}

async function turn(env: Env, db: Firestore, uid: string, body: Body) {
  const text = str(body.text, "text", 4000);
  const localTime = typeof body.localTime === "string" ? body.localTime.slice(0, 80) : new Date().toISOString();
  const tz = typeof body.tzOffsetMin === "number" && Math.abs(body.tzOffsetMin) <= 14 * 60 ? body.tzOffsetMin : 0;
  const history = readHistory(body.history, 12);

  await requireQuota(db, uid);
  const [memories, intents, [progress]] = await Promise.all([
    loadMemories(db, uid),
    loadPendingIntents(db, uid),
    db.getAll([`users/${uid}`]),
  ]);

  const changed: LessonChange[] = [];
  let looked = 0;
  let requests = 0;
  const runTool = async (name: string, input: unknown) => {
    requests += name === SAVE_LESSON ? 4 : name === LIST_LESSONS ? 2 : 1;
    if (requests > TOOL_REQUESTS) return { content: "That was the last one for this answer. Tell the user what is left, and do it next time.", isError: true };
    if (LESSON_TOOLS.some((t) => t.name === name)) return runLessonTool(db, uid, name, input, changed);
    looked++;
    return runWorkTool(db, uid, name, input, tz);
  };

  const res = await ask(env.ANTHROPIC_API_KEY, {
    model: pickChatModel(body.model),
    // Room for a reading passage with its quiz.
    maxTokens: 8000,
    system: [
      `${PERSONA}\n\n${ACTION_RULES}\n\n${PAST_WORK_RULES}\n\n${LESSON_RULES}`,
      buildTurnContext({ localTime, progress, recalled: recallMemories(memories, text, 10), intents }),
    ],
    messages: toMessages(history, text),
    schema: SAKU_REPLY_SCHEMA as unknown as Record<string, unknown>,
    tools: [...WORK_TOOLS, ...LESSON_TOOLS],
    runTool,
    mayContinue: () => consumeQuota(db, uid),
  });
  console.log("turn", { uid, model: res.model, refused: res.refused, tools: res.toolCalls, usage: res.usage });
  if (!res.text) return { reply: null, actions: [], looked: 0, changed, model: res.model };

  const parsed = JSON.parse(res.text) as { reply?: unknown; actions?: unknown };
  const reply = typeof parsed.reply === "string" && parsed.reply.trim() ? parsed.reply.trim() : null;
  return { reply, actions: validateActions(parsed.actions), looked, changed, model: res.model };
}

async function voiceNudge(env: Env, db: Firestore, uid: string, body: Body) {
  const why = str(body.why, "why", 300);
  const draft = str(body.text, "text", 400);
  await requireQuota(db, uid);
  return { text: await voice(env, why, draft, await loadMemories(db, uid)) };
}

async function grade(env: Env, db: Firestore, uid: string, body: Body) {
  if (!isGradedModule(body.module)) throw new HttpError(400, "Unknown module.");
  const module = body.module;
  const prompt = str(body.prompt, "prompt", 3000);
  const work = str(body.text, "text", 20_000);
  const reference = typeof body.reference === "string" ? body.reference.slice(0, 3000) : "";
  await requireQuota(db, uid);
  const res = await ask(env.ANTHROPIC_API_KEY, {
    model: pickChatModel(body.model),
    maxTokens: 6000,
    system: [graderSystem(module)],
    messages: [{ role: "user", content: graderPrompt(prompt, work, reference) }],
    schema: gradeSchema(module),
  });
  console.log("grade", { uid, module, model: res.model, refused: res.refused, usage: res.usage });
  return { grade: res.text ? validateGrade(module, JSON.parse(res.text), work) : null };
}

async function rehearse(env: Env, db: Firestore, uid: string, body: Body) {
  const found = await loadLesson(db, uid, "mentor", body.scenarioId);
  if (!found) throw new HttpError(400, "Unknown scenario.");
  const scenario = found.lesson as unknown as RehearsalScenario;
  const history = readHistory(body.history, REHEARSAL_MAX_LINES * 2 + 1);
  const latest = history.pop();
  if (latest?.role !== "user") throw new HttpError(400, "The last line must be the user's.");
  await requireQuota(db, uid);
  const res = await ask(env.ANTHROPIC_API_KEY, {
    model: pickChatModel(body.model),
    maxTokens: 2000,
    system: [rehearsalSystem(scenario, history.filter((h) => h.role === "user").length + 1)],
    messages: toMessages(history, latest.text),
  });
  console.log("rehearse", { uid, scenario: scenario.id, model: res.model, refused: res.refused, usage: res.usage });
  return { text: res.text };
}

type Handler = (env: Env, db: Firestore, uid: string, body: Body) => Promise<unknown>;
const ROUTES: Record<string, Handler> = { "/turn": turn, "/voice": voiceNudge, "/grade": grade, "/rehearse": rehearse };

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
