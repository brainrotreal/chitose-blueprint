import { db } from "./FirebaseConfig";
import {
  addDoc,
  collection,
  doc,
  getDoc,
  setDoc,
  updateDoc,
} from "firebase/firestore";
import {
  DailyDirective,
  ModuleId,
  ModuleProgress,
  UserDocument,
  UserProgress,
} from "../types/DataTypes";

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

  async addXP(uid: string, amount: number): Promise<void> {
    const current = (await this.getUserProgress(uid)) ?? {
      xp: 0,
      level: 1,
      streak: 0,
      lastActiveDate: new Date().toISOString(),
      language: "English",
      createdAt: Date.now(),
    };

    const xp = Math.max(0, current.xp + amount);
    const level = Math.max(1, Math.floor(xp / 100) + 1);

    await this.setUserProgress(uid, {
      ...current,
      xp,
      level,
      lastActiveDate: new Date().toISOString(),
    });
  }

  async touchStreak(uid: string): Promise<void> {
    const current = await this.getUserProgress(uid);
    if (!current) return;

    const last = new Date(current.lastActiveDate);
    const now = new Date();
    const dayMs = 24 * 60 * 60 * 1000;
    const diffDays = Math.floor((now.getTime() - last.getTime()) / dayMs);

    let streak = current.streak;
    if (diffDays === 0) streak = current.streak;
    else if (diffDays === 1) streak = current.streak + 1;
    else if (diffDays > 1) streak = 1;

    await this.setUserProgress(uid, {
      ...current,
      streak,
      lastActiveDate: now.toISOString(),
    });
  }

  async getModuleProgress(uid: string, moduleId: ModuleId): Promise<ModuleProgress | null> {
    const ref = doc(db, "users", uid, "moduleProgress", moduleId);
    const snap = await getDoc(ref);
    return snap.exists() ? (snap.data() as ModuleProgress) : null;
  }

  async ensureModuleProgress(uid: string, moduleId: ModuleId): Promise<ModuleProgress> {
    const existing = await this.getModuleProgress(uid, moduleId);
    if (existing) return existing;
    const init: ModuleProgress = {
      moduleId,
      completedCount: 0,
      totalXP: 0,
      masteryPercent: 0,
      weaknessTags: [],
      updatedAt: Date.now(),
    };
    await setDoc(doc(db, "users", uid, "moduleProgress", moduleId), init, { merge: true });
    return init;
  }

  async recordModuleCompletion(
    uid: string,
    moduleId: ModuleId,
    xpAwarded: number,
    weaknessTags: string[] = []
  ): Promise<void> {
    const current = await this.ensureModuleProgress(uid, moduleId);
    const completedCount = current.completedCount + 1;
    const totalXP = current.totalXP + Math.max(0, xpAwarded);
    const masteryPercent = Math.min(100, Math.round((completedCount / 30) * 100));
    const mergedWeaknessTags = Array.from(new Set([...(current.weaknessTags ?? []), ...weaknessTags]));

    await setDoc(
      doc(db, "users", uid, "moduleProgress", moduleId),
      {
        ...current,
        completedCount,
        totalXP,
        masteryPercent,
        weaknessTags: mergedWeaknessTags,
        lastCompletedAt: Date.now(),
        updatedAt: Date.now(),
      },
      { merge: true }
    );

    await this.addXP(uid, xpAwarded);
    await this.touchStreak(uid);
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

    const placeholder: DailyDirective = {
      date,
      title: "Directive (Placeholder)",
      directive:
        "Pick one module and complete one clean rep. Today is about consistency, not intensity.",
      recommendedModuleId: "writing",
      createdAt: Date.now(),
    };
    await setDoc(doc(db, "users", uid, "dailyDirectives", date), placeholder, { merge: true });
    return placeholder;
  }

  async appendBehaviorLog(uid: string, entry: { eventType: string; userInput: string; interpretedPattern: string; outcome: string }): Promise<void> {
    await addDoc(collection(db, "users", uid, "behaviorLogs"), {
      timestamp: new Date(),
      ...entry,
    });
  }
}

