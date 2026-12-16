export interface CadenceExercise {
  id: string;
  title: string;
  purpose: string;
  difficulty: 1 | 2 | 3 | 4 | 5;
  /** Each line ends in a pause. */
  lines: string[];
  /** Words per minute, pauses included. */
  pace: [number, number];
  tip: string;
}

/** One recording. The audio stays on the device. */
export interface VoiceTake {
  uri: string | null;
  durationMs: number;
  /** Loudness in dBFS (0 is the loudest possible), evenly spaced over the recording. */
  levels: number[];
  /** Background noise was taken out, of both the sound and the levels. */
  cleaned?: boolean;
}
