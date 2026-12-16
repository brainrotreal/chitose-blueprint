import { QuizQuestion } from "../../types/DataTypes";

export const PASS_PERCENT = 70;

export const isCorrect = (q: QuizQuestion, answer: number | boolean | undefined) => answer === q.correctAnswer;

export function gradeQuiz(questions: QuizQuestion[], answers: (number | boolean)[]): { scorePercent: number; passed: boolean } {
  const right = questions.filter((q, i) => isCorrect(q, answers[i])).length;
  const scorePercent = questions.length ? Math.round((right / questions.length) * 100) : 0;
  return { scorePercent, passed: scorePercent >= PASS_PERCENT };
}
