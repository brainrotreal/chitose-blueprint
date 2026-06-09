import { db } from "../../services/FirebaseConfig";
import { addDoc, collection } from "firebase/firestore";
import { EloquenceExercise, EloquenceSubmission } from "./EloquenceTypes";

export class EloquenceService {
  getStarterExercise(): EloquenceExercise {
    return {
      exerciseId: "eloq-starter-001",
      exerciseType: "concision",
      difficulty: 3,
      prompt: "Rewrite this sentence to be sharper in half the words: 'I just wanted to reach out and kind of see if you might possibly be free sometime later.'",
    };
  }

  async saveSubmission(uid: string, submission: EloquenceSubmission): Promise<string> {
    const ref = collection(db, "users", uid, "eloquenceExercises");
    const docRef = await addDoc(ref, submission);
    return docRef.id;
  }
}

