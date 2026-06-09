export type RhetoricDevice =
  | "metaphor"
  | "analogy"
  | "alliteration"
  | "anaphora"
  | "concision"
  | "reframing"
  | "elegant_disagreement"
  | "persuasion";

export interface EloquenceExercise {
  exerciseId: string;
  exerciseType: RhetoricDevice;
  prompt: string;
  difficulty: 1 | 2 | 3 | 4 | 5;
}

export interface EloquenceSubmission {
  exerciseId: string;
  exerciseType: RhetoricDevice;
  prompt: string;
  userAnswer: string;
  score: number;
  feedback: string;
  xpAwarded: number;
  timestamp: number;
}

