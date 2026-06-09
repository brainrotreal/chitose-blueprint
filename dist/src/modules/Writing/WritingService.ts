import { db } from "../../services/FirebaseConfig";
import {
  addDoc,
  collection,
  getDocs,
  limit,
  orderBy,
  query,
} from "firebase/firestore";
import { WritingPrompt, WritingSubmission } from "./WritingTypes";

export class WritingService {
  getDefaultPrompt(): WritingPrompt {
    return {
      promptId: "starter-clarity-001",
      purpose: "Train clarity and concrete imagery.",
      difficulty: 2,
      tags: ["clarity", "imagery"],
      promptText:
        "Describe a difficult conversation you avoided (real or imagined). Write it with concrete details: what was said, what was felt, what was at stake. End with one sentence you wish you could say.",
    };
  }

  async createSubmission(uid: string, submission: WritingSubmission): Promise<string> {
    const ref = collection(db, "users", uid, "writingSubmissions");
    const docRef = await addDoc(ref, submission);
    return docRef.id;
  }

  async getRecentSubmissions(uid: string, max = 10): Promise<WritingSubmission[]> {
    const ref = collection(db, "users", uid, "writingSubmissions");
    const q = query(ref, orderBy("timestamp", "desc"), limit(max));
    const snaps = await getDocs(q);
    return snaps.docs.map((d) => d.data() as WritingSubmission);
  }
}

