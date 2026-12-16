import { db } from "../../services/FirebaseConfig";
import {
  Timestamp,
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  setDoc,
  updateDoc,
} from "firebase/firestore";
import { AIMemory, IdentityProfile, UserMetrics } from "../../types/DataTypes";

export interface BehaviorLogEntry {
  timestamp: Timestamp;
  eventType: string;
  userInput: string;
  interpretedPattern: string;
  outcome: string;
}

export interface GeneratedLesson {
  title: string;
  purpose: string;
  difficulty: number;
  content: unknown;
  createdByAI: boolean;
  updatedAt: number;
}

export interface UserMemoryDocument {
  identityProfile: IdentityProfile;
  metrics: UserMetrics;
  aiMemory: AIMemory;
}

const DEFAULT_IDENTITY: IdentityProfile = {
  virtuesTargeted: [],
  weaknesses: [],
  growthStage: "starting",
  preferredTone: "calm_direct",
  currentSelfConcept: "",
  idealSelfConcept: "",
  updatedAt: Date.now(),
};

const DEFAULT_METRICS: UserMetrics = {
  consistencyScore: 0,
  disciplineIndex: 0,
  eloquenceScore: 0,
  socialCourageLevel: 0,
  composureScore: 0,
  updatedAt: Date.now(),
};

const DEFAULT_AI_MEMORY: AIMemory = {
  patternsDetected: [],
  pastInterventions: [],
  leveragePoints: [],
  longTermNotes: [],
  updatedAt: Date.now(),
};

/** Dotted paths, so fields missing from the patch keep their stored value. */
function onlyGiven(field: string, patch: object): Record<string, any> {
  return Object.fromEntries(Object.entries({ ...patch, updatedAt: Date.now() }).map(([k, v]) => [`${field}.${k}`, v]));
}

export class MemoryService {
  async getOrInitUserMemory(uid: string): Promise<UserMemoryDocument> {
    const ref = doc(db, "users", uid);
    const snap = await getDoc(ref);
    const existing = snap.exists() ? (snap.data() as Record<string, unknown>) : null;

    const identityProfile = (existing?.identityProfile as IdentityProfile) ?? DEFAULT_IDENTITY;
    const metrics = (existing?.metrics as UserMetrics) ?? DEFAULT_METRICS;
    const aiMemory = (existing?.aiMemory as AIMemory) ?? DEFAULT_AI_MEMORY;

    if (!snap.exists() || !existing?.identityProfile || !existing?.metrics || !existing?.aiMemory) {
      await setDoc(
        ref,
        {
          ...(existing ?? {}),
          identityProfile,
          metrics,
          aiMemory,
        },
        { merge: true }
      );
    }

    return { identityProfile, metrics, aiMemory };
  }

  async getRecentBehaviorLogs(uid: string, max = 20): Promise<BehaviorLogEntry[]> {
    const logsCol = collection(db, "users", uid, "behaviorLogs");
    const q = query(logsCol, orderBy("timestamp", "desc"), limit(max));
    const snaps = await getDocs(q);
    return snaps.docs.map((d) => d.data() as BehaviorLogEntry);
  }

  async updateIdentityProfile(uid: string, patch: Partial<IdentityProfile>): Promise<void> {
    const ref = doc(db, "users", uid);
    await updateDoc(ref, onlyGiven("identityProfile", patch));
  }

  async updateMetrics(uid: string, patch: Partial<UserMetrics>): Promise<void> {
    const ref = doc(db, "users", uid);
    await updateDoc(ref, onlyGiven("metrics", patch));
  }

  async updateAIMemory(uid: string, patch: Partial<AIMemory>): Promise<void> {
    const ref = doc(db, "users", uid);
    await updateDoc(ref, onlyGiven("aiMemory", patch));
  }
}
