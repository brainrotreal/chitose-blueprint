import { ReadingMaterial, QuizQuestion } from "../../types/DataTypes";

export interface ReadingQuizAttempt {
  materialId: string;
  title: string;
  timestamp: number;
  scorePercent: number;
  passed: boolean;
  xpAwarded: number;
  questions: QuizQuestion[];
  userAnswers: (number | boolean)[];
  insightExplanation: string;
}

export interface ReadingState {
  material: ReadingMaterial;
  questions: QuizQuestion[];
}

