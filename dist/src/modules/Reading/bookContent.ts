import { QuizQuestion } from "../../types/DataTypes";
import { Book } from "./ReadingTypes";

// The passages are written for this app. They explore each book's ideas and never quote the book itself.

type Draft = Omit<QuizQuestion, "questionId">;
const pick = (text: string, options: string[], correctAnswer: number, insightExplanation: string): Draft => ({
  type: "multiple_choice",
  text,
  options,
  correctAnswer,
  insightExplanation,
});
const isTrue = (text: string, correctAnswer: boolean, insightExplanation: string): Draft => ({
  type: "true_false",
  text,
  correctAnswer,
  insightExplanation,
});
const quiz = (...drafts: Draft[]): QuizQuestion[] => drafts.map((q, i) => ({ ...q, questionId: i + 1 }));

export const BOOKS: Book[] = [
  {
    id: "atomic-habits",
    title: "Atomic Habits",
    author: "James Clear",
    difficulty: 2,
    tags: ["habits", "consistency", "systems"],
    synopsis: "A readable guide to building identity through tiny repeatable actions.",
    whyRead: "Helpful if you want a practical, low-friction system for daily improvement.",
    parts: [
      {
        id: "atomic-habits-1",
        title: "The shoes by the door",
        passage: `Lena decided to become a runner four times. Each time she began with a plan: five kilometres before work, every weekday, starting Monday. Each time the plan held for about nine days, until a late night or a wet morning broke it, and the broken plan embarrassed her so much that she stopped looking at it.

The fifth time she was tired of plans. She put her running shoes beside the door and made one rule: after the first coffee, put them on and step outside. That was all. Some mornings she walked to the corner and came back. Nobody would have called it training.

But something changed in the order of things. Before, she had waited to feel like a runner so that she could run. Now the shoes went on whether she felt it or not, and the feeling arrived somewhere around the second street, if it arrived at all. After a month, the corner had become the park. After three, a colleague asked how long she had been running, and Lena heard herself answer as if it were an ordinary fact about her.

The distance had grown, but the distance was never the point of the rule. The rule protected the beginning, because the beginning was the only part that had ever failed. Each time she stepped out she was casting a small vote for a certain kind of person, and by spring the votes had added up to a majority.`,
        questions: quiz(
          pick(
            "Why did Lena's first four attempts end?",
            [
              "Five kilometres was beyond her fitness",
              "One missed day embarrassed her into dropping the whole plan",
              "She had no time before work",
              "She didn't own proper shoes",
            ],
            1,
            "The passage blames the embarrassment after a broken day, not her fitness or her schedule."
          ),
          pick(
            "What does the passage say the new rule protected?",
            ["Her distance", "Her free time", "The beginning of each run", "Her reputation at work"],
            2,
            "Starting was the only part that had ever failed, so that is what the rule was built around."
          ),
          isTrue(
            "Lena began to feel like a runner first, and the running followed.",
            false,
            "It went the other way round: the shoes went on first, and the feeling came later, if at all."
          ),
          pick(
            "What does the image of votes and a majority suggest?",
            [
              "Identity is built from many small repeated acts",
              "Other people decide who you are",
              "Every run matters equally for fitness",
              "You need more good days than bad to win a race",
            ],
            0,
            "Each small act is evidence for a kind of person. No single one decides it, but together they do."
          ),
          pick(
            "Which habit follows the same principle as Lena's rule?",
            [
              "Read fifty pages every evening",
              "Open the book after dinner and read one line",
              "Finish a book each week or start again",
              "Wait for a quiet weekend to read properly",
            ],
            1,
            "It is tied to an existing moment and makes starting almost free, which is exactly what the shoes did."
          )
        ),
      },
      {
        id: "atomic-habits-2",
        title: "The sweets in the cupboard",
        passage: `In a small office there was a glass jar of sweets on the corner of the reception desk. People complained about it constantly. They said they had no discipline. They said they would stop in January.

One week the receptionist, tidying, moved the jar into a cupboard two metres away. She announced nothing and forbade nothing. Anyone could still have a sweet by opening a door. Within days the jar, which had needed filling every Thursday, lasted until the end of the month.

Nobody in that office had become more disciplined. If you had asked them, most wouldn't have noticed that they were eating less. What had changed was the number of times each person had to decide. On the desk, the jar asked its question every time someone walked past: forty small questions a day, and a tired person only needs to lose once. In the cupboard the jar asked nothing.

We like to explain behaviour by character, because it makes a better story. The person who resists is strong, and the one who gives in is weak. But the people who seem to have the most self-control are often those who need it least. They have arranged their rooms, their phones and their evenings so that the good choice is in reach and the bad one is behind a door. That isn't cheating. It is doing the hard work once, when you are calm, instead of every hour, when you are not.`,
        questions: quiz(
          pick(
            "What made people eat fewer sweets?",
            [
              "A new rule from the receptionist",
              "A January resolution",
              "They met the choice far less often",
              "The sweets became more expensive",
            ],
            2,
            "Nothing was forbidden. The jar simply stopped asking its question forty times a day."
          ),
          isTrue(
            "Most people in the office felt they were making a bigger effort after the jar was moved.",
            false,
            "Most wouldn't even have noticed eating less. That is the point: no extra effort was involved."
          ),
          pick(
            "According to the passage, why do we explain behaviour by character?",
            ["It is usually accurate", "It makes a better story", "It helps us improve", "It is kinder"],
            1,
            "The passage says so directly: strength and weakness make a neater tale than cupboards do."
          ),
          pick(
            "\"The people who seem to have the most self-control are often those who need it least.\" What does that mean here?",
            [
              "They were born calmer than others",
              "They don't want anything",
              "They set things up so that temptation rarely reaches them",
              "They hide their failures well",
            ],
            2,
            "The next sentence explains it: rooms, phones and evenings arranged so the good choice is in reach."
          ),
          pick(
            "Which step best applies this idea to checking your phone at night?",
            [
              "Promise yourself to check it less",
              "Charge it in another room",
              "Feel guilty each time you check it",
              "Read about the harm it does",
            ],
            1,
            "It is done once, while calm, and it removes the question instead of answering it again every night."
          )
        ),
      },
    ],
  },
  {
    id: "war-of-art",
    title: "The War of Art",
    author: "Steven Pressfield",
    difficulty: 3,
    tags: ["creativity", "resistance", "craft"],
    synopsis: "A sharp, motivating book about showing up when resistance makes the work feel heavy.",
    whyRead: "Useful for artists, builders, and anyone who keeps delaying the work that matters.",
    parts: [
      {
        id: "war-of-art-1",
        title: "The cleanest kitchen in the city",
        passage: `Tomás had the cleanest kitchen in the city, because he was writing a play. On the mornings he meant to write, he noticed the grout. He descaled the kettle. Once he alphabetised the spices, a job that took two hours and gave him, he admitted later, a feeling very close to achievement.

He never did these things on days when he had no play to write. That was the clue, and it took him a year to read it. The chores weren't the enemy. They were honest, useful work. It was their timing that gave them away: they arrived at exactly the moment the page did, dressed as responsibility.

What was he avoiding? Not effort, since scrubbing is harder than typing. He was avoiding the moment when the play in his head, which was brilliant, would become the play on paper, which would be what it was. As long as he cleaned, the brilliant one survived.

He came to treat the urge to clean as a compass. It never pointed at dull tasks. Nobody alphabetises spices to escape a phone bill. The stronger the pull towards the sink, the more certain he could be that the page in front of him mattered. So he stopped arguing with the urge and stopped waiting for it to fade. He let it stand in the room, nodded at it, and wrote the next bad line. The kitchen got worse. The play, slowly, got real.`,
        questions: quiz(
          pick(
            "What gave the chores away as avoidance?",
            ["They were unnecessary", "They took too long", "They appeared exactly when it was time to write", "He disliked doing them"],
            2,
            "The chores were useful in themselves. Their timing was the clue."
          ),
          pick(
            "What was Tomás really protecting by cleaning?",
            [
              "His energy for the evening",
              "The perfect version of the play that existed only in his head",
              "His reputation as a tidy person",
              "His relationship with the theatre",
            ],
            1,
            "Once written, the play would be what it was. While he cleaned, the brilliant version survived."
          ),
          isTrue(
            "Tomás began to write once the urge to clean had faded.",
            false,
            "He stopped waiting for it to fade. He wrote with the urge still standing in the room."
          ),
          pick(
            "Why does he call the urge a compass?",
            [
              "It points towards the work that matters most",
              "It leads him back to the kitchen",
              "It tells him when he is tired",
              "It helps him find new ideas",
            ],
            0,
            "The stronger the pull away from the page, the more the page mattered."
          ),
          pick(
            "What does the last line, \"The play, slowly, got real\", imply?",
            [
              "The play turned out to be brilliant",
              "The play was based on true events",
              "An imperfect play on paper is worth more than a perfect imagined one",
              "He finished it quickly after that",
            ],
            2,
            "\"Real\" is set against \"brilliant\". He traded the perfect idea for something that exists."
          )
        ),
      },
      {
        id: "war-of-art-2",
        title: "The plumber does not wait",
        passage: `Nobody has ever met a plumber with plumber's block. The plumber may be heartbroken, bored or unsure of the meaning of pipes, but at eight o'clock there is a van outside and a leak inside, and the plumber goes in.

We laugh at this comparison because we feel that creative work is different. It depends on mood, on inspiration, on being in the right place in ourselves. And it is true that some days are better than others. Any violinist will tell you that. But ask her what she does on the other days, and she will look at you strangely. She practises.

The amateur and the professional often have the same talent, the same fears and the same bad Tuesdays. What separates them is what they think a bad Tuesday means. The amateur takes it as news: perhaps I'm not really a writer, perhaps this isn't the right project. The professional takes it as weather. It is raining, and work starts at eight.

There is a freedom in this that looks, from the outside, like its opposite. If the work depends on how you feel, then you have to manage how you feel, and that is an exhausting full-time job with no results to show for it. If the work depends only on the clock, your feelings are allowed to be whatever they are. You can be miserable and still lay a good pipe.`,
        questions: quiz(
          pick(
            "Why does the passage bring up a plumber?",
            [
              "To show that manual work is harder than art",
              "To show work that goes ahead whatever the worker feels",
              "To argue that artists should learn a trade",
              "To make fun of plumbers",
            ],
            1,
            "The plumber goes in at eight, heartbroken or not. Mood isn't part of the contract."
          ),
          pick(
            "What is the difference between treating a bad day as \"news\" and as \"weather\"?",
            [
              "News is public and weather is private",
              "News says something about who you are, weather just passes",
              "News is worse than weather",
              "Weather can be predicted and news can't",
            ],
            1,
            "The amateur reads a verdict in the bad day. The professional takes a raincoat."
          ),
          isTrue(
            "The passage claims professionals have more talent than amateurs.",
            false,
            "It says they often have the same talent, the same fears and the same bad Tuesdays."
          ),
          isTrue(
            "The passage accepts that some working days really are better than others.",
            true,
            "It says so plainly. The argument is about what you do on the other days."
          ),
          pick(
            "What is the \"freedom\" in the last paragraph?",
            [
              "Being able to choose your own hours",
              "Not having to feel a certain way before you can work",
              "Being free from all bad feelings",
              "Having no results to show",
            ],
            1,
            "When work depends on the clock, feelings are allowed to be whatever they are."
          )
        ),
      },
    ],
  },
  {
    id: "win-friends",
    title: "How to Win Friends and Influence People",
    author: "Dale Carnegie",
    difficulty: 2,
    tags: ["conversation", "attention", "influence"],
    synopsis: "The classic on getting along with people by taking a real interest in them.",
    whyRead: "Read it if conversations stall, or if being right keeps costing you allies.",
    parts: [
      {
        id: "win-friends-1",
        title: "The best talker at the table",
        passage: `After the dinner, two people told the host how much they had enjoyed talking to Ines. She was fascinating, said one. Such a brilliant conversationalist, said the other. The host was puzzled. Ines had been sitting beside him, and as far as he could recall she had said almost nothing.

He thought back. A man had mentioned, in passing, that he used to restore clocks. The table let it go by. Ines turned to him and asked which part of a clock breaks first. He told her. She asked whether he could still hear it, a clock that was about to fail, when he walked into somebody's house. He put down his fork. He talked for twenty minutes, and his face, the host now remembered, had looked ten years younger.

It would be easy to call this a technique, and people do try to copy it. They learn to ask three questions and to repeat your name. It fails, because the question is only the visible part. The man hadn't responded to a question. He had responded to somebody who wanted the answer.

Her second question could not have been prepared. It could only come from listening to the first answer. That is why it worked as proof. Most of us, while another person is speaking, are quietly loading our own story. Ines had nothing loaded. She was simply following him, one step behind, curious about where the path went.`,
        questions: quiz(
          pick(
            "Why was the host puzzled?",
            [
              "Ines had been rude to the guests",
              "People praised her talking, but she had hardly spoken",
              "He had not invited her",
              "The guests disagreed about her",
            ],
            1,
            "She was called a brilliant conversationalist after saying almost nothing."
          ),
          pick(
            "Why does the passage treat the second question as proof?",
            [
              "It was cleverer than the first",
              "It showed she knew about clocks",
              "It could only come from having listened to the first answer",
              "It made the man laugh",
            ],
            2,
            "A prepared question proves nothing. A follow-up shows that you were there."
          ),
          isTrue(
            "The passage recommends learning three good questions to use at dinners.",
            false,
            "It says that copying the technique fails, because the question is only the visible part."
          ),
          pick(
            "What does \"quietly loading our own story\" describe?",
            [
              "Preparing what to say instead of listening",
              "Remembering a book while someone talks",
              "Being too shy to speak",
              "Telling lies to impress",
            ],
            0,
            "It is the habit of waiting for a gap. Ines, by contrast, had nothing loaded."
          ),
          pick(
            "A friend says: \"I've started swimming again.\" Which reply is closest to what Ines does?",
            [
              "\"I used to swim too, I was quite fast.\"",
              "\"Great, good for you.\"",
              "\"Again? What made you stop?\"",
              "\"You should try running, it's better for you.\"",
            ],
            2,
            "It picks up the one word that hides a story, and asks to hear it."
          )
        ),
      },
      {
        id: "win-friends-2",
        title: "Winning the argument about the fence",
        passage: `For two years Mr Amado and his neighbour disagreed about a fence. Mr Amado was right. He had the land survey, he had photographs, and at the end of the second year he had a letter from the council confirming every point he had made. He read it aloud over the fence. His neighbour listened to the end, went indoors, and never watered Mr Amado's tomatoes again.

It is worth asking what he had won. Two years earlier he had wanted the fence moved by forty centimetres. Somewhere along the way that wish had been replaced by another, to hear his neighbour say the words "you were right". He never noticed the exchange, and the second wish was much more expensive than the first.

His daughter took over the matter. She went next door without the letter. She said that the fence must have been a headache for them as well, and asked what had worried them about moving it. It turned out that nobody had ever asked. It was the roots of an old pear tree, planted by the neighbour's father. They looked at the tree together. The fence was moved at one end and left alone at the other, and both sides described the arrangement afterwards as their own idea.

She hadn't conceded that her father was wrong. She had merely left the question of who was right lying on the grass, where, for lack of attention, it died.`,
        questions: quiz(
          pick(
            "What did Mr Amado come to want more than the moved fence?",
            ["Money", "To be told he was right", "His neighbour's tomatoes", "A new survey"],
            1,
            "One wish was swapped for another without his noticing, and the new one cost more."
          ),
          isTrue(
            "The passage suggests Mr Amado had the facts wrong.",
            false,
            "He was right on every point. The story is about how little that achieved."
          ),
          pick(
            "What did the daughter do first?",
            [
              "Showed the council's letter",
              "Admitted her father was wrong",
              "Asked what had worried the neighbours about moving the fence",
              "Offered to pay for the pear tree",
            ],
            2,
            "She left the letter at home and asked the question nobody had asked in two years."
          ),
          pick(
            "Why does it matter that both sides called the arrangement their own idea?",
            [
              "It shows that somebody was lying",
              "It means nobody had to lose face, so it could last",
              "It proves the fence was never important",
              "It means they forgot the agreement",
            ],
            1,
            "An agreement people feel they authored is one they will defend."
          ),
          pick(
            "What does the final sentence say about who was right?",
            [
              "The daughter secretly agreed with the neighbour",
              "The question stopped mattering once nobody fed it",
              "The council changed its mind",
              "The neighbours finally apologised",
            ],
            1,
            "It \"died\" for lack of attention. She never answered it, and nobody needed her to."
          )
        ),
      },
    ],
  },
  {
    id: "meditations",
    title: "Meditations",
    author: "Marcus Aurelius",
    difficulty: 4,
    tags: ["stoicism", "discipline", "reflection"],
    synopsis: "A practical classic about choosing calm, duty, and perspective under pressure.",
    whyRead: "Strong for readers who want clearer judgment and steadier self-control.",
    parts: [
      {
        id: "meditations-1",
        title: "The emperor's private notebook",
        passage: `The man who wrote the Meditations could have ordered almost anyone in the known world to be quiet. It is odd, then, that he spent so many evenings telling himself to be patient with people who talked too much.

He wrote in a tent, on campaign, during years of war and plague. He wasn't writing for us. The notes have no introduction and no argument that builds from page to page, and he repeats himself constantly. A critic might call this a fault. But the repetition tells us what the notebook was for. A person who has mastered patience doesn't write "be patient" for the thirtieth time. These are the notes of someone who kept losing something and kept going back for it.

The thing he went back for was a small gap. An insult arrives. Then comes a judgement about the insult: this is unbearable, this must be answered. Between the two, he noticed, there is a space, so narrow that most of us live as if it weren't there. We say "he made me angry", as though the words had travelled straight from one mouth into another person's blood.

He didn't claim that the insult was pleasant, or that a wise man feels nothing. He claimed only that the second step was his. An emperor controls armies, harvests and laws, all of them badly. The gap was the one province where his orders were actually obeyed, and then only on good days, which is why he needed the notebook.`,
        questions: quiz(
          pick(
            "What does the repetition in the notebook show, according to the passage?",
            [
              "That he was a careless writer",
              "That he was still struggling with the same things",
              "That he wanted later readers to memorise it",
              "That pages were copied twice by mistake",
            ],
            1,
            "Someone who had mastered patience wouldn't need to write it for the thirtieth time."
          ),
          pick(
            "What is the \"gap\"?",
            [
              "The distance between an emperor and his people",
              "The silence after an insult",
              "The space between what happens and our judgement about it",
              "The time between two campaigns",
            ],
            2,
            "Event first, judgement second. Between them is the step he believed was his."
          ),
          isTrue(
            "The passage says that a wise person feels nothing when insulted.",
            false,
            "He claimed no such thing, only that what comes after the feeling was his to decide."
          ),
          pick(
            "Why does the passage object to the phrase \"he made me angry\"?",
            [
              "It is impolite",
              "It skips over our own part in becoming angry",
              "Anger is never justified",
              "It blames a friend",
            ],
            1,
            "The phrase treats the insult as the direct cause and leaves our judgement out."
          ),
          pick(
            "What is the tone of the last sentence?",
            [
              "Mocking: the emperor was a failure",
              "Admiring and unsentimental: even this small control was hard won",
              "Angry at the power of emperors",
              "Uncertain whether the notebook is genuine",
            ],
            1,
            "It credits him with one obedient province, \"only on good days\". Respect without flattery."
          )
        ),
      },
      {
        id: "meditations-2",
        title: "The archer's job",
        passage: `Consider an archer. She chooses the arrow, sets her feet, breathes, draws, and lets go. At that moment her work is finished. Whether the arrow lands is now also up to the wind, the quality of the feather and a target that may move.

The Stoics were fond of this picture, and it is easy to misread. It doesn't say that the target is unimportant. An archer who didn't care about the target would have no reason to set her feet. She aims with everything she has. But she places her pride in the shot and not in the hit, because only the shot belongs to her.

Try moving the picture into an ordinary week. You prepare for an interview. If your aim is to get the job, you walk into the room carrying something that depends on a stranger's budget, on the other candidates and on what the interviewer had for lunch. You will probably carry it badly: people who need something badly tend to lean forward. If your aim is to answer honestly and well, you carry only what is yours. And, as it happens, the second person often interviews better.

That last point should be handled with care, though. It is tempting to take it as a trick, to pretend not to care about the result in order to get it. The wind isn't fooled. The archer who secretly stakes everything on the hit will feel her hand shake, however calm a face she puts on.`,
        questions: quiz(
          pick(
            "At what moment is the archer's work finished?",
            ["When she takes aim", "When she lets go of the arrow", "When the arrow lands", "When others judge the shot"],
            1,
            "After the release, the wind, the feather and the target also have a say."
          ),
          isTrue(
            "The picture means that the target doesn't matter.",
            false,
            "This is the misreading the passage warns about. Without the target she would have no reason to set her feet."
          ),
          pick(
            "Which goal \"belongs to you\" in the passage's sense?",
            [
              "Being liked at the party",
              "Winning the match",
              "Speaking clearly in the meeting",
              "Getting the promotion",
            ],
            2,
            "The others all need somebody else's cooperation. Speaking clearly needs only yours."
          ),
          pick(
            "What does \"people who need something badly tend to lean forward\" suggest?",
            [
              "Good posture wins interviews",
              "Neediness shows, and it works against you",
              "Interviewers prefer eager people",
              "You should sit further away",
            ],
            1,
            "Carrying the result into the room changes how you behave there."
          ),
          pick(
            "Why does pretending not to care fail?",
            [
              "Interviewers can read minds",
              "It is dishonest towards friends",
              "The real stake is still on the result, and the body shows it",
              "Not caring makes you lazy",
            ],
            2,
            "The calm face changes nothing about where the pride is placed, so the hand still shakes."
          )
        ),
      },
    ],
  },
  {
    id: "self-reliance",
    title: "Self-Reliance",
    author: "Ralph Waldo Emerson",
    difficulty: 4,
    tags: ["independence", "voice", "conformity"],
    synopsis: "An essay on trusting your own perception before the crowd has approved it.",
    whyRead: "For anyone who edits their opinion to fit the room.",
    parts: [
      {
        id: "self-reliance-1",
        title: "The thought you threw away",
        passage: `In a seminar, a student had an idea. It seemed obvious to her, so obvious that she assumed everyone had already dismissed it, and she kept quiet. Ten minutes later a visiting professor said the same thing. People wrote it down.

Almost everybody has a version of this memory, and the sting in it is peculiar. We aren't jealous of the professor. We are ashamed, because we recognise the thought. It was ours, and we sent it away for no better reason than that it was ours.

Emerson built a whole essay out of that sting. He noticed that we grant ideas a dignity according to where they come from. If a sentence stands in a famous book, we lean in. If the same sentence crosses our own mind on the bus, we assume that it must be trivial, since our mind is the place where we also keep shopping lists.

There is a cheap reading of this, which is that every thought you have is precious. It isn't. The student's idea could have been wrong. But she hadn't judged it and found it wrong. She had never judged it at all. She checked its passport instead of its contents. What Emerson asks for isn't confidence in the sense of volume, the person who is loudly sure of everything. It is closer to fairness: give your own perception the same hearing that you would give a stranger's.`,
        questions: quiz(
          pick(
            "Why did the student stay silent?",
            [
              "She was afraid of the professor",
              "She assumed that an idea so obvious to her had no value",
              "She wasn't sure how to phrase it",
              "Someone told her to wait",
            ],
            1,
            "It felt obvious, so she took for granted that others had already dismissed it."
          ),
          pick(
            "What does \"she checked its passport instead of its contents\" mean?",
            [
              "She judged the idea by its origin, not its quality",
              "She looked for the idea in a foreign book",
              "She worried about being understood abroad",
              "She asked permission to speak",
            ],
            0,
            "The idea came from her, and that alone was enough to turn it away."
          ),
          isTrue(
            "According to the passage, Emerson's point is that all of our thoughts are valuable.",
            false,
            "The passage calls that the cheap reading. The idea might have been wrong. It deserved a hearing."
          ),
          pick(
            "Which word does the passage choose as closest to what Emerson asks for?",
            ["Volume", "Pride", "Fairness", "Originality"],
            2,
            "Give your own perception the same hearing you would give a stranger's."
          ),
          pick(
            "Why mention shopping lists?",
            [
              "To show that the mind is badly organised",
              "Because we doubt ideas from a mind we know to be ordinary",
              "To argue for writing things down",
              "Because Emerson wrote about daily life",
            ],
            1,
            "Familiarity breeds suspicion: a mind that holds shopping lists can't, we think, hold anything important."
          )
        ),
      },
      {
        id: "self-reliance-2",
        title: "Consistent with whom?",
        passage: `A politician changes her mind about a bridge. For six years she opposed it. Then she reads the new traffic figures, walks the route twice, and votes for it. The next morning the papers print her old speeches beside the new ones, and the word they use is "flip".

We ask people to agree with their former selves, and we call it integrity. It is worth looking at what that asks of them. The woman who opposed the bridge knew less than the woman who supports it. To stay consistent she would have had to vote with the ignorance of six years ago, purely so that the two speeches matched.

Emerson had little patience with this. Say what you think today in hard words, he advised in effect, and tomorrow say what tomorrow thinks, even if the two collide. He imagined a ship's course: seen from close by, it is a zigzag of a hundred small corrections. Seen from far enough away, it straightens into a single line. The corrections weren't a betrayal of the direction. They were how the ship kept it.

This is a dangerous comfort for someone without a direction, of course. A ship with no destination also zigzags, and from any distance it is merely lost. So the test of a changed mind isn't whether it changed. It is what it was steering by. The politician who can answer "the same thing as before: fewer people stuck in traffic" hasn't flipped. One who can only answer "the polls" has been blown.`,
        questions: quiz(
          pick(
            "Why did the politician change her vote?",
            ["Pressure from the newspapers", "New figures and seeing the route herself", "A change of party", "The polls had moved"],
            1,
            "She read the new figures and walked the route twice. She learned something."
          ),
          pick(
            "What does the passage say strict consistency would have required of her?",
            [
              "Voting with what she knew six years earlier",
              "Apologising for her speeches",
              "Refusing to read new figures",
              "Leaving politics",
            ],
            0,
            "Matching the old speech would have meant acting on the old ignorance."
          ),
          pick(
            "What does the ship illustrate?",
            [
              "That travel changes people",
              "That many corrections can serve one steady direction",
              "That leaders should keep their distance",
              "That straight lines are impossible",
            ],
            1,
            "Close up it is a zigzag. From far away it is a single line, and the corrections are what kept it."
          ),
          isTrue(
            "The passage treats every change of mind as a sign of integrity.",
            false,
            "The last paragraph adds the condition: a ship with no destination also zigzags."
          ),
          pick(
            "How should you judge a changed mind, according to the passage?",
            [
              "By how long the old view was held",
              "By whether other people approve",
              "By what it was steering by",
              "By how loudly it was announced",
            ],
            2,
            "The same purpose with better information is steering. Following the polls is being blown."
          )
        ),
      },
    ],
  },
  {
    id: "man-search-meaning",
    title: "Man's Search for Meaning",
    author: "Viktor E. Frankl",
    difficulty: 5,
    tags: ["meaning", "resilience", "purpose"],
    synopsis: "A powerful reflection on how meaning can outlast pain and uncertainty.",
    whyRead: "Best when you want a deeper, more serious book that rewards careful attention.",
    parts: [
      {
        id: "man-search-meaning-1",
        title: "The question turned around",
        passage: `Viktor Frankl was a psychiatrist who survived the concentration camps, and lost his wife and his parents to them. His book is often summed up as a message of hope. That is true, but it makes the book sound softer than it is.

Frankl doesn't say that suffering is good for us. He is careful on this point. Suffering that can be avoided should be avoided, and to go looking for it is closer to vanity than to courage. Nor does he say that those who survived did so because they were stronger or better. He writes with discomfort about luck, and about how many of the best did not return.

His claim is narrower. He saw that almost everything could be taken from a person, and that something was sometimes left over: the manner in which that person met what could not be changed. He describes prisoners who walked through the huts comforting others and giving away their last piece of bread. They were few. But a few are enough to show that the thing is possible, and that was all he needed to show.

From this he drew a reversal. We usually ask what we can expect from life. He proposed that we have the direction wrong, that life is the one asking, every day and every hour, and we answer not with talk but with what we do next. There is no general answer, just as there is no best move in chess without a position on the board. There is only this situation, this person, and what it now requires.`,
        questions: quiz(
          pick(
            "Why does the passage say that calling the book \"a message of hope\" makes it sound too soft?",
            [
              "The book contains no hope",
              "Its claims are more careful and more demanding than the phrase suggests",
              "Frankl disliked the word",
              "It is mostly about medicine",
            ],
            1,
            "The passage agrees that the summary is true, then shows everything it leaves out."
          ),
          isTrue(
            "Frankl believed that those who survived were stronger or better than those who did not.",
            false,
            "He wrote with discomfort about luck, and about how many of the best did not return."
          ),
          pick(
            "Why is it enough that only a few prisoners gave away their bread?",
            [
              "Because most of the others had none",
              "Because a few cases are enough to prove that it is possible",
              "Because the few were rewarded",
              "Because it was against the rules",
            ],
            1,
            "He isn't claiming that it was common, only that it could happen at all."
          ),
          pick(
            "What is the \"reversal\"?",
            [
              "From suffering to happiness",
              "From asking what life owes us to answering what it asks of us",
              "From acting to thinking",
              "From the individual to the group",
            ],
            1,
            "Life does the asking, and our answer is what we do next."
          ),
          pick(
            "What does the chess comparison explain?",
            [
              "Life is a competition",
              "Meaning takes planning many moves ahead",
              "There is no general meaning, only what a particular situation calls for",
              "Every problem has one correct solution",
            ],
            2,
            "Without a position on the board, \"the best move\" is an empty question."
          )
        ),
      },
      {
        id: "man-search-meaning-2",
        title: "The man who could not sleep",
        passage: `A man hadn't slept properly for months. He had tried everything, and that was the trouble. Each night he lay down with a single purpose, to fall asleep, and watched himself closely for signs of success. He had become a guard posted at the door of his own sleep, and sleep doesn't come in past a guard.

His doctor gave him a strange instruction: tonight, try to stay awake as long as you can. He went home and lay in the dark, trying honestly not to sleep. He was gone within the hour.

Frankl used this kind of reversal with his patients and gave it a name, but the principle reaches well beyond the bedroom. Some things can't be reached by aiming at them. The harder a speaker tries to seem natural, the more wooden she becomes. The person determined to be liked watches every face and so is never quite in the conversation. Happiness may be the clearest case: those who pursue it directly spend their days checking whether they have it yet, and the checking is what drives it off.

These things arrive as side effects. They come while we are occupied with something else, with a person, a piece of work, a problem worth our attention. This doesn't make them unimportant, any more than sleep is unimportant. It means that the way in is never through the front door, and that a great deal of suffering comes from standing there, knocking louder.`,
        questions: quiz(
          pick(
            "Why couldn't the man sleep?",
            [
              "He was ill",
              "His effort to sleep, and watching for it, kept him awake",
              "He was afraid of the dark",
              "His doctor had told him to stay awake",
            ],
            1,
            "He was standing guard at the door of his own sleep."
          ),
          pick(
            "Why did the doctor's instruction work?",
            [
              "It tired him out over several nights",
              "It made him angry",
              "It took away the effort to fall asleep",
              "It distracted him with a difficult task",
            ],
            2,
            "Trying to stay awake gave the guard another job, and sleep could come in."
          ),
          pick(
            "Which is NOT among the passage's examples of this principle?",
            ["Seeming natural while speaking", "Being liked", "Happiness", "Physical strength"],
            3,
            "Strength can be trained by aiming at it. The other three shrink from direct pursuit."
          ),
          isTrue(
            "The passage concludes that happiness is unimportant.",
            false,
            "It says the opposite: coming as a side effect makes it no less important than sleep."
          ),
          pick(
            "Someone wants to be less awkward at parties. What would this passage advise?",
            [
              "Watch your own behaviour more closely",
              "Get truly interested in one person there",
              "Avoid parties until you feel confident",
              "Practise looking relaxed in a mirror",
            ],
            1,
            "Ease comes while you are occupied with something else. Watching yourself is knocking louder."
          )
        ),
      },
    ],
  },
];
