import { db } from "./FirebaseConfig";
import { SakuStore } from "../ai/saku/SakuStore";
import { deleteField, doc, getDoc, setDoc, updateDoc } from "firebase/firestore";

export interface UserSettings {
  theme: "system" | "light" | "dark";
  aiProvider: "openai" | "anthropic" | "gemini" | "local";
  selectedModel: string;
  hasApiKey: boolean;
  proactiveModeEnabled: boolean;
  /** Saku may reach out on its own (nudges, follow-ups). On by default. */
  sakuProactive: boolean;
  notificationPreference: "off" | "important" | "all";
  /** The book open on the reading shelf. */
  currentBookId?: string;
  updatedAt: number;
}

const DEFAULT_SETTINGS: UserSettings = {
  theme: "system",
  aiProvider: "gemini",
  selectedModel: "placeholder",
  hasApiKey: false,
  proactiveModeEnabled: false,
  sakuProactive: true,
  notificationPreference: "important",
  updatedAt: Date.now(),
};

export class SettingsService {
  async getSettings(uid: string): Promise<UserSettings> {
    const ref = doc(db, "users", uid, "settings", "main");
    const snap = await getDoc(ref);
    if (!snap.exists()) {
      await setDoc(ref, DEFAULT_SETTINGS, { merge: true });
      return DEFAULT_SETTINGS;
    }
    return { ...DEFAULT_SETTINGS, ...(snap.data() as Partial<UserSettings>) };
  }

  async updateSettings(uid: string, patch: Partial<UserSettings>): Promise<void> {
    const ref = doc(db, "users", uid, "settings", "main");
    await setDoc(ref, { ...patch, updatedAt: Date.now() }, { merge: true });
  }

  async clearAIMemory(uid: string): Promise<void> {
    await new SakuStore().forgetAll(uid);
    const ref = doc(db, "users", uid);
    await updateDoc(ref, {
      "aiMemory.patternsDetected": [],
      "aiMemory.pastInterventions": [],
      "aiMemory.leveragePoints": [],
      "aiMemory.longTermNotes": [],
    });
  }

  async resetProgress(uid: string): Promise<void> {
    const ref = doc(db, "users", uid);
    await updateDoc(ref, {
      xp: 0,
      level: 1,
      streak: 0,
      lastActiveDate: new Date().toISOString(),
    });
  }

  async setHasApiKeyFlag(uid: string, hasApiKey: boolean): Promise<void> {
    const ref = doc(db, "users", uid, "settings", "main");
    await setDoc(ref, { hasApiKey, updatedAt: Date.now() }, { merge: true });
  }

  async forgetApiKeyPlaceholder(uid: string): Promise<void> {
    // Placeholder: later replace with encrypted storage (not Firestore).
    const ref = doc(db, "users", uid, "settings", "main");
    await updateDoc(ref, { apiKeyHint: deleteField(), hasApiKey: false, updatedAt: Date.now() } as any);
  }
}

