import { db } from "../../services/FirebaseConfig";
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  setDoc,
  updateDoc,
  where,
} from "firebase/firestore";
import { SakuIntent, SakuMemory, SakuMemoryKind, SakuState } from "./SakuTypes";
import { clamp, jaccard } from "./SakuText";
import { recallMemories } from "./SakuPolicy";

const DEFAULT_STATE: SakuState = {
  lastImpulseAt: 0,
  lastImpulseByKind: {},
  pendingNudge: null,
  impulsiveness: 0.6,
  updatedAt: 0,
};


/**
 * Firestore-backed long-term memory, follow-up intents and Saku's own state.
 * Retrieval is lexical + importance + recency. Swap `recall` for a vector query
 * (Firestore findNearest from a Cloud Function, or Mem0) when you move to the cloud brain.
 */
export class SakuStore {
  // ---------------- memories ----------------

  private memCol(uid: string) {
    return collection(db, "users", uid, "sakuMemories");
  }

  async listMemories(uid: string, max = 200): Promise<SakuMemory[]> {
    const snaps = await getDocs(query(this.memCol(uid), orderBy("lastSeenAt", "desc"), limit(max)));
    return snaps.docs.map((d) => ({ ...(d.data() as Omit<SakuMemory, "id">), id: d.id }));
  }

  /** Adds a memory, or strengthens an existing near-duplicate instead of storing it twice. */
  async remember(
    uid: string,
    input: { text: string; kind: SakuMemoryKind; importance: number; source: SakuMemory["source"] },
    existing?: SakuMemory[]
  ): Promise<SakuMemory | null> {
    const text = input.text.trim().slice(0, 280);
    if (text.length < 4) return null;
    const importance = clamp(Math.round(input.importance), 1, 5) as SakuMemory["importance"];
    const pool = existing ?? (await this.listMemories(uid));
    const now = Date.now();

    const dupe = pool.find((m) => m.kind === input.kind && jaccard(m.text, text) >= 0.6);
    if (dupe) {
      const merged: Partial<SakuMemory> = {
        text: text.length > dupe.text.length ? text : dupe.text,
        importance: Math.max(dupe.importance, importance) as SakuMemory["importance"],
        lastSeenAt: now,
        hits: (dupe.hits ?? 0) + 1,
      };
      await updateDoc(doc(db, "users", uid, "sakuMemories", dupe.id), merged);
      return { ...dupe, ...merged };
    }

    const mem: Omit<SakuMemory, "id"> = {
      text,
      kind: input.kind,
      importance,
      source: input.source,
      createdAt: now,
      lastSeenAt: now,
      hits: 0,
    };
    const ref = await addDoc(this.memCol(uid), mem);
    pool.unshift({ ...mem, id: ref.id });
    return { ...mem, id: ref.id };
  }

  async forget(uid: string, memoryId: string): Promise<void> {
    await deleteDoc(doc(db, "users", uid, "sakuMemories", memoryId));
  }

  async forgetAll(uid: string): Promise<void> {
    const all = await this.listMemories(uid, 500);
    await Promise.all(all.map((m) => this.forget(uid, m.id)));
  }

  /** Top-k memories for a query: keyword overlap, kind, importance and recency. Goals always float up. */
  recall(memories: SakuMemory[], queryText: string, k = 8): SakuMemory[] {
    return recallMemories(memories, queryText, k);
  }

  // ---------------- intents ----------------

  private intentCol(uid: string) {
    return collection(db, "users", uid, "sakuIntents");
  }

  async addIntent(uid: string, intent: Omit<SakuIntent, "id" | "status" | "createdAt">): Promise<string> {
    // Skip if an almost identical follow-up is already waiting.
    const pending = await this.pendingIntents(uid);
    const dupe = pending.find((p) => jaccard(p.message, intent.message) >= 0.6);
    if (dupe) return dupe.id;
    const ref = await addDoc(this.intentCol(uid), { ...intent, status: "pending", createdAt: Date.now() });
    return ref.id;
  }

  async pendingIntents(uid: string): Promise<SakuIntent[]> {
    const snaps = await getDocs(query(this.intentCol(uid), where("status", "==", "pending"), limit(50)));
    return snaps.docs
      .map((d) => ({ ...(d.data() as Omit<SakuIntent, "id">), id: d.id }))
      .sort((a, b) => a.dueAt - b.dueAt);
  }

  async setIntentStatus(uid: string, intentId: string, status: SakuIntent["status"]): Promise<void> {
    await updateDoc(doc(db, "users", uid, "sakuIntents", intentId), { status });
  }

  // ---------------- state ----------------

  async getState(uid: string): Promise<SakuState> {
    const snap = await getDoc(doc(db, "users", uid, "sakuState", "main"));
    return snap.exists() ? { ...DEFAULT_STATE, ...(snap.data() as Partial<SakuState>) } : { ...DEFAULT_STATE };
  }

  async patchState(uid: string, patch: Partial<SakuState>): Promise<void> {
    await setDoc(doc(db, "users", uid, "sakuState", "main"), { ...patch, updatedAt: Date.now() }, { merge: true });
  }
}
