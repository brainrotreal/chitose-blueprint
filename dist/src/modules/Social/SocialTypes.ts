export interface ObservationPrompt {
  promptId: string;
  title: string;
  scenario: string;
  difficulty: 1 | 2 | 3 | 4 | 5;
  expectedSkills: string[];
}

export interface SocialObservationSubmission {
  promptId: string;
  timestamp: number;
  userHypothesis: string;
  evidenceCited: string;
  score: number;
  feedback: string;
  xpAwarded: number;
}

