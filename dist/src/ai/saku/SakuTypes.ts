import type { LessonChange } from "./Lessons";

/** Same union as ModuleId in types/DataTypes. Kept here so this file stays pure and can be shared with the Worker. */
export type ModuleId = "writing" | "reading" | "mentor" | "cadence" | "eloquence" | "social";

/** Routes Saku may point the user to. Must match TabNavigator screen names. */
export type SakuRoute = "Home" | "Modules" | "Reading" | "Writing" | "Cadence" | "Eloquence" | "Social" | "Chatbot" | "Profile";
export const SAKU_ROUTES: SakuRoute[] = ["Home", "Modules", "Reading", "Writing", "Cadence", "Eloquence", "Social", "Chatbot", "Profile"];

export const MODULE_IDS: ModuleId[] = ["writing", "reading", "mentor", "cadence", "eloquence", "social"];
/** The screen each module opens on. */
export const MODULE_ROUTE: Record<ModuleId, SakuRoute> = {
  writing: "Writing",
  reading: "Reading",
  mentor: "Chatbot",
  cadence: "Cadence",
  eloquence: "Eloquence",
  social: "Social",
};

export type SakuMemoryKind = "fact" | "goal" | "preference" | "pattern" | "commitment" | "event";
export const SAKU_MEMORY_KINDS: SakuMemoryKind[] = ["fact", "goal", "preference", "pattern", "commitment", "event"];

/** One distilled thing Saku knows. Stored at users/{uid}/sakuMemories/{id}. User can view and delete. */
export interface SakuMemory {
  id: string;
  text: string;
  kind: SakuMemoryKind;
  importance: 1 | 2 | 3 | 4 | 5;
  source: "chat" | "activity" | "user" | "saku";
  createdAt: number;
  lastSeenAt: number;
  hits: number;
}

/** Something Saku decided to do later. Stored at users/{uid}/sakuIntents/{id}. */
export interface SakuIntent {
  id: string;
  kind: "follow_up" | "check_in" | "challenge";
  message: string;
  reason: string;
  dueAt: number;
  route?: SakuRoute;
  status: "pending" | "delivered" | "dismissed" | "done";
  createdAt: number;
}

/** A proactive message Saku chose to send without being asked. */
export interface SakuNudge {
  id: string;
  kind: ImpulseKind;
  text: string;
  route?: SakuRoute;
  actionLabel?: string;
  createdAt: number;
  intentId?: string;
}

export type ImpulseKind =
  | "due_intent"
  | "streak_at_risk"
  | "comeback"
  | "repeat_failure"
  | "momentum"
  | "stale_goal"
  | "weakness_drill"
  | "morning_plan"
  | "evening_review";

/** Saku's own bookkeeping. users/{uid}/sakuState/main */
export interface SakuState {
  lastImpulseAt: number;
  lastImpulseByKind: Partial<Record<ImpulseKind, number>>;
  pendingNudge: SakuNudge | null;
  /** 0..1, how readily Saku acts. Raised when the user engages with nudges, lowered when they dismiss them. */
  impulsiveness: number;
  updatedAt: number;
  /** Minutes from new Date().getTimezoneOffset(), so the cloud sweep knows the user's local hour. */
  tzOffsetMin?: number;
  /** Expo push token. Set when the user allows notifications. */
  pushToken?: string | null;
  /** True while pushToken is valid; the cloud sweep only visits these users. */
  pushEnabled?: boolean;
}

/** Actions Saku may take from a chat turn. All are validated before they touch Firestore. */
export type SakuAction =
  | { type: "remember"; text: string; kind: SakuMemoryKind; importance: number }
  | { type: "forget"; memoryId: string }
  | { type: "schedule_follow_up"; message: string; reason: string; inHours?: number; when?: string; route?: SakuRoute }
  | { type: "set_directive"; title: string; directive: string; moduleId?: ModuleId }
  | { type: "suggest_route"; route: SakuRoute; label: string };

export interface SakuTurnResult {
  reply: string;
  actions: SakuAction[];
  /** Buttons to render under the reply, derived from suggest_route actions. */
  links: { route: SakuRoute; label: string }[];
  usedModel: boolean;
  /** How many times Saku opened the user's saved work to answer. */
  looked: number;
  /** Lessons Saku made or edited while answering. Already saved. */
  changed: LessonChange[];
}

export type SakuEvent =
  | { type: "app_open" }
  | { type: "app_foreground" }
  | { type: "tick" }
  | { type: "activity"; moduleId: ModuleId; passed: boolean; score: number; detail?: string }
  | { type: "chat"; text: string };
