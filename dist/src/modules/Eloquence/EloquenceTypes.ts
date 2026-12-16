export interface EloquenceDrill {
  id: string;
  title: string;
  difficulty: 1 | 2 | 3 | 4 | 5;
  prompt: string;
  /** One good answer, shown after the user's own is graded. */
  model: string;
}

export interface RhetoricDevice {
  id: string;
  name: string;
  what: string;
  example: string;
  drills: EloquenceDrill[];
}
