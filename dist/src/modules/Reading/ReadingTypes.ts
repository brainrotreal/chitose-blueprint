import { QuizQuestion } from "../../types/DataTypes";

/** One sitting: a passage and the quiz on it. */
export interface BookPart {
  /** Stored with every quiz attempt as materialId: never reuse or rename one. */
  id: string;
  title: string;
  passage: string;
  questions: QuizQuestion[];
}

export interface Book {
  id: string;
  title: string;
  author: string;
  difficulty: 1 | 2 | 3 | 4 | 5;
  tags: string[];
  synopsis: string;
  whyRead: string;
  parts: BookPart[];
}

export interface ReadingQuizAttempt {
  bookId: string;
  /** The part's id. Attempts from older versions hold the book's id. */
  materialId: string;
  title: string;
  timestamp: number;
  scorePercent: number;
  passed: boolean;
  xpAwarded: number;
  questions: QuizQuestion[];
  userAnswers: (number | boolean)[];
}

/** A passage as Saku sees and edits it: the part together with what it takes from its book. */
export interface ReadingLesson extends BookPart {
  difficulty: Book["difficulty"];
  synopsis: string;
  whyRead: string;
}
