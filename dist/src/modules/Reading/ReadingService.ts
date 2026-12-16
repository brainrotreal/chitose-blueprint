import { db } from "../../services/FirebaseConfig";
import { collection, doc, getDocs, limit, orderBy, query, setDoc } from "firebase/firestore";
import { SettingsService } from "../../services/SettingsService";
import { BOOKS } from "./bookContent";
import { Book, BookPart, ReadingLesson, ReadingQuizAttempt } from "./ReadingTypes";

export const minutesToRead = (part: BookPart) => Math.max(1, Math.round(part.passage.split(/\s+/).length / 180));

export const SAKU_AUTHOR = "Written by Saku";

/** Puts passages back into their books. One that Saku made stands on its own. */
export function shelve(lessons: ReadingLesson[]): Book[] {
  const byId = new Map(lessons.map((l) => [l.id, l]));
  const books = BOOKS.map((b) => {
    const parts = b.parts.flatMap((p) => byId.get(p.id) ?? []);
    return {
      ...b,
      parts,
      synopsis: parts.find((p) => p.synopsis !== b.synopsis)?.synopsis ?? b.synopsis,
      whyRead: parts.find((p) => p.whyRead !== b.whyRead)?.whyRead ?? b.whyRead,
    };
  }).filter((b) => b.parts.length);
  const shipped = new Set(BOOKS.flatMap((b) => b.parts.map((p) => p.id)));
  const made = lessons.filter((l) => !shipped.has(l.id)).map((l) => ({ ...l, author: SAKU_AUTHOR, tags: [], parts: [l] }));
  return [...books, ...made];
}

export class ReadingService {
  private settings = new SettingsService();

  async getCurrentBookId(uid: string): Promise<string | undefined> {
    return (await this.settings.getSettings(uid)).currentBookId;
  }

  setCurrentBookId(uid: string, bookId: string): Promise<void> {
    return this.settings.updateSettings(uid, { currentBookId: bookId });
  }

  newAttemptId(uid: string): string {
    return doc(collection(db, "users", uid, "readingQuizzes")).id;
  }

  async saveQuizAttempt(uid: string, id: string, attempt: ReadingQuizAttempt): Promise<void> {
    await setDoc(doc(db, "users", uid, "readingQuizzes", id), attempt);
  }

  /** Best score per part, from the latest attempts. */
  async getBestScores(uid: string): Promise<Record<string, number>> {
    const snaps = await getDocs(query(collection(db, "users", uid, "readingQuizzes"), orderBy("timestamp", "desc"), limit(200)));
    const best: Record<string, number> = {};
    for (const d of snaps.docs) {
      const a = d.data() as ReadingQuizAttempt;
      best[a.materialId] = Math.max(best[a.materialId] ?? 0, a.scorePercent);
    }
    return best;
  }
}
