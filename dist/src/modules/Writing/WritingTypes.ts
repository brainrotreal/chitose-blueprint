export interface WritingPrompt {
  promptId: string;
  title: string;
  promptText: string;
  purpose: string;
  difficulty: 1 | 2 | 3 | 4 | 5;
}
