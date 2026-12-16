import { EloquenceDrill, RhetoricDevice } from "./EloquenceTypes";

const drill = (id: string, title: string, difficulty: EloquenceDrill["difficulty"], prompt: string, model: string): EloquenceDrill => ({
  id,
  title,
  difficulty,
  prompt,
  model,
});

/** Drill ids are stored with every answer: never reuse or rename one. */
export const DEVICES: RhetoricDevice[] = [
  {
    id: "concision",
    name: "Concision",
    what: "Say the same thing in fewer words, and lose nothing.",
    example: "\"In the event that it rains\" becomes \"if it rains\".",
    drills: [
      drill(
        "eloq-starter-001",
        "Half the words",
        2,
        "Rewrite this in half the words or fewer: \"I just wanted to reach out and kind of see if you might possibly be free sometime later.\"",
        "Are you free later today?"
      ),
      drill(
        "concision-2",
        "The apology that won't end",
        3,
        "Cut this to one sentence that still takes responsibility: \"I'm really so sorry about the delay, it's just that things have been unbelievably busy on my side and then there was an issue with the files, but anyway I should have told you earlier, that's on me.\"",
        "I'm sorry for the delay; I should have told you sooner."
      ),
      drill(
        "concision-3",
        "Seven words",
        4,
        "Explain what your work or your studies are about in exactly seven words. A stranger should understand it.",
        "I help nervous people speak in public."
      ),
    ],
  },
  {
    id: "metaphor",
    name: "Metaphor",
    what: "Say that one thing is another, so that we see it fresh.",
    example: "\"His silence was a locked door.\"",
    drills: [
      drill(
        "metaphor-1",
        "Give it a body",
        2,
        "Write one sentence that makes procrastination a person. Show what that person does, and don't use the word \"lazy\".",
        "Procrastination is a charming friend who always knows a better time, and never pays the bill."
      ),
      drill(
        "metaphor-2",
        "Retire the cliché",
        3,
        "\"Time is money\" is worn out. Replace it with your own metaphor for time, and add half a sentence that shows why it fits.",
        "Time is a borrowed coat: you can wear it as you like, but you can't keep it."
      ),
      drill(
        "metaphor-3",
        "One image, two sentences",
        4,
        "Describe the first day in a new job or school with a single image, and keep to that image for two full sentences.",
        "I arrived as a book in the wrong library. Everyone passing glanced at my spine, frowned at the number, and walked on."
      ),
    ],
  },
  {
    id: "analogy",
    name: "Analogy",
    what: "Explain something unfamiliar through something familiar that works the same way.",
    example: "\"A vaccine is a fire drill for the body.\"",
    drills: [
      drill(
        "analogy-1",
        "For your grandmother",
        2,
        "Explain what an internet browser does to someone who has never used one, through something in their own town. Two sentences at most.",
        "It's like a postman who runs very fast. You give him an address, and a second later he is back with whatever was lying on that table."
      ),
      drill(
        "analogy-2",
        "Why rest counts",
        3,
        "Someone believes that resting is wasted time. Change their mind with an analogy in which the pause does part of the work.",
        "Bread rises while nobody touches it. Keep kneading and you get a busier baker and a flatter loaf."
      ),
      drill(
        "analogy-3",
        "Where it breaks",
        4,
        "Finish this analogy, then say honestly where it stops working: \"Learning to speak well is like learning to swim, because...\"",
        "Learning to speak well is like learning to swim, because you can't do it from the edge. But water never interrupts, and people do."
      ),
    ],
  },
  {
    id: "anaphora",
    name: "Anaphora",
    what: "Begin several sentences with the same words, and let the pressure build.",
    example: "\"We waited for the letter. We waited for the call. We waited until waiting was all we did.\"",
    drills: [
      drill(
        "anaphora-1",
        "Three steps up",
        2,
        "Write three short sentences that all start with \"Today I\". Each must weigh more than the one before.",
        "Today I answered the letter. Today I said no. Today I stopped asking permission."
      ),
      drill(
        "anaphora-2",
        "For a tired team",
        3,
        "A team is about to give up. Encourage them with three sentences that share an opening. No sports, no war.",
        "You found the fault when everyone else blamed the machine. You found the time when there was none. You will find the last page."
      ),
      drill(
        "anaphora-3",
        "Break the pattern",
        4,
        "Build a pattern with two sentences that open the same way, then break it in the third so that the break carries the point.",
        "They told us it was too late. They told us it was too far. We are calling from there."
      ),
    ],
  },
  {
    id: "alliteration",
    name: "Alliteration",
    what: "Repeat a sound so that a phrase sticks. Lightly: two or three times, then stop.",
    example: "\"Slow is smooth.\"",
    drills: [
      drill(
        "alliteration-1",
        "A name that sticks",
        2,
        "Name a weekly meeting where people share mistakes. Two or three words, one repeated sound, and it shouldn't sound like a joke.",
        "Friday Faults"
      ),
      drill(
        "alliteration-2",
        "Advice worth repeating",
        3,
        "Turn \"You should prepare well so that you don't panic\" into a line people will remember, with a repeated sound that isn't forced.",
        "Prepare in private, and you won't panic in public."
      ),
      drill(
        "alliteration-3",
        "Soft and hard",
        4,
        "Describe the sea twice, one sentence each: calm, with soft sounds (s, l, m), then angry, with hard ones (k, t, b). Let the sound do the work.",
        "The sea lay smooth and slow, smelling of salt and sleep. Then it kicked, cracked its back and beat the boats to bits."
      ),
    ],
  },
  {
    id: "reframing",
    name: "Reframing",
    what: "Keep the facts and change what they mean.",
    example: "\"The glass is too big\" is a third answer to an old question.",
    drills: [
      drill(
        "reframing-1",
        "The blunt review",
        2,
        "\"Your presentation was too long.\" Turn this into something a speaker could use tomorrow, without hiding the criticism.",
        "Your best point came in minute twelve. Bring it to minute two and you can drop the rest."
      ),
      drill(
        "reframing-2",
        "Nerves",
        3,
        "A friend says: \"I'm so nervous, I can't do this.\" Answer in one or two sentences that give the same feeling another meaning. Don't say \"calm down\".",
        "That's your body turning the lights on. It only bothers when something matters."
      ),
      drill(
        "reframing-3",
        "Not a failure, honestly",
        4,
        "A project ran for a year and was stopped. Write two sentences for the people who built it. Give it another meaning, but nothing that they would roll their eyes at.",
        "We spent a year finding out that people don't want this. The next team starts with the answer we had to pay for."
      ),
    ],
  },
  {
    id: "elegant_disagreement",
    name: "Elegant disagreement",
    what: "Say no to the idea and yes to the person.",
    example: "\"You're right about the cost. I think the delay will cost more.\"",
    drills: [
      drill(
        "disagree-1",
        "Start with what's true",
        2,
        "A colleague says: \"Nobody reads long emails, so we should only send short messages.\" Disagree, beginning with the part that's true.",
        "Nobody reads long emails, agreed. But the people who need the details will ask for them one by one. Short message, long attachment?"
      ),
      drill(
        "disagree-2",
        "At the dinner table",
        3,
        "Someone you respect says: \"Young people today don't want to work.\" Disagree in two or three sentences so that they want to go on talking.",
        "I know some like that, too. The ones I work with seem willing enough, they just leave sooner when they're treated badly. Did people stay when you started?"
      ),
      drill(
        "disagree-3",
        "With the expert",
        5,
        "An expert has recommended a plan, and you see a risk they haven't mentioned. Raise it in front of others without challenging their expertise, and without shrinking.",
        "The plan makes sense to me up to the second month. Then it depends on one supplier, and last year that supplier stopped for six weeks. How would you cover that?"
      ),
    ],
  },
  {
    id: "persuasion",
    name: "Persuasion",
    what: "Start where the listener stands, and make the next step small.",
    example: "\"You've already done the hard part. Send it.\"",
    drills: [
      drill(
        "persuasion-1",
        "One good reason",
        2,
        "Persuade a friend to come for a walk in the rain. One reason, two sentences, and it has to be about them.",
        "You've been staring at that page since lunch. Twenty minutes outside, and it will look like someone else's problem."
      ),
      drill(
        "persuasion-2",
        "Their objection first",
        3,
        "Your boss will say, \"We don't have time for training.\" Make your case by naming that objection before they can.",
        "We don't have time for training, I know. We lost eleven hours last week to the same mistake. Give me two of them."
      ),
      drill(
        "persuasion-3",
        "The close",
        4,
        "You have spoken for ten minutes about a neighbourhood library that may close. Write the last three sentences. Finish with one thing each listener can do before they leave the room.",
        "It costs less each year than the roundabout outside. It is the only warm room in this town where nobody asks what you're buying. The list is by the door, and it needs your name before you need your coat."
      ),
    ],
  },
];
