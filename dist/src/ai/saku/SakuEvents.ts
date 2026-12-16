import type { SakuEvent } from "./SakuTypes";

type Listener = (event: SakuEvent) => void;

const listeners = new Set<Listener>();

/** Tiny in-app event bus so modules can tell Saku what just happened without importing the runtime. */
export const SakuEvents = {
  emit(event: SakuEvent) {
    listeners.forEach((l) => {
      try {
        l(event);
      } catch (e) {
        console.warn("[Saku] listener failed", e);
      }
    });
  },
  subscribe(listener: Listener): () => void {
    listeners.add(listener);
    return () => listeners.delete(listener);
  },
};
