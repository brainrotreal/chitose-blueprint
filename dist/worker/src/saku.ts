/** What Saku knows about a user, and the calls both the app and the sweep use. */
import { ask, VOICE_MODEL } from "./claude";
import type { Env } from "./env";
import type { Firestore } from "./firestore";
import { buildImpulsePrompt, cleanVoiced, IMPULSE_VOICE_SYSTEM, recallMemories } from "../../src/ai/saku/SakuPolicy";
import type { ModuleId, SakuIntent, SakuMemory } from "../../src/ai/saku/SakuTypes";

export const DAILY_CALL_LIMIT = 200; // per user, turns + voicings

/**
 * Counts one Claude call and says whether it is still within today's cap (UTC day).
 * The counter sits outside users/{uid}, so the app has no reason to ever write to it.
 */
export async function consumeQuota(db: Firestore, uid: string): Promise<boolean> {
  const day = new Date().toISOString().slice(0, 10);
  const [calls] = await db.commit([
    { path: `sakuUsage/${uid}_${day}`, mode: "merge", data: { uid, day }, increment: { calls: 1 } },
  ]);
  if (!Number.isFinite(calls)) throw new Error("quota counter returned no value");
  return calls <= DAILY_CALL_LIMIT;
}

export async function loadMemories(db: Firestore, uid: string): Promise<SakuMemory[]> {
  const docs = await db.query(`users/${uid}`, {
    from: [{ collectionId: "sakuMemories" }],
    orderBy: [{ field: { fieldPath: "lastSeenAt" }, direction: "DESCENDING" }],
    limit: 200,
  });
  return docs.map((d) => ({ ...(d.data as unknown as SakuMemory), id: d.id }));
}

export async function loadPendingIntents(db: Firestore, uid: string): Promise<SakuIntent[]> {
  const docs = await db.query(`users/${uid}`, {
    from: [{ collectionId: "sakuIntents" }],
    where: { fieldFilter: { field: { fieldPath: "status" }, op: "EQUAL", value: { stringValue: "pending" } } },
    limit: 50,
  });
  return docs.map((d) => ({ ...(d.data as unknown as SakuIntent), id: d.id })).sort((a, b) => a.dueAt - b.dueAt);
}

/** Same reading of behaviorLogs as the app's SakuRuntime. */
export async function loadRecentActivity(db: Firestore, uid: string) {
  const docs = await db.query(`users/${uid}`, {
    from: [{ collectionId: "behaviorLogs" }],
    orderBy: [{ field: { fieldPath: "timestamp" }, direction: "DESCENDING" }],
    limit: 15,
  });
  const out: { moduleId: ModuleId; passed: boolean; at: number }[] = [];
  for (const { data: x } of docs) {
    const at = typeof x.timestamp === "number" ? x.timestamp : 0;
    if (x.eventType === "reading_quiz") out.push({ moduleId: "reading", passed: x.interpretedPattern === "reading_rep_passed", at });
    if (x.eventType === "writing_submission") {
      const grade = Number(String(x.outcome ?? "").replace(/[^0-9]/g, "")) || 0;
      out.push({ moduleId: "writing", passed: grade >= 60, at });
    }
  }
  return out;
}

/** Rephrases a nudge in Saku's voice. */
export async function voice(env: Env, why: string, draft: string, memories: SakuMemory[], maxRetries?: number): Promise<string> {
  const res = await ask(env.ANTHROPIC_API_KEY, {
    model: VOICE_MODEL,
    maxTokens: 1000,
    maxRetries,
    system: [IMPULSE_VOICE_SYSTEM],
    messages: [{ role: "user", content: buildImpulsePrompt(why, draft, recallMemories(memories, `${why} ${draft}`, 5)) }],
  });
  return cleanVoiced(res.text, draft);
}
