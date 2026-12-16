/** Saku's tools for reading, writing and editing lessons. The uid always comes from the verified token, never the model. */
import type { ToolResult } from "./archive";
import type { Firestore } from "./firestore";
import { BUILT_IN } from "../../src/modules/catalog";
import {
  isModule,
  LESSON_COLLECTION,
  LessonChange,
  levelState,
  LIST_LESSONS,
  MAX_LESSONS,
  mergeLessons,
  READ_LESSON,
  SAVE_LESSON,
  StoredLesson,
  toStoredLesson,
  validateLesson,
} from "../../src/ai/saku/Lessons";
import { isDocId } from "../../src/ai/saku/SakuWork";
import type { ModuleId } from "../../src/ai/saku/SakuTypes";

const pathOf = (uid: string, id: string) => `users/${uid}/${LESSON_COLLECTION}/${id}`;

/** One lesson of a module as this user has it, or null. */
export async function loadLesson(db: Firestore, uid: string, module: ModuleId, id: unknown): Promise<StoredLesson | null> {
  if (!isDocId(id)) return null;
  const [data] = await db.getAll([pathOf(uid, id)]);
  const stored = data && toStoredLesson(id, data);
  if (stored && stored.module === module) return stored;
  const original = BUILT_IN[module].find((l) => l.id === id);
  return original ? { module, isNew: false, updatedAt: 0, lesson: { ...original } } : null;
}

async function loadState(db: Firestore, uid: string, module: ModuleId) {
  const [docs, [progress]] = await Promise.all([
    db.query(`users/${uid}`, { from: [{ collectionId: LESSON_COLLECTION }], limit: MAX_LESSONS }),
    db.getAll([`users/${uid}/moduleProgress/${module}`]),
  ]);
  const passed = new Set((Array.isArray(progress?.passed) ? progress.passed : []) as string[]);
  return {
    total: docs.length,
    stored: docs.flatMap((d) => toStoredLesson(d.id, d.data) ?? []).filter((l) => l.module === module),
    passed,
    unlocked: levelState(BUILT_IN[module], passed).unlocked,
  };
}

/** Runs one tool call. Saved lessons are added to `changes`. */
export async function runLessonTool(db: Firestore, uid: string, name: string, input: unknown, changes: LessonChange[]): Promise<ToolResult> {
  const a = (input && typeof input === "object" ? input : {}) as Record<string, unknown>;
  if (!isModule(a.module)) return { content: "Unknown module.", isError: true };
  const module = a.module;

  if (name === LIST_LESSONS) {
    const s = await loadState(db, uid, module);
    const edited = new Map(s.stored.map((l) => [l.lesson.id, l.isNew ? "made by you" : "edited by you"]));
    const rows = mergeLessons(BUILT_IN[module], s.stored).map((l) =>
      [l.id, `level ${l.difficulty}`, l.title, l.difficulty > s.unlocked ? "locked" : s.passed.has(l.id) ? "passed" : "open", edited.get(l.id) ?? "built in"].join(" | ")
    );
    return { content: [`Levels up to ${s.unlocked} are open.`, "id | level | title | state | origin", ...rows].join("\n") };
  }

  if (name === READ_LESSON) {
    const found = await loadLesson(db, uid, module, a.id);
    return found ? { content: JSON.stringify(found.lesson) } : { content: "No lesson with that id in this module.", isError: true };
  }
  if (name !== SAVE_LESSON) return { content: `Unknown tool ${name}.`, isError: true };

  const editing = a.id !== undefined && a.id !== null && a.id !== "";
  const [state, base] = await Promise.all([loadState(db, uid, module), editing ? loadLesson(db, uid, module, a.id) : null]);
  if (editing && !base) return { content: "No lesson with that id in this module. Leave id out to make a new one.", isError: true };
  const isStored = !!base && base.updatedAt > 0;
  if (!isStored && state.total >= MAX_LESSONS) {
    return { content: `You have already made or edited ${MAX_LESSONS} lessons, which is the limit. Edit one of those instead.`, isError: true };
  }

  const isNew = base ? base.isNew : true;
  const id = base ? base.lesson.id : `saku-${crypto.randomUUID()}`;
  const checked = validateLesson(module, id, isNew ? a : { ...a, difficulty: undefined }, base?.lesson);
  if ("errors" in checked) return { content: `Not saved. Fix this and call again:\n${checked.errors.join("\n")}`, isError: true };

  const { lesson } = checked;
  const data: StoredLesson = { module, isNew, updatedAt: Date.now(), lesson };
  await db.commit([{ path: pathOf(uid, id), mode: isStored ? "update" : "create", data: { ...data } }]);
  const locked = lesson.difficulty > state.unlocked;
  changes.push({ module, title: locked ? "" : lesson.title, isNew: !base, locked });
  return {
    content: `Saved as ${id}. ${locked ? `It is at level ${lesson.difficulty}, which the user hasn't opened yet, so they can't see it and you can't name it.` : "The user can see it now."}`,
  };
}
