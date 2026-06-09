import { db } from "../../services/FirebaseConfig";
import { addDoc, collection } from "firebase/firestore";
import { ReadingMaterial, QuizQuestion } from "../../types/DataTypes";
import { ReadingQuizAttempt } from "./ReadingTypes";

export class ReadingService {
  getStarterMaterial(): ReadingMaterial {
    return {
      id: "starter-001",
      title: "Operational Composure",
      author: "Saku Notes (Mock)",
      difficulty: 2,
      tags: ["composure", "discipline"],
      passage:
        "Composure is not suppression. It is the ability to choose your next action while feeling pressure. The test is simple: when your body wants to flee, can you still perform one clean, honest step?",
    };
  }

  getStarterQuestions(): QuizQuestion[] {
    return [
      {
        questionId: 1,
        type: "multiple_choice",
        text: "What is composure defined as in the passage?",
        options: [
          "Suppressing emotion so you feel nothing",
          "Choosing your next action under pressure",
          "Avoiding pressure entirely",
          "Acting quickly without thinking",
        ],
        correctAnswer: 1,
        insightExplanation:
          "The passage explicitly defines composure as choice under pressure, not suppression.",
      },
      {
        questionId: 2,
        type: "true_false",
        text: "The passage says the test of composure is whether you can perform one clean step even when you want to flee.",
        correctAnswer: true,
        insightExplanation: "That is the closing sentence of the passage.",
      },
    ];
  }

  async saveQuizAttempt(uid: string, attempt: ReadingQuizAttempt): Promise<string> {
    const ref = collection(db, "users", uid, "readingQuizzes");
    const docRef = await addDoc(ref, attempt);
    return docRef.id;
  }
}

