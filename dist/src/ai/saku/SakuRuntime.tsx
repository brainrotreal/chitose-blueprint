import React, { createContext, ReactNode, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { AppState } from "react-native";
import { collection, getDocs, limit, orderBy, query } from "firebase/firestore";
import { db } from "../../services/FirebaseConfig";
import { useUserStore } from "../../store/UserStore";
import { ProgressService } from "../../services/ProgressService";
import { SettingsService } from "../../services/SettingsService";
import { MentorService } from "../../modules/Mentor/MentorService";
import type { ModuleId } from "../../types/DataTypes";
import { SakuStore } from "./SakuStore";
import { SakuBrain } from "./SakuBrain";
import { SakuEvents } from "./SakuEvents";
import { adjustImpulsiveness, chooseImpulse, ImpulseSnapshot } from "./ImpulseEngine";
import { registerSakuPush } from "./SakuPush";
import type { SakuEvent, SakuNudge } from "./SakuTypes";

const TICK_MS = 10 * 60 * 1000;

interface SakuContextValue {
  nudge: SakuNudge | null;
  /** User tapped the nudge's action. */
  acceptNudge: () => Promise<void>;
  /** User waved it away. Saku gets a bit quieter. */
  dismissNudge: () => Promise<void>;
  /** Bumped whenever Saku posts into the chat on its own, so the chat can reload. */
  chatVersion: number;
}

const SakuContext = createContext<SakuContextValue>({
  nudge: null,
  acceptNudge: async () => {},
  dismissNudge: async () => {},
  chatVersion: 0,
});

export function useSaku() {
  return useContext(SakuContext);
}

function isToday(ms: number) {
  const d = new Date(ms);
  const n = new Date();
  return d.getFullYear() === n.getFullYear() && d.getMonth() === n.getMonth() && d.getDate() === n.getDate();
}

/** Reads recent reps from behaviorLogs (written by the modules) for the impulse snapshot. */
async function recentActivity(uid: string) {
  const snaps = await getDocs(query(collection(db, "users", uid, "behaviorLogs"), orderBy("timestamp", "desc"), limit(15)));
  const out: { moduleId: ModuleId; passed: boolean; at: number }[] = [];
  snaps.docs.forEach((d) => {
    const x = d.data() as { eventType?: string; interpretedPattern?: string; outcome?: string; timestamp?: { toMillis?: () => number } | Date };
    const at =
      x.timestamp && typeof (x.timestamp as { toMillis?: () => number }).toMillis === "function"
        ? (x.timestamp as { toMillis: () => number }).toMillis()
        : x.timestamp instanceof Date
        ? x.timestamp.getTime()
        : 0;
    if (x.eventType === "reading_quiz") out.push({ moduleId: "reading", passed: x.interpretedPattern === "reading_rep_passed", at });
    if (x.eventType === "writing_submission") {
      const grade = Number((x.outcome ?? "").replace(/[^0-9]/g, "")) || 0;
      out.push({ moduleId: "writing", passed: grade >= 60, at });
    }
  });
  return out;
}

/**
 * Saku's background loop. Wakes on app open, on returning to the app, every 10 minutes while open,
 * and right after any finished activity. Each wake it looks at the user's state, may pick one impulse,
 * phrases it, posts it in the chat and surfaces it on Home.
 */
export function SakuProvider({ children }: { children: ReactNode }) {
  const { user } = useUserStore();
  const uid = user?.auth?.uid;

  const store = useMemo(() => new SakuStore(), []);
  const brain = useMemo(() => new SakuBrain(), []);
  const progress = useMemo(() => new ProgressService(), []);
  const settingsService = useMemo(() => new SettingsService(), []);
  const mentor = useMemo(() => new MentorService(), []);

  const [nudge, setNudge] = useState<SakuNudge | null>(null);
  const [chatVersion, setChatVersion] = useState(0);
  const busy = useRef(false);

  const wake = useCallback(
    async (trigger: SakuEvent) => {
      if (!uid || busy.current) return;
      busy.current = true;
      try {
        const settings = await settingsService.getSettings(uid);
        const state = await store.getState(uid);
        if (state.pendingNudge) {
          setNudge(state.pendingNudge);
        }
        // Proactive mode off: Saku still remembers and answers, but never reaches out first.
        if (!settings.sakuProactive) return;

        const [p, memories, intents, activity, modules] = await Promise.all([
          progress.getUserProgress(uid),
          store.listMemories(uid),
          store.pendingIntents(uid),
          recentActivity(uid),
          Promise.all((["writing", "reading"] as ModuleId[]).map((m) => progress.getModuleProgress(uid, m))),
        ]);

        const lastActiveAt = p?.lastActiveDate ? new Date(p.lastActiveDate).getTime() : 0;
        const snapshot: ImpulseSnapshot = {
          now: Date.now(),
          streak: p?.streak ?? 0,
          lastActiveAt,
          activityToday: activity.some((a) => isToday(a.at)),
          recentActivity: activity,
          weakModules: modules
            .filter((m): m is NonNullable<typeof m> => !!m)
            .map((m) => ({ moduleId: m.moduleId, tags: m.weaknessTags ?? [], lastCompletedAt: m.lastCompletedAt })),
          memories,
          dueIntents: intents,
          state,
          trigger,
        };

        const pick = chooseImpulse(snapshot);
        if (!pick) return;

        const text = await brain.voiceImpulse(uid, pick, memories);
        const n: SakuNudge = {
          id: `${pick.kind}-${Date.now()}`,
          kind: pick.kind,
          text,
          route: pick.route,
          actionLabel: pick.actionLabel,
          createdAt: Date.now(),
          intentId: pick.intentId,
        };

        // Act: speak first in the chat, mark the follow-up delivered, remember that it reached out.
        await mentor.ensureSession(uid, "default");
        await mentor.saveMessage(uid, "default", { role: "saku", text, timestamp: Date.now(), unprompted: true });
        if (pick.intentId) await store.setIntentStatus(uid, pick.intentId, "delivered");
        await store.patchState(uid, {
          lastImpulseAt: Date.now(),
          lastImpulseByKind: { ...state.lastImpulseByKind, [pick.kind]: Date.now() },
          pendingNudge: n,
        });
        await progress.appendBehaviorLog(uid, {
          eventType: "saku_impulse",
          userInput: trigger.type,
          interpretedPattern: pick.kind,
          outcome: "nudge_sent",
        });

        setNudge(n);
        setChatVersion((v) => v + 1);
      } catch (e) {
        console.warn("[Saku] wake failed", e);
      } finally {
        busy.current = false;
      }
    },
    [uid, store, brain, progress, mentor, settingsService]
  );

  // App open + interval + foreground.
  useEffect(() => {
    if (!uid) return;
    // Let the cloud sweep reach out while the app is closed (only if proactive mode is on).
    settingsService
      .getSettings(uid)
      .then((s) => (s.sakuProactive ? registerSakuPush(uid) : undefined))
      .catch(() => {});
    wake({ type: "app_open" });
    const timer = setInterval(() => wake({ type: "tick" }), TICK_MS);
    const sub = AppState.addEventListener("change", (s) => {
      if (s === "active") wake({ type: "app_foreground" });
    });
    return () => {
      clearInterval(timer);
      sub.remove();
    };
  }, [uid, wake, settingsService]);

  // React to what the user just did.
  useEffect(() => SakuEvents.subscribe((e) => {
    if (e.type === "activity") setTimeout(() => wake(e), 1500);
  }), [wake]);

  const resolve = useCallback(
    async (reaction: "accepted" | "dismissed") => {
      if (!uid || !nudge) return;
      const state = await store.getState(uid);
      await store.patchState(uid, {
        pendingNudge: null,
        impulsiveness: adjustImpulsiveness(state.impulsiveness, reaction),
      });
      if (nudge.intentId) await store.setIntentStatus(uid, nudge.intentId, reaction === "accepted" ? "done" : "dismissed");
      setNudge(null);
    },
    [uid, nudge, store]
  );

  const value = useMemo<SakuContextValue>(
    () => ({
      nudge,
      acceptNudge: () => resolve("accepted"),
      dismissNudge: () => resolve("dismissed"),
      chatVersion,
    }),
    [nudge, resolve, chatVersion]
  );

  return <SakuContext.Provider value={value}>{children}</SakuContext.Provider>;
}
