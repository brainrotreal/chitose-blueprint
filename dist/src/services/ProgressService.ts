import { db } from "./FirebaseConfig";
import {
  addDoc,
  arrayUnion,
  collection,
  doc,
  getDoc,
  onSnapshot,
  setDoc,
  writeBatch,
} from "firebase/firestore";
import { MODULE_IDS } from "../ai/saku/SakuTypes";
import { nextStreak } from "./streak";
import {
  DailyDirective,
  ModuleId,
  ModuleProgress,
  UserDocument,
  UserProgress,
} from "../types/DataTypes";

const MAX_TAGS = 5;
const REPS_TO_MASTER = 15;

const STARTER_DIRECTIVE: Record<ModuleId, string> = {
  writing: "Write one short piece today. Concrete details, no filler, ten minutes.",
  reading: "Read one passage slowly, then quiz it while it's fresh.",
  mentor: "Rehearse one conversation you'd rather avoid. Better here first than there.",
  cadence: "Record one script aloud. Slow enough to be understood, steady to the last word.",
  eloquence: "Do one rhetoric drill. One sentence, worked until it can't be improved.",
  social: "Read one scene. Say what you saw before you say what it means.",
};

function todayDateKey(): string {
  const d = new Date();
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const dd = String(d.getDate()).padStart(2, "0");
  return `${yyyy}-${mm}-${dd}`;
}

export class ProgressService {
  async getUserProgress(uid: string): Promise<UserProgress | null> {
    const ref = doc(db, "users", uid);
    const snap = await getDoc(ref);
    if (!snap.exists()) return null;
    const data = snap.data() as UserDocument;
    if (
      typeof data.xp !== "number" ||
      typeof data.level !== "number" ||
      typeof data.streak !== "number" ||
      typeof data.lastActiveDate !== "string" ||
      typeof data.language !== "string" ||
      typeof data.createdAt !== "number"
    ) {
      return null;
    }
    return {
      xp: data.xp,
      level: data.level,
      streak: data.streak,
      lastActiveDate: data.lastActiveDate,
      language: data.language,
      createdAt: data.createdAt,
    };
  }

  async setUserProgress(uid: string, progress: UserProgress): Promise<void> {
    const ref = doc(db, "users", uid);
    await setDoc(ref, progress, { merge: true });
  }

  async getModuleProgress(uid: string, moduleId: ModuleId): Promise<ModuleProgress | null> {
    const ref = doc(db, "users", uid, "moduleProgress", moduleId);
    const snap = await getDoc(ref);
    return snap.exists() ? (snap.data() as ModuleProgress) : null;
  }

  /** Lessons passed at least once. They stay passed, whatever later attempts score. */
  async markPassed(uid: string, moduleId: ModuleId, lessonIds: string[]): Promise<void> {
    await setDoc(doc(db, "users", uid, "moduleProgress", moduleId), { passed: arrayUnion(...lessonIds) }, { merge: true });
  }

  watchPassed(uid: string, moduleId: ModuleId, onChange: (ids: string[]) => void, onError: (e: unknown) => void): () => void {
    return onSnapshot(
      doc(db, "users", uid, "moduleProgress", moduleId),
      (snap) => onChange((snap.data() as Partial<ModuleProgress> | undefined)?.passed ?? []),
      onError
    );
  }

  /** Counts one finished rep: module progress, XP, level and streak. */
  async recordRep(uid: string, moduleId: ModuleId, xpAwarded: number, score: number, weaknessTags: string[] = []): Promise<void> {
    const userRef = doc(db, "users", uid);
    const [current, userSnap] = await Promise.all([this.getModuleProgress(uid, moduleId), getDoc(userRef)]);
    const now = new Date();

    // Newest tags first. A rep without any weakness retires the oldest one, so old struggles fade once they're fixed.
    const old = current?.weaknessTags ?? [];
    const tags = weaknessTags.length ? Array.from(new Set([...weaknessTags, ...old])).slice(0, MAX_TAGS) : old.slice(0, -1);
    const completedCount = (current?.completedCount ?? 0) + 1;
    const recentScores = [...(current?.recentScores ?? []), score].slice(-10);
    const average = recentScores.reduce((x, y) => x + y, 0) / recentScores.length;
    const module: ModuleProgress = {
      moduleId,
      completedCount,
      totalXP: (current?.totalXP ?? 0) + xpAwarded,
      recentScores,
      // How well you do, reached in full after REPS_TO_MASTER reps.
      masteryPercent: Math.round(average * Math.min(1, completedCount / REPS_TO_MASTER)),
      weaknessTags: tags,
      lastCompletedAt: now.getTime(),
      updatedAt: now.getTime(),
    };

    const u = (userSnap.data() ?? {}) as UserDocument;
    const xp = Math.max(0, (u.xp ?? 0) + xpAwarded);
    const batch = writeBatch(db);
    batch.set(doc(db, "users", uid, "moduleProgress", moduleId), module, { merge: true });
    batch.set(
      userRef,
      {
        xp,
        level: Math.floor(xp / 100) + 1,
        streak: nextStreak(u.streak ?? 0, u.lastActiveDate, now),
        lastActiveDate: now.toISOString(),
      },
      { merge: true }
    );
    await batch.commit();
  }

  async getDailyDirective(uid: string, dateKey = todayDateKey()): Promise<DailyDirective | null> {
    const ref = doc(db, "users", uid, "dailyDirectives", dateKey);
    const snap = await getDoc(ref);
    return snap.exists() ? (snap.data() as DailyDirective) : null;
  }

  async ensureDailyDirective(uid: string): Promise<DailyDirective> {
    const date = todayDateKey();
    const existing = await this.getDailyDirective(uid, date);
    if (existing) return existing;

    // Until Saku sets something sharper: the module that has waited longest.
    const progress = await Promise.all(MODULE_IDS.map((m) => this.getModuleProgress(uid, m)));
    const last = (i: number) => progress[i]?.lastCompletedAt ?? 0;
    const pick = MODULE_IDS.reduce((best, _, i) => (last(i) < last(best) ? i : best), 0);
    const directive: DailyDirective = {
      date,
      title: "Today",
      directive: STARTER_DIRECTIVE[MODULE_IDS[pick]],
      recommendedModuleId: MODULE_IDS[pick],
      createdAt: Date.now(),
    };
    await setDoc(doc(db, "users", uid, "dailyDirectives", date), directive, { merge: true });
    return directive;
  }

  /** Saku (or anything else) can overwrite today's directive. */
  async setTodayDirective(
    uid: string,
    d: { title: string; directive: string; recommendedModuleId?: ModuleId }
  ): Promise<void> {
    const date = todayDateKey();
    const clean: DailyDirective = { date, title: d.title, directive: d.directive, createdAt: Date.now() };
    if (d.recommendedModuleId) clean.recommendedModuleId = d.recommendedModuleId;
    await setDoc(doc(db, "users", uid, "dailyDirectives", date), clean);
  }

  async appendBehaviorLog(uid: string, entry: {
    eventType: string;
    userInput: string;
    interpretedPattern: string;
    outcome: string;
    /** Set on finished reps. */
    moduleId?: ModuleId;
    passed?: boolean;
  }): Promise<void> {
    await addDoc(collection(db, "users", uid, "behaviorLogs"), {
      timestamp: new Date(),
      ...entry,
    });
  }
}

