import { ModuleId } from "../types/DataTypes";

export interface ModuleCardSpec {
  id: ModuleId;
  title: string;
  description: string;
  difficulty: 1 | 2 | 3 | 4 | 5;
  xpAvailableHint: number;
  routeName:
    | "Writing"
    | "Reading"
    | "Chatbot"
    | "Modules"
    | "Home"
    | "Profile";
  isFuture?: boolean;
}

export const MODULES: ModuleCardSpec[] = [
  {
    id: "writing",
    title: "Writing Mastery",
    description: "Clarity, vividness, persuasion, and elegant precision.",
    difficulty: 3,
    xpAvailableHint: 35,
    routeName: "Writing",
  },
  {
    id: "reading",
    title: "Reading Quests",
    description: "Comprehension, inference, extraction, and insight.",
    difficulty: 2,
    xpAvailableHint: 25,
    routeName: "Reading",
  },
  {
    id: "mentor",
    title: "Saku Mentor",
    description: "Diagnosis → plan → accountability, with memory and metrics.",
    difficulty: 3,
    xpAvailableHint: 10,
    routeName: "Chatbot",
  },
  {
    id: "cadence",
    title: "Cadence Voice Training",
    description: "Pace, tone, authority, warmth, and vocal control.",
    difficulty: 4,
    xpAvailableHint: 30,
    routeName: "Modules",
    isFuture: true,
  },
  {
    id: "eloquence",
    title: "Eloquence Drills",
    description: "Rhetorical devices, concision, reframing, disagreement.",
    difficulty: 4,
    xpAvailableHint: 35,
    routeName: "Modules",
    isFuture: true,
  },
  {
    id: "social",
    title: "Social Observation",
    description: "Reading the room, evidence-based inference, calibration.",
    difficulty: 4,
    xpAvailableHint: 30,
    routeName: "Modules",
    isFuture: true,
  },
];

