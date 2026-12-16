import { ModuleId } from "../types/DataTypes";

export interface ModuleCardSpec {
  id: ModuleId;
  title: string;
  description: string;
  difficulty: 1 | 2 | 3 | 4 | 5;
}

/** The screen each module opens on is MODULE_ROUTE in ai/saku/SakuTypes. */
export const MODULES: ModuleCardSpec[] = [
  {
    id: "writing",
    title: "Writing Mastery",
    description: "Clarity, vividness, persuasion, and elegant precision.",
    difficulty: 3,
  },
  {
    id: "reading",
    title: "Reading Quests",
    description: "Comprehension, inference, extraction, and insight.",
    difficulty: 2,
  },
  {
    id: "mentor",
    title: "Saku Mentor",
    description: "Talk it through, or rehearse the conversation before you have it.",
    difficulty: 3,
  },
  {
    id: "cadence",
    title: "Cadence Voice Training",
    description: "Pace, pauses, steadiness, and a strong finish.",
    difficulty: 4,
  },
  {
    id: "eloquence",
    title: "Eloquence Drills",
    description: "Rhetorical devices, concision, reframing, disagreement.",
    difficulty: 4,
  },
  {
    id: "social",
    title: "Social Observation",
    description: "Reading the room, evidence-based inference, calibration.",
    difficulty: 4,
  },
];
