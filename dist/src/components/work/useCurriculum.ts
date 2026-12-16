import { useEffect, useMemo, useState } from "react";
import { Lesson, levelState, mergeLessons, StoredLesson } from "../../ai/saku/Lessons";
import { PASS_MARK } from "../../ai/saku/SakuWork";
import { LessonService } from "../../services/LessonService";
import { ProgressService } from "../../services/ProgressService";
import type { ModuleId } from "../../types/DataTypes";

/**
 * A module's lessons as this user should see them: the built-in ones with Saku's changes and additions,
 * up to the level they have reached. `builtIn` must be a constant.
 *
 * @param best Best score per lesson id, from the user's saved work.
 * @param loaded Whether `best` has arrived.
 */
export function useCurriculum<T extends Lesson>(
  uid: string | undefined,
  module: ModuleId,
  builtIn: T[],
  best: Record<string, number>,
  loaded: boolean,
  passMark = PASS_MARK
) {
  const progress = useMemo(() => new ProgressService(), []);
  const lessons = useMemo(() => new LessonService(), []);
  const [recorded, setRecorded] = useState<string[] | null>(null);
  const [stored, setStored] = useState<StoredLesson[]>([]);

  useEffect(() => {
    setRecorded(null);
    setStored([]);
    if (!uid) return;
    const stopProgress = progress.watchPassed(uid, module, setRecorded, (e) => {
      console.warn("[Lessons] progress unavailable", module, e);
      setRecorded((old) => old ?? []);
    });
    // Without Saku's changes the module still works, with its own lessons.
    const stopLessons = lessons.watch(uid, module, setStored, (e) => console.warn("[Lessons] Saku's lessons unavailable", module, e));
    return () => {
      stopProgress();
      stopLessons();
    };
  }, [uid, module, progress, lessons]);

  const passed = useMemo(
    () => new Set([...(recorded ?? []), ...Object.keys(best).filter((id) => best[id] >= passMark)]),
    [recorded, best, passMark]
  );

  // Passes from before they were recorded on their own: store them, so Saku knows about them too.
  useEffect(() => {
    if (!uid || !recorded) return;
    const missing = [...passed].filter((id) => !recorded.includes(id));
    if (missing.length) progress.markPassed(uid, module, missing).catch((e) => console.warn("[Lessons] passes not recorded", e));
  }, [uid, module, recorded, passed, progress]);

  const all = useMemo(() => mergeLessons(builtIn, stored), [builtIn, stored]);
  const levels = useMemo(() => levelState(builtIn, passed), [builtIn, passed]);
  const open = useMemo(() => all.filter((l) => l.difficulty <= levels.unlocked), [all, levels]);

  return {
    /** The lessons the user may see. Never empty. */
    open,
    /** Every lesson, hidden ones included. Not for showing. */
    all,
    levels,
    passed,
    /** Saku's changes to lessons the user may see. */
    changes: stored.filter((s) => open.some((l) => l.id === s.lesson.id)),
    ready: !!uid && loaded && recorded !== null,
  };
}
