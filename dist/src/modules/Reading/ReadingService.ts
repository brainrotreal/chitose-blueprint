import { db } from "../../services/FirebaseConfig";
import { collection, doc, getDocs, limit, orderBy, query, setDoc } from "firebase/firestore";
import { SettingsService } from "../../services/SettingsService";
import { BOOKS } from "./bookContent";
import { Book, BookPart, ReadingQuizAttempt } from "./ReadingTypes";

export const minutesToRead = (part: BookPart) => Math.max(1, Math.round(part.passage.split(/\s+/).length / 180));

export class ReadingService {
  private settings = new SettingsService();

  getBook(bookId: string | undefined): Book {
    return BOOKS.find((book) => book.id === bookId) ?? BOOKS[0];
  }

  async getCurrentBookId(uid: string): Promise<string> {
    return this.getBook((await this.settings.getSettings(uid)).currentBookId).id;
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
