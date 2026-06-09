import { db } from "../../services/FirebaseConfig";
import { addDoc, collection } from "firebase/firestore";
import { ObservationPrompt, SocialObservationSubmission } from "./SocialTypes";
import { SOCIAL_PROMPTS } from "./SocialObservationPrompts";

export class SocialService {
  getPrompts(): ObservationPrompt[] {
    return SOCIAL_PROMPTS;
  }

  async saveObservation(uid: string, submission: SocialObservationSubmission): Promise<string> {
    const ref = collection(db, "users", uid, "socialObservations");
    const docRef = await addDoc(ref, submission);
    return docRef.id;
  }
}

