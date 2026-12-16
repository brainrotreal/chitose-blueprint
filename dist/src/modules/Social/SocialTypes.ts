export interface SocialScene {
  id: string;
  title: string;
  difficulty: 1 | 2 | 3 | 4 | 5;
  scene: string;
  /** What the scene really shows. */
  signals: string[];
  /** Explanations that all fit. */
  readings: string[];
  /** The tempting conclusion that the scene doesn't support. */
  trap: string;
  /** A small thing to do or ask that would tell you more. */
  test: string;
}
