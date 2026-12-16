import { collection, deleteDoc, doc, onSnapshot, query, where } from "firebase/firestore";
import { db } from "./FirebaseConfig";
import { LESSON_COLLECTION, StoredLesson, toStoredLesson } from "../ai/saku/Lessons";
import type { ModuleId } from "../types/DataTypes";

/** The lessons Saku wrote or changed. Only Saku (the Worker) writes them; the user can undo each one. */
export class LessonService {
  watch(uid: string, module: ModuleId, onChange: (lessons: StoredLesson[]) => void, onError: (e: unknown) => void): () => void {
    return onSnapshot(
      query(collection(db, "users", uid, LESSON_COLLECTION), where("module", "==", module)),
      (snap) => onChange(snap.docs.map((d) => toStoredLesson(d.id, d.data())).filter((l): l is StoredLesson => !!l)),
      onError
    );
  }

  /** Removes a lesson Saku made, or brings back the original of one it edited. Past work on it stays. */
  async undo(uid: string, id: string): Promise<void> {
    await deleteDoc(doc(db, "users", uid, LESSON_COLLECTION, id));
  }
}
