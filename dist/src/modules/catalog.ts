// Every lesson that ships with the app, in one shape.
// PURE: the Worker in dist/worker imports this file, so nothing here may touch Firebase or React.
import { REHEARSALS } from "../ai/saku/RehearsalScenarios";
import type { Lesson } from "../ai/saku/Lessons";
import type { ModuleId } from "../ai/saku/SakuTypes";
import { SCRIPTS } from "./Cadence/cadenceScripts";
import { DEVICES } from "./Eloquence/eloquenceDrills";
import { BOOKS } from "./Reading/bookContent";
import type { ReadingLesson } from "./Reading/ReadingTypes";
import { SCENES } from "./Social/socialScenes";
import { WRITING_PROMPTS } from "./Writing/writingPrompts";

export const WRITING_LESSONS = WRITING_PROMPTS.map((p) => ({ ...p, id: p.promptId }));
export const ELOQUENCE_LESSONS = DEVICES.flatMap((d) => d.drills.map((drill) => ({ ...drill, deviceId: d.id })));
/** One lesson per passage. Its level is the book's. */
export const READING_LESSONS: ReadingLesson[] = BOOKS.flatMap((b) =>
  b.parts.map((p) => ({ ...p, difficulty: b.difficulty, synopsis: b.synopsis, whyRead: b.whyRead }))
);

export const BUILT_IN: Record<ModuleId, Lesson[]> = {
  writing: WRITING_LESSONS,
  reading: READING_LESSONS,
  mentor: REHEARSALS,
  cadence: SCRIPTS,
  eloquence: ELOQUENCE_LESSONS,
  social: SCENES,
};
