import { QuizQuestion } from "../../types/DataTypes";

export interface QuizGradeResult {
  correctCount: number;
  total: number;
  scorePercent: number;
  passed: boolean;
}

export function gradeQuiz(questions: QuizQuestion[], userAnswers: (number | boolean)[]): QuizGradeResult {
  const total = questions.length;
  let correctCount = 0;
  for (let i = 0; i < questions.length; i++) {
    const q = questions[i];
    const a = userAnswers[i];
    if (q.type === "multiple_choice" && typeof a === "number" && a === q.correctAnswer) correctCount++;
    if (q.type === "true_false" && typeof a === "boolean" && a === q.correctAnswer) correctCount++;
  }
  const scorePercent = total === 0 ? 0 : Math.round((correctCount / total) * 100);
  return { correctCount, total, scorePercent, passed: scorePercent >= 70 };
}

