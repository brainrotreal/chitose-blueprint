export interface WritingPrompt {
  promptId: string;
  promptText: string;
  purpose: string;
  difficulty: 1 | 2 | 3 | 4 | 5;
  tags: string[];
}

export interface WritingCriteriaScores {
  vividness: number;
  eloquence: number;
  clarity: number;
  precision: number;
  rhetoricalStrength: number;
}

export interface WritingFeedback {
  summary: string;
  strengths: string[];
  weaknesses: string[];
  nextExerciseSuggestion: string;
}

export interface WritingSubmission {
  promptId: string;
  timestamp: number;
  promptText: string;
  userText: string;
  criteriaScores: WritingCriteriaScores;
  totalGrade: number;
  xpAwarded: number;
  feedback: WritingFeedback;
  detectedWeaknesses: string[];
  suggestedNextExercise: string;
}

