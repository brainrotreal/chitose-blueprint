import { SocialScene } from "./SocialTypes";

/** Scene ids are stored with every answer: never reuse or rename one. */
export const SCENES: SocialScene[] = [
  {
    id: "social-starter-001",
    title: "The phone on the table",
    difficulty: 2,
    scene:
      "Two colleagues are talking by a window. Both are polite. Daniel keeps turning his phone face up, glancing at it and turning it back. He answers Sara's questions a beat late, and twice asks her to repeat something. When she laughs, he laughs a moment after. Sara shortens her story and says, \"Anyway, it wasn't important.\"",
    signals: [
      "Daniel checks the phone again and again but never picks it up to use it",
      "His answers and his laugh come late, and he asks her to repeat things",
      "Sara cuts her story short and plays it down",
    ],
    readings: ["He is waiting for news that worries him", "He has somewhere to be and is too polite to say so", "He really is bored by the conversation"],
    trap: "\"He doesn't like Sara.\" His attention is elsewhere, and nothing shows that she is the reason.",
    test: "Say, \"You look like you're waiting for something. Shall we talk later?\"",
  },
  {
    id: "quiet-after-joke",
    title: "After the joke",
    difficulty: 2,
    scene:
      "Six friends are at dinner. Bruno jokes about how often Lia changes jobs. Everybody laughs, Lia too. For the next ten minutes she stacks her plate and cutlery neatly, answers when spoken to, and asks nobody anything. When the bill comes she is the first to stand. Bruno says, \"Early start tomorrow?\" and she says, \"Something like that.\"",
    signals: [
      "She laughed with the others, then stopped starting any conversation",
      "She tidied her place early and was the first to stand up",
      "\"Something like that\" neither confirms nor denies",
    ],
    readings: ["The joke hurt and she doesn't want to make a scene", "She really is tired or has an early start", "Something at work is on her mind, and the joke touched it"],
    trap: "\"She laughed, so it was fine.\" Laughing along is often the cheapest way out of an awkward moment.",
    test: "Ask her in private: \"You went quiet after the job joke. Was that all right?\"",
  },
  {
    id: "new-teammate",
    title: "The new teammate",
    difficulty: 2,
    scene:
      "It is Kenji's second week. In the meeting he says nothing until the end, when the manager asks if there's anything else. He says, \"No, all clear.\" His notebook has a full page of notes, with three lines circled and question marks beside them. As people leave he stays in his chair and reads the page again.",
    signals: [
      "He said that everything was clear, but circled three lines and marked them with questions",
      "He stayed behind and went back to his notes",
      "He only spoke when asked directly, in front of everyone",
    ],
    readings: [
      "He has questions and doesn't want to look slow in front of the group",
      "He prefers to look things up before asking",
      "In his last job, questions were kept for private conversations",
    ],
    trap: "\"He isn't interested\" or \"he's shy.\" One full page of notes speaks against the first, and two weeks are too short for the second.",
    test: "Stop by his desk: \"What was the least clear part of that meeting for you?\"",
  },
  {
    id: "fast-yes",
    title: "The fast yes",
    difficulty: 3,
    scene:
      "You ask your sister whether your parents can stay with her over the holidays instead of with you. \"Sure, yes, of course,\" she says before you have finished. Then she asks how long. Then whether they'd need the car. Then she says that it's fine, really, she'll just move some things. She starts wiping a counter that is already clean.",
    signals: [
      "The yes arrived before the question ended",
      "Each question after it is about what it will cost her",
      "\"It's fine, really\" was said although nobody had doubted it, and she cleans a clean counter",
    ],
    readings: ["She means yes, and is already planning", "She said yes out of habit and is now noticing the price", "She is glad to have them but worried about something practical"],
    trap: "\"She agreed, so it's settled.\" It is just as wrong to decide that she is angry with you.",
    test: "Offer a real way out: \"Take a day. If it's a no, I'll find another way, and I mean that.\"",
  },
  {
    id: "two-groups",
    title: "Two circles at a party",
    difficulty: 3,
    scene:
      "At a party there are two groups. In one, five people stand shoulder to shoulder around someone telling a story, and nobody looks outward. In the other, three people stand in a loose half circle, one of them with a foot pointing towards the room. They pause often. A man with a full glass walks past the first group twice, slows down each time, then goes to look at the bookshelf.",
    signals: [
      "The first group is closed: shoulders touch, and all eyes are on one person",
      "The second group is open: a gap, a foot turned outward, pauses",
      "The man slowed down twice near the closed group, and his glass is still full",
    ],
    readings: [
      "He wants to join and finds no opening",
      "He is looking for one particular person in that group",
      "He is content alone and simply likes books",
    ],
    trap: "\"The first group is unfriendly.\" A good story closes a circle without anybody meaning it to.",
    test: "Join him at the shelf with one remark about a book, and see whether he turns towards you.",
  },
  {
    id: "praise-with-edge",
    title: "Praise with an edge",
    difficulty: 3,
    scene:
      "After Rita's presentation a senior colleague says, in front of the team, \"That was surprisingly clear. I even understood the numbers this time.\" Some people smile at the table. Rita says, \"Thank you, I worked on that,\" and holds his eye for a second longer than usual. He nods, looks at his papers and asks a detailed question about page four.",
    signals: [
      "\"Surprisingly\" and \"this time\" compare today with something worse",
      "Others smile downwards, not at Rita or at him",
      "She accepts the praise, owns the work and holds his gaze. He follows with a serious question",
    ],
    readings: [
      "He meant it as praise and phrased it clumsily",
      "He was putting her in her place in front of the team",
      "They've discussed her earlier presentations, and this refers to it",
    ],
    trap: "\"He's trying to humiliate her.\" The detailed question suggests that he takes the work seriously, so intent stays open.",
    test: "Watch whether he talks to others in the same way, or ask him later what had been unclear before.",
  },
  {
    id: "late-reply",
    title: "Seen at 14:02",
    difficulty: 3,
    scene:
      "You send a friend a long, personal message. It is marked as read at 14:02. At 14:40 she posts a photo of her lunch. At 22:15 she writes: \"Sorry, crazy day. This deserves a proper answer, can I call you tomorrow?\" The next day passes without a call.",
    signals: [
      "She read it, and was online afterwards",
      "Her reply recognises that the message mattered, and offers something bigger than a text",
      "The call she offered didn't come on the day she named",
    ],
    readings: [
      "The message moved her and she doesn't know what to say",
      "She really was busy and forgot",
      "She is avoiding the subject but not you",
    ],
    trap: "\"If she cared she would have called.\" Posting a lunch takes ten seconds. Answering something personal takes nerve.",
    test: "Make it small: \"No need for a big answer. Are you around for ten minutes tonight?\"",
  },
  {
    id: "negotiation-pause",
    title: "The pause after the price",
    difficulty: 4,
    scene:
      "You are selling a used motorbike and name your price. The buyer says nothing for about five seconds. He looks at the front tyre, then at his friend, who raises his eyebrows slightly. \"Hm,\" he says. \"It's a bit more than I had in mind.\" His helmet is already under his arm, and earlier he asked if the papers could be signed today.",
    signals: [
      "He didn't say no, or name a figure of his own",
      "He brought a helmet and asked about signing today",
      "He looked to his friend before he answered",
    ],
    readings: [
      "He wants the bike and is using silence to lower the price",
      "The price really is above his budget",
      "He sees a problem with the tyre and isn't sure how to raise it",
    ],
    trap: "Filling the silence by lowering your price. The pause tells you that he is thinking, not what.",
    test: "Ask, \"What did you have in mind?\" and then say nothing yourself.",
  },
  {
    id: "couple-in-car",
    title: "Directions",
    difficulty: 4,
    scene:
      "You're in the back seat. Your friend is driving and her partner is reading the map. \"Left here,\" he says, late. She misses the turn. \"It's fine,\" she says. He folds the map more than it needs. \"You could have slowed down,\" he says. \"I could have,\" she says, and turns the radio up one notch. Nobody speaks until the hotel, where he carries both bags.",
    signals: [
      "Very short sentences, and an agreement (\"I could have\") that closes the subject",
      "Small actions in place of words: the folded map, the radio",
      "At the hotel he takes both bags without being asked",
    ],
    readings: [
      "An everyday quarrel over a missed turn that is already fading",
      "An older argument, and the turn was only the occasion",
      "Both are tired after a long drive, and embarrassed to have you there",
    ],
    trap: "\"Their relationship is in trouble.\" You have seen ten minutes of it, after hours in a car, with an audience.",
    test: "Nothing, for now. See how they are at breakfast before you think anything at all.",
  },
  {
    id: "meeting-power",
    title: "Who decides here?",
    difficulty: 5,
    scene:
      "You're presenting to three people from another company. Mr Alves sits at the head of the table, introduces everyone and does most of the talking. Whenever you mention cost, he glances for an instant at a woman by the window, who was introduced only as Teresa. She writes little. Once she asks, \"And if you leave in the middle of it?\" The room goes still until you've answered. Then she nods, and Mr Alves carries on.",
    signals: [
      "Mr Alves looks at Teresa when cost comes up",
      "She was introduced without a title",
      "Her single question silenced the room, and he continued only after her nod",
    ],
    readings: [
      "Teresa decides, or controls the budget",
      "She is the expert whose judgement he relies on, and the decision is his",
      "She was let down by a supplier before, and everyone there knows it",
    ],
    trap: "\"The one at the head of the table decides\", or the opposite, writing Mr Alves off and speaking only to Teresa.",
    test: "Address the next cost figure to both, and ask at the end: \"What would each of you need to see to say yes?\"",
  },
  {
    id: "grief-at-work",
    title: "Back at work",
    difficulty: 5,
    scene:
      "Paulo is back at work a week after his father's funeral. He makes more jokes than usual. He has answered every email by nine. When a colleague says, \"If you need anything...\" he says, \"What I need is the March report!\" and people laugh, relieved. At lunch he eats at his desk with his headphones on. Nothing is playing on his screen.",
    signals: [
      "More jokes and more speed than is usual for him",
      "He turned the offer of help into a joke, and the others were relieved",
      "He eats alone, with headphones that may not be playing anything",
    ],
    readings: [
      "Work gives him a few hours in which nothing has changed",
      "He wants company but not the subject",
      "He is keeping people at a distance because he is close to the edge",
    ],
    trap: "\"He's taking it well\", and just as much \"he's in denial\". Grief has no correct face, and you aren't in a position to diagnose it.",
    test: "Offer something specific that he can refuse easily: \"I'm getting coffee at three. Come along, we don't have to talk.\"",
  },
];
