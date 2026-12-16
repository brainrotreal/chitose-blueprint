import { WritingPrompt } from "./WritingTypes";

/** Ordered roughly from easier to harder. Ids are stored with every submission: never reuse or rename one. */
export const WRITING_PROMPTS: WritingPrompt[] = [
  {
    promptId: "starter-clarity-001",
    title: "The conversation you avoided",
    purpose: "Clarity and concrete imagery",
    difficulty: 2,
    promptText:
      "Describe a difficult conversation you avoided (real or imagined). Write it with concrete details: what was said, what was felt, what was at stake. End with one sentence you wish you could say.",
  },
  {
    promptId: "place-no-adjectives",
    title: "A room without adjectives",
    purpose: "Detail through nouns and verbs",
    difficulty: 2,
    promptText:
      "Describe a room you know well without using a single adjective. Make the reader see it, and guess something true about the person who lives there.",
  },
  {
    promptId: "explain-to-child",
    title: "Explain it to a ten-year-old",
    purpose: "Clarity",
    difficulty: 2,
    promptText:
      "Pick something you understand well: a job, a game, a feeling, a machine. Explain it to a curious ten-year-old in under 150 words. No jargon, one comparison they would recognise.",
  },
  {
    promptId: "small-moment",
    title: "Ten seconds",
    purpose: "Vivid, slowed-down detail",
    difficulty: 2,
    promptText:
      "Choose ten seconds from this week that nobody else noticed. Stretch them over a full paragraph: sound, light, hands, what you almost did.",
  },
  {
    promptId: "letter-younger",
    title: "A letter to who you were",
    purpose: "Honest voice",
    difficulty: 2,
    promptText:
      "Write to yourself five years ago. Give one warning, one permission and one thing to look forward to. No slogans: every point needs something that really happened.",
  },
  {
    promptId: "object-biography",
    title: "The life of an object",
    purpose: "Story through detail",
    difficulty: 3,
    promptText:
      "Tell the history of one thing you own in three scenes: how it arrived, the day it mattered most, and what it would take for you to let it go.",
  },
  {
    promptId: "two-sides",
    title: "The other side, at its best",
    purpose: "Fair reasoning",
    difficulty: 3,
    promptText:
      "Take an opinion you hold firmly. Argue the opposite so well that someone who believes it would say: yes, that is exactly why. Then give your answer in two sentences.",
  },
  {
    promptId: "bad-news",
    title: "Bad news, well delivered",
    purpose: "Directness with care",
    difficulty: 3,
    promptText:
      "You have to tell a team that the project they worked on for months is cancelled. Write what you would say. The news comes in the first two sentences, and nobody should leave unsure what happens next.",
  },
  {
    promptId: "dialogue-only",
    title: "Only dialogue",
    purpose: "Subtext",
    difficulty: 3,
    promptText:
      "Two people are washing dishes after a dinner that went badly. Write only what they say. Neither of them mentions the dinner, and we still understand what went wrong.",
  },
  {
    promptId: "cut-in-half",
    title: "Say it twice",
    purpose: "Concision",
    difficulty: 3,
    promptText:
      "Describe what you did yesterday in about 120 words. Then write it again underneath in 60, keeping everything that mattered.",
  },
  {
    promptId: "persuade-stranger",
    title: "Change one habit",
    purpose: "Persuasion",
    difficulty: 4,
    promptText:
      "Persuade a tired stranger to change one small habit, starting tonight. Open with something they already feel, deal with their best excuse, and end with a first step that takes under a minute.",
  },
  {
    promptId: "toast",
    title: "The two-minute toast",
    purpose: "Rhythm and occasion",
    difficulty: 4,
    promptText:
      "Write a toast for someone you admire. One story only they could be the hero of, one line people will repeat, and a last sentence that raises the glass. Write it for the ear: read it aloud before you submit.",
  },
  {
    promptId: "disagree-powerful",
    title: "Disagreeing upward",
    purpose: "Composure and precision",
    difficulty: 4,
    promptText:
      "Someone with more power than you has made a decision you think is wrong. Write the message you would send: what you understand of their reasons, what you see that they may not, and what you are asking for.",
  },
  {
    promptId: "fear-scene",
    title: "Fear without the word",
    purpose: "Showing, not naming",
    difficulty: 4,
    promptText:
      "Write a scene where someone is afraid. Don't use fear, afraid, scared, nervous or anxious, and don't let anyone say how they feel.",
  },
  {
    promptId: "one-image",
    title: "One image, carried through",
    purpose: "Extended metaphor",
    difficulty: 5,
    promptText:
      "Describe a change you are going through using one image from start to finish. The image should teach us something about the change that plain words would miss. Don't switch images halfway.",
  },
  {
    promptId: "manifesto",
    title: "What you stand for",
    purpose: "Conviction with evidence",
    difficulty: 5,
    promptText:
      "Write the short statement you would want read aloud about how you try to live. Three beliefs at most. Each one needs a moment that cost you something to keep it.",
  },
  {
    promptId: "open-page",
    title: "Open page",
    purpose: "Anything on your mind",
    difficulty: 1,
    promptText: "No topic. Write about whatever has been taking up space in your head, as clearly as you can, until one thing in it surprises you.",
  },
];
