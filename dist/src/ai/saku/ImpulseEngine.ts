// Pure decision logic for Saku's unprompted actions. No Firebase, no React: easy to test and to move server-side.
import type { ImpulseKind, ModuleId, SakuEvent, SakuIntent, SakuMemory, SakuRoute, SakuState } from "./SakuTypes";
import { clamp, hoursBetween, localHour } from "./SakuText";

export interface ImpulseSnapshot {
  now: number;
  streak: number;
  lastActiveAt: number; // ms
  activityToday: boolean;
  /** Most recent first. */
  recentActivity: { moduleId: ModuleId; passed: boolean; at: number }[];
  weakModules: { moduleId: ModuleId; tags: string[]; lastCompletedAt?: number }[];
  memories: SakuMemory[];
  dueIntents: SakuIntent[];
  state: SakuState;
  trigger: SakuEvent;
  /** User's Date.getTimezoneOffset(). Leave undefined on the device (uses device time). */
  tzOffsetMin?: number;
}

export interface ImpulseCandidate {
  kind: ImpulseKind;
  urgency: number; // 0..1
  text: string;
  route?: SakuRoute;
  actionLabel?: string;
  intentId?: string;
  /** Facts the brain can use to rephrase the text in Saku's voice. */
  why: string;
}

const COOLDOWN_H: Record<ImpulseKind, number> = {
  due_intent: 0,
  streak_at_risk: 20,
  comeback: 24,
  repeat_failure: 6,
  momentum: 3,
  stale_goal: 72,
  weakness_drill: 24,
  morning_plan: 20,
  evening_review: 20,
};

const MODULE_ROUTE: Partial<Record<ModuleId, SakuRoute>> = {
  writing: "Writing",
  reading: "Reading",
  mentor: "Chatbot",
};

const MODULE_NAME: Record<ModuleId, string> = {
  writing: "writing",
  reading: "reading",
  mentor: "mentor",
  cadence: "cadence",
  eloquence: "eloquence",
  social: "social",
};

export function listImpulses(s: ImpulseSnapshot): ImpulseCandidate[] {
  const out: ImpulseCandidate[] = [];
  const hour = localHour(s.now, s.tzOffsetMin);
  const idleH = s.lastActiveAt ? hoursBetween(s.lastActiveAt, s.now) : 999;

  // 1. Promises Saku made to itself (follow-ups) come first.
  for (const intent of s.dueIntents) {
    if (intent.dueAt <= s.now) {
      out.push({
        kind: "due_intent",
        urgency: 0.95,
        text: intent.message,
        route: intent.route ?? "Chatbot",
        actionLabel: intent.route && intent.route !== "Chatbot" ? "Go" : "Answer",
        intentId: intent.id,
        why: `scheduled follow-up: ${intent.reason}`,
      });
      break;
    }
  }

  // 2. Streak about to break.
  if (s.streak >= 2 && !s.activityToday && hour >= 18) {
    out.push({
      kind: "streak_at_risk",
      urgency: clamp(0.7 + s.streak * 0.02, 0, 0.9),
      text: `${s.streak} days in a row. One short rep keeps it alive tonight.`,
      route: "Modules",
      actionLabel: "Pick a rep",
      why: `streak ${s.streak}, nothing done today, it is ${hour}:00`,
    });
  }

  // 3. Gone quiet.
  if (idleH >= 36 && idleH < 24 * 60) {
    const days = Math.floor(idleH / 24);
    out.push({
      kind: "comeback",
      urgency: clamp(0.65 + days * 0.03, 0, 0.85),
      text: `${days} day${days === 1 ? "" : "s"} away. No lecture. Five minutes, one rep, then decide.`,
      route: "Modules",
      actionLabel: "Start",
      why: `${days} days since last activity`,
    });
  }

  // 4. Two misses in a row on the same module.
  const [a, b] = s.recentActivity;
  if (a && b && a.moduleId === b.moduleId && !a.passed && !b.passed) {
    out.push({
      kind: "repeat_failure",
      urgency: 0.8,
      text: `Two misses on ${MODULE_NAME[a.moduleId]}. Redo it now while the mistake is fresh.`,
      route: MODULE_ROUTE[a.moduleId] ?? "Modules",
      actionLabel: "Redo",
      why: `two failed ${a.moduleId} attempts in a row`,
    });
  }

  // 5. Just did well: ride it.
  if (s.trigger.type === "activity" && s.trigger.passed && s.trigger.score >= 85) {
    const other: ModuleId = s.trigger.moduleId === "writing" ? "reading" : "writing";
    out.push({
      kind: "momentum",
      urgency: 0.6,
      text: `Clean rep (${s.trigger.score}). You're warm. One ${MODULE_NAME[other]} rep now costs half the effort it will tomorrow.`,
      route: MODULE_ROUTE[other],
      actionLabel: "Keep going",
      why: `just scored ${s.trigger.score} in ${s.trigger.moduleId}`,
    });
  }

  // 6. A stated goal that hasn't come up in a while.
  const staleGoal = s.memories
    .filter((m) => m.kind === "goal" && hoursBetween(m.lastSeenAt || m.createdAt, s.now) > 24 * 5)
    .sort((x, y) => y.importance - x.importance)[0];
  if (staleGoal) {
    out.push({
      kind: "stale_goal",
      urgency: 0.45 + staleGoal.importance * 0.05,
      text: `You told me: "${staleGoal.text}". What have you done about it since?`,
      route: "Chatbot",
      actionLabel: "Answer",
      why: `goal not mentioned for 5+ days: ${staleGoal.text}`,
    });
  }

  // 7. Known weakness that hasn't been trained lately.
  const weak = s.weakModules.find(
    (w) => w.tags.length && (!w.lastCompletedAt || hoursBetween(w.lastCompletedAt, s.now) > 48) && MODULE_ROUTE[w.moduleId]
  );
  if (weak) {
    out.push({
      kind: "weakness_drill",
      urgency: 0.5,
      text: `Your ${MODULE_NAME[weak.moduleId]} keeps slipping on ${weak.tags.slice(0, 2).join(" and ")}. One targeted rep.`,
      route: MODULE_ROUTE[weak.moduleId],
      actionLabel: "Train it",
      why: `weakness tags ${weak.tags.join(", ")} in ${weak.moduleId}`,
    });
  }

  // 8/9. Time-of-day rituals.
  if (hour >= 6 && hour < 11 && !s.activityToday) {
    out.push({
      kind: "morning_plan",
      urgency: 0.42,
      text: "Morning. Pick the one rep that makes today count, and do it before noon.",
      route: "Home",
      actionLabel: "See today",
      why: "morning, nothing done yet",
    });
  }
  if (hour >= 20 && hour < 24 && s.activityToday) {
    out.push({
      kind: "evening_review",
      urgency: 0.4,
      text: "Before you close the day: what worked, and what will you do differently tomorrow? One line each.",
      route: "Chatbot",
      actionLabel: "Review",
      why: "evening, user trained today",
    });
  }

  return out.sort((x, y) => y.urgency - x.urgency);
}

/**
 * Picks at most one impulse to act on now. Respects cooldowns, a global gap,
 * and Saku's impulsiveness (learned from how the user reacts). `rand` is injectable for tests.
 */
export function chooseImpulse(s: ImpulseSnapshot, rand: () => number = Math.random): ImpulseCandidate | null {
  if (s.state.pendingNudge) return null; // don't stack nudges

  const sinceLastH = s.state.lastImpulseAt ? hoursBetween(s.state.lastImpulseAt, s.now) : 999;
  const reactive = s.trigger.type === "activity";
  const imp = clamp(s.state.impulsiveness ?? 0.6, 0.1, 1);

  for (const c of listImpulses(s)) {
    const last = s.state.lastImpulseByKind?.[c.kind] ?? 0;
    if (last && hoursBetween(last, s.now) < COOLDOWN_H[c.kind]) continue;

    // Global gap: 2h normally, 20 min right after an activity, none for urgent items.
    const gap = c.urgency >= 0.8 ? 0 : reactive ? 1 / 3 : 2;
    if (sinceLastH < gap) continue;

    const score = c.urgency * (0.6 + 0.6 * imp) + rand() * 0.15 * imp;
    if (score >= 0.5) return c;
  }
  return null;
}

/** Nudge feedback: engaging makes Saku bolder, dismissing makes it quieter. */
export function adjustImpulsiveness(current: number, reaction: "accepted" | "dismissed"): number {
  const next = reaction === "accepted" ? current + 0.05 : current - 0.08;
  return clamp(Number(next.toFixed(2)), 0.15, 0.95);
}
