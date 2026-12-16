/**
 * Every 30 minutes: runs the app's ImpulseEngine for users with push on, posts the message in the
 * chat and sends an Expo push, while the app is closed.
 *
 * The Workers free plan allows 50 outgoing requests per run. A visited user costs 4 to read and up to
 * 5 more when Saku reaches out, so a run stops before the budget is spent. Order is random, so with
 * many users everyone still gets their turn over a few runs.
 */
import type { Env } from "./env";
import { Firestore, type Data } from "./firestore";
import { consumeQuota, loadMemories, loadPendingIntents, loadRecentActivity, voice } from "./saku";
import { chooseImpulse } from "../../src/ai/saku/ImpulseEngine";
import { localHour, sameLocalDay } from "../../src/ai/saku/SakuText";
import { MODULE_IDS } from "../../src/ai/saku/SakuTypes";
import type { ModuleId, SakuNudge, SakuState } from "../../src/ai/saku/SakuTypes";

const QUIET_START = 22; // no pushes from 22:00...
const QUIET_END = 8; // ...to 08:00, user's local time
const REQUEST_BUDGET = 50;
const START_COST = 2; // Google token + the sakuState query
const READ_COST = 4;
const REACH_OUT_COST = 5; // quota, Claude, commit, push, push token cleanup

const DEFAULT_STATE: SakuState = {
  lastImpulseAt: 0,
  lastImpulseByKind: {},
  pendingNudge: null,
  impulsiveness: 0.6,
  updatedAt: 0,
};

function canReach(s: SakuState, now: number): boolean {
  if (!s.pushEnabled || !s.pushToken || s.pendingNudge) return false;
  const hour = localHour(now, s.tzOffsetMin ?? 0);
  return hour >= QUIET_END && hour < QUIET_START;
}

function shuffle<T>(a: T[]): T[] {
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export async function sweep(env: Env): Promise<void> {
  const db = new Firestore(env);
  const now = Date.now();
  // No filter here: filtering a collection group on pushEnabled would need an extra index.
  const docs = await db.query("", { from: [{ collectionId: "sakuState", allDescendants: true }], limit: 500 });
  const users = shuffle(
    docs.flatMap((d) => {
      const uid = /^users\/([^/]+)\/sakuState\/main$/.exec(d.path)?.[1];
      const state = { ...DEFAULT_STATE, ...d.data } as SakuState;
      return uid && canReach(state, now) ? [{ uid, state }] : [];
    })
  );

  let left = REQUEST_BUDGET - START_COST;
  let visited = 0;
  let sent = 0;
  for (const { uid, state } of users) {
    if (left < READ_COST + REACH_OUT_COST) break;
    visited++;
    left -= READ_COST;
    try {
      const reachOut = await decide(env, db, uid, state, now);
      if (!reachOut) continue;
      left -= REACH_OUT_COST;
      await reachOut();
      sent++;
    } catch (e) {
      left -= REACH_OUT_COST; // unknown how far it got: assume the worst
      console.warn("sweep user failed", { uid, error: String(e) });
    }
  }
  console.log("sweep done", { reachable: users.length, visited, sent });
}

/** Reads the user and picks an impulse. Returns the function that acts on it, or null to stay quiet. */
async function decide(env: Env, db: Firestore, uid: string, state: SakuState, now: number): Promise<(() => Promise<void>) | null> {
  const user = `users/${uid}`;
  const [[settings, progress, ...modules], memories, intents, activity] = await Promise.all([
    db.getAll([`${user}/settings/main`, user, ...MODULE_IDS.map((m) => `${user}/moduleProgress/${m}`)]),
    loadMemories(db, uid),
    loadPendingIntents(db, uid),
    loadRecentActivity(db, uid),
  ]);
  if (settings?.sakuProactive === false) return null;

  const tzOffsetMin = state.tzOffsetMin ?? 0;
  const pick = chooseImpulse({
    now,
    tzOffsetMin,
    streak: (progress?.streak as number) ?? 0,
    lastActiveAt: progress?.lastActiveDate ? new Date(progress.lastActiveDate as string).getTime() : 0,
    activityToday: activity.some((a) => sameLocalDay(a.at, now, tzOffsetMin)),
    recentActivity: activity,
    weakModules: modules
      .filter((m): m is Data => !!m)
      .map((m) => ({
        moduleId: m.moduleId as ModuleId,
        tags: (m.weaknessTags as string[]) ?? [],
        lastCompletedAt: m.lastCompletedAt as number | undefined,
      })),
    memories,
    dueIntents: intents,
    state,
    trigger: { type: "tick" },
  });
  if (!pick) return null;

  return async () => {
    let text = pick.text;
    if (settings?.aiProvider !== "local") {
      try {
        // No retries: the template is good enough, and retries would eat the request budget.
        if (await consumeQuota(db, uid)) text = await voice(env, pick.why, pick.text, memories, 0);
      } catch (e) {
        console.warn("voice failed, using template", { uid, error: String(e) });
      }
    }

    const nudge: SakuNudge = {
      id: `${pick.kind}-${now}`,
      kind: pick.kind,
      text,
      createdAt: now,
      ...(pick.route ? { route: pick.route } : {}),
      ...(pick.actionLabel ? { actionLabel: pick.actionLabel } : {}),
      ...(pick.intentId ? { intentId: pick.intentId } : {}),
    };

    // Same effects as the in-app loop: speak in the chat, mark the follow-up, remember that it reached out.
    const session = `${user}/chatSessions/default`;
    await db.commit([
      { path: session, mode: "merge", data: { updatedAt: now } },
      {
        path: `${session}/messages/${crypto.randomUUID()}`,
        mode: "create",
        data: { role: "saku", text, timestamp: now, unprompted: true },
        serverTime: ["createdAt"],
      },
      ...(pick.intentId
        ? [{ path: `${user}/sakuIntents/${pick.intentId}`, mode: "update" as const, data: { status: "delivered" } }]
        : []),
      {
        path: `${user}/sakuState/main`,
        mode: "merge",
        data: {
          lastImpulseAt: now,
          lastImpulseByKind: { ...state.lastImpulseByKind, [pick.kind]: now },
          pendingNudge: nudge,
          updatedAt: now,
        },
      },
      {
        path: `${user}/behaviorLogs/${crypto.randomUUID()}`,
        mode: "create",
        data: {
          timestamp: new Date(now),
          eventType: "saku_impulse",
          userInput: "cloud_sweep",
          interpretedPattern: pick.kind,
          outcome: "push_sent",
        },
      },
    ]);
    await sendPush(db, uid, state.pushToken!, text, pick.route);
  };
}

async function sendPush(db: Firestore, uid: string, token: string, body: string, route = "Chatbot"): Promise<void> {
  const res = await fetch("https://exp.host/--/api/v2/push/send", {
    method: "POST",
    headers: { "Content-Type": "application/json", Accept: "application/json" },
    body: JSON.stringify({ to: token, title: "Saku", body, channelId: "saku", data: { route } }),
  });
  const json = (await res.json().catch(() => null)) as { data?: { status?: string; details?: { error?: string } } } | null;
  if (json?.data?.status !== "error") return;
  console.warn("push failed", { uid, error: json.data.details?.error });
  if (json.data.details?.error === "DeviceNotRegistered") {
    await db.commit([{ path: `users/${uid}/sakuState/main`, mode: "merge", data: { pushEnabled: false, pushToken: null } }]);
  }
}
