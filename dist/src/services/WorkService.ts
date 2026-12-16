import { collection, doc, getDocs, limit, orderBy, query, setDoc, updateDoc, where } from "firebase/firestore";
import { db } from "./FirebaseConfig";
import { cloudGrade, cloudModel } from "../ai/saku/SakuCloud";
import {
  GradedModule,
  offlineGrade,
  PASS_MARK,
  toWorkItem,
  validateGrade,
  WORK_COLLECTION,
  WorkGrade,
  WorkItem,
  WorkModule,
} from "../ai/saku/SakuWork";
import { ProgressService } from "./ProgressService";
import { RepService } from "./RepService";
import { XPRewardService } from "./XPRewardService";

export interface NewWork {
  module: WorkModule;
  promptId: string;
  title: string;
  promptText: string;
  userText: string;
}

const SAVE_TIMEOUT_MS = 15_000;

/** Firestore writes wait forever while offline, so give up waiting and let the caller keep the draft. */
function withTimeout<T>(p: Promise<T>, ms = SAVE_TIMEOUT_MS): Promise<T> {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error("Timed out while saving")), ms);
    p.then(resolve, reject).finally(() => clearTimeout(timer));
  });
}

/**
 * The archive of finished exercises: full text, prompt, date and grading, one document each.
 * A rep is saved before it is graded, so a failed grading never loses the work.
 */
export class WorkService {
  private reps = new RepService();
  private xp = new XPRewardService();
  private progress = new ProgressService();

  private col(uid: string, module: WorkModule) {
    return collection(db, "users", uid, WORK_COLLECTION[module]);
  }

  /** Reserves an id. Saving twice with the same id (a retry) never creates a second copy. */
  newId(uid: string, module: WorkModule): string {
    return doc(this.col(uid, module)).id;
  }

  async save(uid: string, id: string, work: NewWork): Promise<WorkItem> {
    const item: WorkItem = { ...work, id, timestamp: Date.now(), grade: null, xpAwarded: 0 };
    const { id: _id, ...data } = item;
    await withTimeout(setDoc(doc(this.col(uid, work.module), id), data));
    return item;
  }

  /**
   * Grades a saved rep on Claude, or with the offline estimate when Claude can't be reached.
   * The first grading also counts the rep: XP, streak and module progress.
   */
  async grade(uid: string, item: WorkItem, reference?: string): Promise<WorkItem> {
    const module = item.module as GradedModule;
    let grade: WorkGrade | null = null;
    try {
      const model = await cloudModel(uid);
      if (model) {
        const raw = await cloudGrade({ module, prompt: item.promptText, text: item.userText, reference, model });
        // Checked again here: an older Worker could answer with something else.
        grade = validateGrade(module, raw, item.userText);
      }
    } catch (e) {
      console.warn("[Work] cloud grading failed", e);
    }
    // A rough estimate never replaces a grade that is already there.
    if (!grade && item.grade) return item;
    return this.finish(uid, item, grade ?? offlineGrade(module, item.userText));
  }

  /** Stores a grade. The first one for a rep also records the rep itself. */
  async finish(uid: string, item: WorkItem, grade: WorkGrade): Promise<WorkItem> {
    const first = !item.grade;
    const xpAwarded = first ? this.xp.forRep(item.module, grade.total) : item.xpAwarded;
    await withTimeout(updateDoc(doc(this.col(uid, item.module), item.id), { grade: { ...grade }, xpAwarded }));
    if (first) {
      await withTimeout(
        this.reps.complete(uid, { moduleId: item.module, score: grade.total, xp: xpAwarded, tags: grade.tags, title: item.title })
      ).catch((e) => console.warn("[Work] progress not recorded", e));
    }
    // Also when an older rep is graded again, so a better judgement can open a level.
    if (grade.total >= PASS_MARK) {
      await withTimeout(this.progress.markPassed(uid, item.module, [item.promptId])).catch((e) => console.warn("[Work] pass not recorded", e));
    }
    return { ...item, grade, xpAwarded };
  }

  /** Newest first. Pass the last item's timestamp as `before` to get the next page. */
  async list(uid: string, module: WorkModule, max = 20, before?: number): Promise<WorkItem[]> {
    const snaps = await getDocs(
      query(
        this.col(uid, module),
        ...(before ? [where("timestamp", "<", before)] : []),
        orderBy("timestamp", "desc"),
        limit(max)
      )
    );
    return snaps.docs.map((d) => toWorkItem(module, d.id, d.data()));
  }
}
