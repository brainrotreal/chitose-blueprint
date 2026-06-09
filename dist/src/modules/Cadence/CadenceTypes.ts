export interface CadenceExercise {
  exerciseId: string;
  title: string;
  purpose: string;
  difficulty: 1 | 2 | 3 | 4 | 5;
  script: string;
}

export interface VoiceMetrics {
  toneScore: number;
  paceScore: number;
  volumeScore: number;
}

export interface CadenceSession {
  exerciseId: string;
  timestamp: number;
  audioUri: string;
  transcript?: string;
  metrics?: VoiceMetrics;
  feedback?: string;
  xpAwarded: number;
}

