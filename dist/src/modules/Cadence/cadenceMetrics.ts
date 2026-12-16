// Measures a recording from its loudness over time. Pure: no audio APIs, no React.
// It only claims what loudness can show: pace, pauses, evenness and whether the ending fades.
import type { WorkGrade } from "../../ai/saku/SakuWork";
import type { CadenceExercise, VoiceTake } from "./CadenceTypes";
import { wordsIn } from "./cadenceScripts";

export interface CadenceMeasure {
  seconds: number;
  wordsPerMinute: number;
  /** Pauses long enough to be heard as one. */
  pauses: number;
  /** Typical swing in loudness while speaking, in dB. */
  swingDb: number;
  /** How much quieter the last part is than the rest, in dB. */
  fadeDb: number;
}

const PAUSE_MS = 350;
const MIN_RANGE_DB = 12;
/** Nothing louder than this in a whole take means the microphone is muted or the wrong one is in use. */
export const DEAD_MIC_DB = -80;
/** A headset that cuts its own noise drops to total silence between words. Anything this far below the voice is just "quiet". */
const DEEPEST_FLOOR_DB = 40;
/** Outside this pace the script can't have been read in full. */
const POSSIBLE_WPM: [number, number] = [45, 260];

const mean = (a: number[]) => a.reduce((x, y) => x + y, 0) / a.length;
const at = (sorted: number[], q: number) => sorted[Math.min(sorted.length - 1, Math.floor(q * sorted.length))];

/** Returns the measurements, or a sentence telling the user why the take can't be used. */
export function measure(take: VoiceTake, words: number): CadenceMeasure | string {
  const levels = take.levels.map((l) => (Number.isFinite(l) ? Math.max(-90, Math.min(0, l)) : -90));
  if (take.durationMs < 3000 || levels.length < 20) return "That was too short to measure. Read the whole script.";
  const frameMs = take.durationMs / levels.length;

  const sorted = [...levels].sort((a, b) => a - b);
  const loud = at(sorted, 0.95);
  // Only the difference between voice and room counts. How loud the voice arrives depends on the device's input volume.
  if (loud < DEAD_MIC_DB) return "No sound reached me. Check that the microphone isn't muted and that the right one is chosen, then record again.";
  const floor = Math.max(at(sorted, 0.05), loud - DEEPEST_FLOOR_DB);
  if (loud - floor < MIN_RANGE_DB) {
    return "I couldn't tell your voice from the background. Move closer to the microphone, or find a quieter room.";
  }
  const threshold = floor + (loud - floor) * 0.4;
  const spoken = levels.map((l) => l > threshold);
  const first = spoken.indexOf(true);
  const last = spoken.lastIndexOf(true);
  const seconds = ((last - first + 1) * frameMs) / 1000;
  const wordsPerMinute = Math.round(words / (seconds / 60));
  if (wordsPerMinute > POSSIBLE_WPM[1]) return "That was faster than the whole script can be read. Read every line, then stop.";
  if (wordsPerMinute < POSSIBLE_WPM[0]) return "That took far longer than the script. Read it through once without stopping to restart.";

  let pauses = 0;
  let quiet = 0;
  for (let i = first; i <= last; i++) {
    if (!spoken[i]) quiet++;
    else {
      if (quiet * frameMs >= PAUSE_MS) pauses++;
      quiet = 0;
    }
  }

  const voice = levels.slice(first, last + 1).filter((l) => l > threshold);
  const average = mean(voice);
  const swingDb = Math.sqrt(mean(voice.map((l) => (l - average) ** 2)));
  const cut = Math.floor(voice.length * 0.8);
  const fadeDb = mean(voice.slice(0, cut)) - mean(voice.slice(cut));
  const round = (n: number) => Math.round(n * 10) / 10;
  return { seconds: round(seconds), wordsPerMinute, pauses, swingDb: round(swingDb), fadeDb: round(fadeDb) };
}

const score = (distance: number, allowed: number) => Math.round(100 * Math.max(0, 1 - distance / allowed));

export function gradeTake(x: CadenceExercise, m: CadenceMeasure): WorkGrade {
  const [slow, fast] = x.pace;
  const wanted = x.lines.length - 1;
  const offPace = Math.max(slow - m.wordsPerMinute, m.wordsPerMinute - fast, 0);
  const scores = {
    Pace: score(offPace, 70),
    // Missing pauses cost more than extra ones.
    Pauses: score(m.pauses < wanted ? wanted - m.pauses : (m.pauses - wanted) / 2, wanted + 1),
    Steadiness: score(Math.max(0, m.swingDb - 4.5), 9),
    Finish: score(Math.max(0, m.fadeDb - 1.5), 8),
  };
  const total = Math.round(mean(Object.values(scores)));

  const strengths: string[] = [];
  const weaknesses: string[] = [];
  const tags: string[] = [];
  const judge = (ok: boolean, good: string, bad: string, tag: string) => {
    if (ok) strengths.push(good);
    else {
      weaknesses.push(bad);
      tags.push(tag);
    }
  };
  const tooFast = m.wordsPerMinute > fast;
  judge(
    offPace === 0,
    `${m.wordsPerMinute} words a minute, right where this script wants you.`,
    `${m.wordsPerMinute} words a minute. This script sits between ${slow} and ${fast}, so ${tooFast ? "slow down" : "let it move"}.`,
    tooFast ? "rushing" : "dragging"
  );
  judge(
    scores.Pauses >= 70,
    `You gave the lines room: ${m.pauses} clear pause${m.pauses === 1 ? "" : "s"}.`,
    m.pauses < wanted
      ? `I heard ${m.pauses} clear pause${m.pauses === 1 ? "" : "s"} and the script has ${wanted}. Stop at the end of each line.`
      : `${m.pauses} pauses is more than the ${wanted} line breaks. Carry each line through to its end.`,
    m.pauses < wanted ? "missing pauses" : "choppy delivery"
  );
  judge(
    scores.Steadiness >= 70,
    "Your volume stayed even.",
    "Your volume jumped around. Aim for one level, and let pauses carry the emphasis.",
    "uneven volume"
  );
  judge(
    scores.Finish >= 70,
    "You held your voice to the last line.",
    `You faded by about ${Math.round(m.fadeDb)} dB towards the end. Breathe before the last line.`,
    "fading endings"
  );

  const weakest = (Object.keys(scores) as (keyof typeof scores)[]).reduce((a, b) => (scores[b] < scores[a] ? b : a));
  const next = {
    Pace: tooFast ? "Read it again and put a silent \"and one\" after every line." : "Read it again as if you were telling it to someone who is about to leave.",
    Pauses: "Mark the end of each line with a slow breath in through the nose.",
    Steadiness: "Read it once at half volume, then again at that same steadiness but louder.",
    Finish: "Start with the last line three times, then read the whole script.",
  }[weakest];

  return {
    scores,
    total,
    summary: weaknesses.length ? weaknesses[0] : "Controlled from the first word to the last. Try a harder script.",
    strengths,
    weaknesses: weaknesses.slice(1),
    tags: tags.slice(0, 3),
    original: "",
    rewrite: "",
    next: total >= 90 ? "Take a harder script, or read this one without looking at the page." : next,
    gradedBy: "recording",
  };
}

/** What gets saved as the user's work, so Saku can refer to it later. */
export const describeTake = (x: CadenceExercise, m: CadenceMeasure) =>
  `Read aloud: ${wordsIn(x)} words in ${m.seconds} seconds (${m.wordsPerMinute} words a minute, target ${x.pace[0]} to ${x.pace[1]}). ` +
  `${m.pauses} clear pauses for ${x.lines.length - 1} line breaks. Volume varied by ${m.swingDb} dB and ended ${
    m.fadeDb > 0 ? `${m.fadeDb} dB quieter` : `${-m.fadeDb} dB louder`
  } than it began.`;
