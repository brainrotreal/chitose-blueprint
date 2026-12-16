import { useCallback, useEffect, useMemo, useState } from "react";
import { WorkService } from "../../services/WorkService";
import type { WorkItem, WorkModule } from "../../ai/saku/SakuWork";

/** The user's latest reps in a module, and what they say about each exercise. */
export function useExerciseLog(uid: string | undefined, module: WorkModule) {
  const work = useMemo(() => new WorkService(), []);
  const [items, setItems] = useState<WorkItem[]>([]);
  const [loaded, setLoaded] = useState(false);

  const reload = useCallback(async () => {
    if (!uid) return;
    try {
      setItems(await work.list(uid, module, 100));
    } catch (e) {
      console.warn("[Log] load failed", module, e);
    } finally {
      setLoaded(true);
    }
  }, [uid, module, work]);

  useEffect(() => {
    reload();
  }, [reload]);

  const best = useMemo(() => {
    const out: Record<string, number> = {};
    for (const i of items) if (i.grade) out[i.promptId] = Math.max(out[i.promptId] ?? 0, i.grade.total);
    return out;
  }, [items]);

  return { items, best, loaded, reload };
}

/** The exercise to offer next: one not passed yet if there is any, and of those the one done longest ago or never. */
export function nextUp<T extends { id: string }>(open: T[], items: WorkItem[], passed: ReadonlySet<string>): T {
  const doneAt = (x: T) => items.find((i) => i.promptId === x.id)?.timestamp ?? 0;
  const left = open.filter((x) => !passed.has(x.id));
  return (left.length ? left : open).reduce((a, b) => (doneAt(b) < doneAt(a) ? b : a));
}
