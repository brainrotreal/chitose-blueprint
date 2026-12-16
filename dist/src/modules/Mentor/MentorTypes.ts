export interface ChatMessage {
  role: "user" | "saku";
  text: string;
  timestamp: number;
  /** Saku sent this on its own, not as a reply. */
  unprompted?: boolean;
  /** One-tap buttons Saku attached (route names in the tab navigator). */
  links?: { route: string; label: string }[];
}

export interface ChatSession {
  sessionId: string;
  createdAt: number;
  updatedAt: number;
}

export interface MentorResponse {
  visibleMessage: string;
  links?: { route: string; label: string }[];
  /** How many times Saku opened past work to answer. */
  looked?: number;
  /** Lessons Saku made or edited to answer. */
  changed?: import("../../ai/saku/Lessons").LessonChange[];
  /** What Saku decided to do this turn (already applied). */
  actions?: import("../../ai/saku/SakuTypes").SakuAction[];
}

