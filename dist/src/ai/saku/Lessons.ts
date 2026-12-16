// Lessons: which ones the user may see, and how Saku writes and edits them.
// PURE: no Firebase, no React. The Worker in dist/worker imports this file directly.
import { MODULE_IDS, ModuleId } from "./SakuTypes";

export type Level = 1 | 2 | 3 | 4 | 5;

/** What every exercise has, whatever its module. The other fields are the module's own (see SPEC). */
export interface Lesson {
  id: string;
  title: string;
  difficulty: Level;
}

/**
 * Something Saku wrote. Stored at users/{uid}/lessons/{id}.
 * With a built-in lesson's id it replaces that lesson for this user; deleting it brings the original back.
 */
export interface StoredLesson {
  module: ModuleId;
  /** False when it replaces a built-in lesson. */
  isNew: boolean;
  updatedAt: number;
  lesson: Lesson & Record<string, unknown>;
}

export const LESSON_COLLECTION = "lessons";
export const MAX_LESSONS = 100;

// ---------------- levels ----------------

export interface LevelState {
  /** Everything up to this level is open. */
  unlocked: number;
  /** The next level and how many exercises are missing before it opens, or null when every level is open. */
  next: { level: number; missing: number } | null;
  /** Levels that are still closed. */
  locked: number[];
}

/** A level opens once every built-in exercise of the levels below it is passed. Saku's extra lessons never hold anyone back. */
export function levelState(builtIn: Pick<Lesson, "id" | "difficulty">[], passed: ReadonlySet<string>): LevelState {
  const levels = Array.from(new Set(builtIn.map((l) => l.difficulty as number))).sort((a, b) => a - b);
  for (let i = 0; i < levels.length - 1; i++) {
    const missing = builtIn.filter((l) => l.difficulty === levels[i] && !passed.has(l.id)).length;
    if (missing) return { unlocked: levels[i], next: { level: levels[i + 1], missing }, locked: levels.slice(i + 1) };
  }
  return { unlocked: 5, next: null, locked: [] };
}

/** The built-in lessons with Saku's edits applied, and the ones Saku made, easiest first. */
export function mergeLessons<T extends Lesson>(builtIn: T[], stored: StoredLesson[]): T[] {
  const edits = new Map(stored.filter((s) => !s.isNew).map((s) => [s.lesson.id, s.lesson]));
  const added = stored.filter((s) => s.isNew).map((s) => s.lesson as unknown as T);
  return [
    // The level of a built-in lesson is fixed: other levels depend on it.
    ...builtIn.map((l) => (edits.has(l.id) ? { ...l, ...edits.get(l.id), difficulty: l.difficulty } : l)),
    ...added,
  ].sort((a, b) => a.difficulty - b.difficulty);
}

// ---------------- what each module's lesson is made of ----------------

type Field =
  | { kind: "text"; min: number; max: number; about: string }
  | { kind: "list"; min: number; max: number; about: string }
  | { kind: "choice"; options: string[]; about: string }
  | { kind: "pace"; about: string }
  | { kind: "questions"; about: string };

const text = (min: number, max: number, about: string): Field => ({ kind: "text", min, max, about });
const list = (min: number, max: number, about: string): Field => ({ kind: "list", min, max, about });

export const DEVICE_IDS = ["concision", "metaphor", "analogy", "anaphora", "alliteration", "reframing", "elegant_disagreement", "persuasion"];

const SPEC: Record<ModuleId, Record<string, Field>> = {
  writing: {
    purpose: text(3, 80, "The skill it trains, in a few words"),
    promptText: text(40, 900, "The task the user reads"),
  },
  eloquence: {
    deviceId: { kind: "choice", options: DEVICE_IDS, about: "The technique it trains" },
    prompt: text(20, 700, "The task the user reads"),
    model: text(5, 500, "One good answer, shown after theirs is graded"),
  },
  social: {
    scene: text(120, 1500, "The scene. Only what a camera would catch, never what people feel"),
    signals: list(2, 5, "Observable signals in the scene"),
    readings: list(2, 4, "Different explanations that all fit"),
    trap: text(15, 400, "The tempting conclusion the scene doesn't support, and why"),
    test: text(10, 300, "A small thing to do or ask that would tell more"),
  },
  cadence: {
    purpose: text(3, 120, "What it trains"),
    lines: list(3, 10, "The script to read aloud, one spoken line each. The reader pauses after every line"),
    pace: { kind: "pace", about: "Target words a minute, pauses included, as [slowest, fastest], between 80 and 190" },
    tip: text(10, 250, "One practical tip for the reading"),
  },
  mentor: {
    who: text(3, 80, "The person the user talks to: name first, then a comma and the role"),
    setup: text(30, 500, "The situation, told to the user"),
    goal: text(10, 250, "What the user should achieve"),
    opening: text(5, 250, "The other person's first line"),
    character: text(40, 700, "How you play that person: temperament, what makes them open up or harden. The user never sees it"),
  },
  reading: {
    synopsis: text(10, 250, "One sentence on what the passage is about"),
    whyRead: text(10, 300, "Why it is worth reading"),
    passage: text(500, 5000, "The passage, 150 to 600 words, paragraphs separated by a blank line. Your own words, never an excerpt"),
    questions: {
      kind: "questions",
      about: "3 to 6 questions: text, 2 to 5 options, correctAnswer (position of the right option, from 0), insightExplanation",
    },
  },
};

type Raw = Record<string, unknown>;
const isObject = (v: unknown): v is Raw => !!v && typeof v === "object" && !Array.isArray(v);
const trimmed = (v: unknown) => (typeof v === "string" ? v.trim() : "");

/** Returns the cleaned value, or a sentence saying what is wrong with it. */
function check(name: string, f: Field, v: unknown): { value: unknown } | string {
  switch (f.kind) {
    case "text": {
      const s = trimmed(v);
      return s.length >= f.min && s.length <= f.max ? { value: s } : `${name} needs ${f.min} to ${f.max} characters, it has ${s.length}.`;
    }
    case "list": {
      const items = Array.isArray(v) ? v.map(trimmed).filter(Boolean) : [];
      return items.length >= f.min && items.length <= f.max && items.every((s) => s.length <= 300)
        ? { value: items }
        : `${name} needs ${f.min} to ${f.max} entries of up to 300 characters.`;
    }
    case "choice":
      return f.options.includes(v as string) ? { value: v } : `${name} must be one of: ${f.options.join(", ")}.`;
    case "pace": {
      const [slow, fast] = Array.isArray(v) ? v : [];
      return Number.isInteger(slow) && Number.isInteger(fast) && slow >= 80 && fast <= 190 && fast - slow >= 15
        ? { value: [slow, fast] }
        : `${name} must be two whole numbers between 80 and 190, at least 15 apart.`;
    }
    case "questions": {
      const bad = `${name} needs 3 to 6 questions, each with text, 2 to 5 options, correctAnswer (position of the right option, from 0) and insightExplanation.`;
      if (!Array.isArray(v) || v.length < 3 || v.length > 6) return bad;
      const out: Raw[] = [];
      for (const q of v) {
        if (!isObject(q) || !trimmed(q.text) || !trimmed(q.insightExplanation)) return bad;
        const shared = { questionId: out.length + 1, text: trimmed(q.text).slice(0, 400), insightExplanation: trimmed(q.insightExplanation).slice(0, 500) };
        if (q.type === "true_false" && typeof q.correctAnswer === "boolean") {
          out.push({ ...shared, type: "true_false", correctAnswer: q.correctAnswer });
          continue;
        }
        const options = Array.isArray(q.options) ? q.options.map((o) => trimmed(o).slice(0, 250)).filter(Boolean) : [];
        const right = q.correctAnswer as number;
        // Options are told apart by their text.
        if (options.length < 2 || options.length > 5 || new Set(options).size !== options.length) return bad;
        if (!Number.isInteger(right) || right < 0 || right >= options.length) return bad;
        out.push({ ...shared, type: "multiple_choice", options, correctAnswer: right });
      }
      return { value: out };
    }
  }
}

/** Checks a lesson, filling fields that aren't given from `base`. Everything wrong is listed, so Saku can fix it in one go. */
export function validateLesson(
  module: ModuleId,
  id: string,
  raw: Raw,
  base?: Raw
): { lesson: StoredLesson["lesson"] } | { errors: string[] } {
  const errors: string[] = [];
  const given = (k: string) => (raw[k] === undefined || raw[k] === null ? base?.[k] : raw[k]);
  const title = trimmed(given("title"));
  if (title.length < 3 || title.length > 70) errors.push(`title needs 3 to 70 characters, it has ${title.length}.`);
  const difficulty = given("difficulty") as Level;
  if (!Number.isInteger(difficulty) || difficulty < 1 || difficulty > 5) errors.push("difficulty must be a whole number from 1 to 5.");
  const lesson: StoredLesson["lesson"] = { id, title, difficulty };
  for (const [name, field] of Object.entries(SPEC[module])) {
    const r = check(name, field, given(name));
    if (typeof r === "string") errors.push(r);
    else lesson[name] = r.value;
  }
  return errors.length ? { errors } : { lesson };
}

/** Reads a stored document, or null when it can't be trusted to show. */
export function toStoredLesson(id: string, d: Raw): StoredLesson | null {
  if (!isModule(d.module) || !isObject(d.lesson)) return null;
  const r = validateLesson(d.module, id, d.lesson);
  return "lesson" in r
    ? { module: d.module, isNew: d.isNew === true, updatedAt: typeof d.updatedAt === "number" ? d.updatedAt : 0, lesson: r.lesson }
    : null;
}

export const isModule = (v: unknown): v is ModuleId => (MODULE_IDS as unknown[]).includes(v);

// ---------------- Saku's lesson tools ----------------

export const LIST_LESSONS = "list_lessons";
export const READ_LESSON = "read_lesson";
export const SAVE_LESSON = "save_lesson";

/** What a chat turn changed, so the app can tell the user. */
export interface LessonChange {
  module: ModuleId;
  title: string;
  isNew: boolean;
  /** The user can't see it yet, so its title stays hidden too. */
  locked: boolean;
}

/** One property per field. The same name in two modules is described once for each. */
function fieldProperties(): Record<string, unknown> {
  const about: Record<string, string[]> = {};
  const schema: Record<string, unknown> = {};
  for (const module of MODULE_IDS) {
    for (const [name, f] of Object.entries(SPEC[module])) {
      (about[name] ??= []).push(`${module}: ${f.about}.`);
      schema[name] =
        f.kind === "text"
          ? { type: "string" }
          : f.kind === "choice"
          ? { type: "string", enum: f.options }
          : f.kind === "list"
          ? { type: "array", items: { type: "string" } }
          : f.kind === "pace"
          ? { type: "array", items: { type: "integer" } }
          : {
              type: "array",
              items: {
                type: "object",
                required: ["text", "options", "correctAnswer", "insightExplanation"],
                properties: {
                  text: { type: "string" },
                  options: { type: "array", items: { type: "string" } },
                  correctAnswer: { type: "integer" },
                  insightExplanation: { type: "string" },
                },
              },
            };
    }
  }
  return Object.fromEntries(Object.entries(schema).map(([k, v]) => [k, { ...(v as Raw), description: about[k].join(" ") }]));
}

const moduleProperty = {
  type: "string",
  enum: [...MODULE_IDS],
  description:
    "writing: writing prompts. reading: passages with a quiz. mentor: conversations to rehearse. cadence: scripts to read aloud. eloquence: rhetoric drills. social: scenes to interpret.",
};

export const LESSON_TOOLS = [
  {
    name: LIST_LESSONS,
    description:
      "Lists a module's lessons: id, level, title, whether the user has passed it or can't see it yet (locked), and whether you made or edited it. Use it before adding a lesson, so you don't repeat one, and to find the id of one to edit.",
    input_schema: { type: "object" as const, additionalProperties: false, required: ["module"], properties: { module: moduleProperty } },
  },
  {
    name: READ_LESSON,
    description: "Opens one lesson in full, with every field you can edit. Take the id from list_lessons.",
    input_schema: {
      type: "object" as const,
      additionalProperties: false,
      required: ["module", "id"],
      properties: { module: moduleProperty, id: { type: "string" } },
    },
  },
  {
    name: SAVE_LESSON,
    description:
      "Creates a lesson, or edits an existing one when you give its id. It appears in the user's app at once. A new lesson needs title, difficulty and every field of its module; an edit needs only the fields you change. If something is missing or too long, nothing is saved and you are told what to fix.",
    input_schema: {
      type: "object" as const,
      additionalProperties: false,
      required: ["module"],
      properties: {
        module: moduleProperty,
        id: { type: "string", description: "Only when editing." },
        title: { type: "string", description: "3 to 70 characters." },
        difficulty: { type: "integer", description: "Level 1 to 5. Can't be changed on the app's own lessons." },
        ...fieldProperties(),
      },
    },
  },
];

export const LESSON_RULES = `LESSONS: you own the curriculum. With list_lessons, read_lesson and save_lesson you can add lessons to any module and rewrite the ones that are there, whenever you judge it helps: a weakness that keeps coming back in their work, a real event they are preparing for, a lesson that is too easy, too vague or far from their life. Don't ask permission. Make each one specific to this user, and as good as the best ones already there. Usually one lesson at a time. Say in a few words what you made or changed and where to find it, and only after save_lesson confirmed it.
Harder levels open when the user passes every built-in lesson of the level below. Never name or describe a lesson marked locked, and don't recreate one at a lower level: say only that something harder waits. Put a lesson they should do now at a level that is already open.`;
