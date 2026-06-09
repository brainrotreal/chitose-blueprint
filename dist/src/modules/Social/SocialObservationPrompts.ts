import { ObservationPrompt } from "./SocialTypes";

export const SOCIAL_PROMPTS: ObservationPrompt[] = [
  {
    promptId: "social-starter-001",
    title: "Tension Mapping",
    scenario:
      "Two colleagues speak politely, but one keeps checking their phone and answers late. Describe: (1) plausible mood, (2) relationship dynamic, (3) evidence, (4) what you should NOT assume.",
    difficulty: 3,
    expectedSkills: ["evidence", "calibration", "nonverbal inference"],
  },
];

