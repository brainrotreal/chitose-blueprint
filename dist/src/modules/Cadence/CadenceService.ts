import { db } from "../../services/FirebaseConfig";
import { addDoc, collection } from "firebase/firestore";
import { CadenceExercise, CadenceSession } from "./CadenceTypes";

export class CadenceService {
  getStarterExercise(): CadenceExercise {
    return {
      exerciseId: "cadence-starter-001",
      title: "Calm Authority",
      purpose: "Train steady pace and grounded tone under mild pressure.",
      difficulty: 3,
      script:
        "I will speak slowly enough to be understood, and firmly enough to be respected. My goal is clarity, not volume.",
    };
  }

  async saveSession(uid: string, session: CadenceSession): Promise<string> {
    const ref = collection(db, "users", uid, "cadenceSessions");
    const docRef = await addDoc(ref, session);
    return docRef.id;
  }
}

