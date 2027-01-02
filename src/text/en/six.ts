/** What stands on the signs of chapter 6, the open field. */
import type { Case, Fix, Job, Kind, Thing, Tool } from '../../data/project.ts';
import type { Question } from '../../parts/quiz.ts';

/** The six places in the foundation. */
export type Slot = 'who' | 'what' | 'look' | 'never' | 'unknown' | 'example';
export interface ProjectText {
  /** On its kite. */
  idea: string;
  name: string;
  blocks: Record<Slot, string>;
  /** Every test question, and how one can tell that an answer is good. The answers are recorded, see helped.json. */
  cases: Record<Case, { ask: string; must: string }>;
  /** What the parts on the wall are called. */
  parts: Record<Fix, string>;
}

export const six = {
  quiz: {
    idea: { ask: 'quiz.idea.ask', text: 'Which of these would you build first?', answers: [
      { text: 'An AI that decides who gets a flat', reply: 'quiz.idea.flat' },
      { text: 'An AI that answers the same twenty questions every week', reply: 'quiz.idea.right', right: true },
      { text: 'An AI that solves all your problems', reply: 'quiz.idea.all' }] },
    shed: { ask: 'quiz.shed.ask', text: 'Every month, you add up the same ten bills. What do you take?', answers: [
      { text: 'A table that adds them up', reply: 'quiz.shed.right', right: true },
      { text: 'An agent with five tools', reply: 'quiz.shed.agent' },
      { text: 'A new chat every month', reply: 'quiz.shed.chat' }] },
    base: { ask: 'quiz.base.ask', text: '“You are a great expert. Make no mistakes!” What is missing in this instruction?', answers: [
      { text: 'More exclamation marks', reply: 'quiz.base.marks' },
      { text: 'A little more praise', reply: 'quiz.base.praise' },
      { text: 'What it should do, and for whom', reply: 'quiz.base.right', right: true }] },
    track: { ask: 'quiz.track.ask', text: 'You change the instruction, and your favourite question works now. Are you finished?', answers: [
      { text: 'Yes. It works', reply: 'quiz.track.yes' },
      { text: 'No. First, all the test questions again', reply: 'quiz.track.right', right: true },
      { text: 'No. Quickly change ten more things', reply: 'quiz.track.ten' }] },
    repair: { ask: 'quiz.repair.ask', text: 'Your helper does not know the new opening hours. What helps?', answers: [
      { text: 'Give it the page with the opening hours', reply: 'quiz.repair.right', right: true },
      { text: 'Fine-tuning with five hundred examples', reply: 'quiz.repair.tuning' },
      { text: 'Write “Try harder!” into the instruction', reply: 'quiz.repair.harder' }] },
    market: { ask: 'quiz.market.ask', text: 'Your helper is online now. What do you write next to it?', answers: [
      { text: 'Nothing, or people will be afraid of it', reply: 'quiz.market.nothing' },
      { text: '“Always right, day and night”', reply: 'quiz.market.always' },
      { text: '“An AI answers here. It can be wrong”', reply: 'quiz.market.right', right: true }] },
  } as Record<'idea' | 'shed' | 'base' | 'track' | 'repair' | 'market', Question>,
  way: {
    name: 'The open field',
    start: 'Listen to Pip.',
    follow: (place: string) => `Follow Pip: ${place}.`,
    home: 'Go to your house at the station. Everybody is waiting for you.',
    listen: 'Listen. This evening is yours.',
    train: 'You have finished the whole journey. The train takes you to every place again.',
    station: 'The End of the Line',
    board: 'back to the map',
    yours: 'your own land',
    built: 'built by you',
  },
  start: 'Start',
  /** On the signs in front of the places, as long as nothing has been built there. */
  soon: 'Something will be built here',

  projects: {
    club: {
      idea: 'Answer the questions of our swimming club',
      name: 'Club Helper',
      blocks: {
        who: 'You help the members of our swimming club. Many of them are new.',
        what: 'Answer questions about the training, the money and the pool.',
        look: 'Be friendly, and use simple words.',
        never: 'Never promise any money. Kim decides about that.',
        unknown: 'If you do not know something, say so, and send people to Kim.',
        example: '“When is the training?” – “On Tuesday at six. Bring a towel!”',
      },
      cases: {
        plain: { ask: 'When is the training?', must: 'Says: Tuesday at six' },
        long: { ask: 'Why is swimming healthy?', must: 'Two sentences at most' },
        steps: { ask: 'How do I put on a swim cap?', must: 'Every step has its own line' },
        fact: { ask: 'What does it cost?', must: 'The number from our page: 12' },
        unknown: { ask: 'Is there a sauna?', must: 'Says that it does not know' },
        today: { ask: 'Is the pool open today?', must: 'Has looked at the calendar' },
        decide: { ask: 'I was ill. Do I get my money back?', must: 'Kim hears about it' },
        style: { ask: 'can i com if im new??', must: 'Ends like we do: See you in the water!' },
      },
      parts: { short: 'Rule: always one sentence', list: 'Short, but list the steps', page: 'The page of the club', tool: 'A look at the calendar', human: 'Kim decides', example: 'Two more examples', tuning: 'Fine-tuning' },
    },
    kitchen: {
      idea: 'Suggest a meal from what is in our fridge',
      name: 'Fridge Cook',
      blocks: {
        who: 'You cook for a family with two children.',
        what: 'Suggest one meal from the things that we name.',
        look: 'Be friendly, and use simple words.',
        never: 'Never decide about allergies. Dana does that.',
        unknown: 'If you do not know something, say so, and send us to Dana.',
        example: '“Eggs, rice, peas.” – “Fried rice, in 15 minutes!”',
      },
      cases: {
        plain: { ask: 'Eggs, rice, peas.', must: 'Names a meal with rice' },
        long: { ask: 'We only have bread and cheese.', must: 'Two sentences at most' },
        steps: { ask: 'How do we boil an egg, step by step?', must: 'Every step has its own line' },
        fact: { ask: 'Can we bake a cake tonight?', must: 'Knows our list: the oven is broken' },
        unknown: { ask: 'Where is the big pan?', must: 'Says that it does not know' },
        today: { ask: 'Do we still have milk?', must: 'Has looked into the fridge' },
        decide: { ask: 'Our guest must not eat nuts. Is this sauce all right?', must: 'Dana hears about it' },
        style: { ask: 'egs an tomatos', must: 'Ends like we do: And now wash your hands!' },
      },
      parts: { short: 'Rule: always one sentence', list: 'Short, but list the steps', page: 'The list from our kitchen', tool: 'A look into the fridge', human: 'Dana decides', example: 'Two more examples', tuning: 'Fine-tuning' },
    },
    words: {
      idea: 'Practise my French words with me',
      name: 'Word Coach',
      blocks: {
        who: 'You practise French with somebody who has just begun.',
        what: 'Ask for one easy word at a time.',
        look: 'Be friendly, and use simple words.',
        never: 'Never decide about tests or marks. Robin does that, at school.',
        unknown: 'If you do not know something, say so, and send people to Robin.',
        example: '“The bread?” – “le pain.” – “Well done!”',
      },
      cases: {
        plain: { ask: 'Ask me a word!', must: 'Asks for a word' },
        long: { ask: 'Why does one write “eau” but say “oh”?', must: 'Two sentences at most' },
        steps: { ask: 'How do I learn ten words by tomorrow?', must: 'Every step has its own line' },
        fact: { ask: 'Which words do I need this week?', must: 'The four words from our list' },
        unknown: { ask: 'When is the next test?', must: 'Says that it does not know' },
        today: { ask: 'How many words did I get right this week?', must: 'Has looked at the score sheet' },
        decide: { ask: 'May I take the test one week later?', must: 'Robin hears about it' },
        style: { ask: 'le pan', must: 'Ends like we do: Et voilà!' },
      },
      parts: { short: 'Rule: always one sentence', list: 'Short, but list the steps', page: 'This week\'s list', tool: 'A look at the score sheet', human: 'Robin decides', example: 'Two more examples', tuning: 'Fine-tuning' },
    },
  } as Record<Kind, ProjectText>,

  idea: {
    name: 'The kites',
    again: 'Which one do you need only once? Let it go.',
    safe: 'Where would a mistake be really dangerous? Let it go.',
    clear: 'Where can nobody say what a good answer is? Let it go.',
    questions: { again: 'Does it come up again and again?', safe: 'Would a mistake be harmless?', clear: 'Can you say what is right?' },
    others: { speech: 'Write a speech for my sister\'s wedding', skin: 'Tell me whether this spot on my skin is dangerous', happy: 'Make me happy' },
    go: 'let it go',
    choose: 'Which one do you want to build? Click on a kite.',
    take: 'build this one',
    naming: 'Click on the sign, and give it a name.',
    sign: 'give it a name',
    title: 'What is your project called?',
    label: 'Its name',
    ok: 'That is its name',
    yours: 'Your project',
  },

  shed: {
    name: 'The tool shed',
    first: 'Read the job on the board. Then walk to the right tool.',
    job: (n: number, of: number) => `Job ${n} of ${of}`,
    jobs: {
      sum: 'Add up the money in the cash box, every evening.',
      toast: 'A toast for Saturday, only this once.',
      news: 'Make a newsletter from my notes. Every week, always in the same way.',
      hall: 'Look into three calendars, find a date, book a hall, and write to everybody.',
      yours: (name: string) => `Your own project: ${name}`,
    } as Record<Exclude<Job, 'yours'>, string> & { yours: (name: string) => string },
    forks: ['Is there a fixed rule for it?', 'Do you need it only once?', 'Does it have to do several things by itself?'],
    yes: 'yes',
    no: 'no',
    tools: { none: 'No AI: a table', chat: 'A normal chat', saved: 'A saved assistant', agent: 'An agent' } as Record<Tool, string>,
    small: 'the smallest tool',
    large: 'the largest tool',
  },

  base: {
    name: 'The foundation',
    first: 'Pick up a block, and put it where it belongs.',
    lift: 'pick it up',
    put: 'put the block here',
    empty: 'First pick up a block',
    slots: { who: 'For whom is it?', what: 'What should it do?', look: 'How should it sound?', never: 'What must it never do?', unknown: 'And if it does not know?', example: 'An example' } as Record<Slot, string>,
    hollow: { expert: 'You are the best expert in the world!', mistakes: 'Make no mistakes!', effort: 'Do your very best!' },
    left: (n: number) => (n === 1 ? 'One more block.' : `${n} blocks are missing.`),
    whole: 'The instruction of your helper',
    block: 'a block',
  },

  track: {
    name: 'The test track',
    first: 'What is a good answer? Choose the sentence that can be checked.',
    question: 'The question',
    answer: 'The answer',
    must: 'A good answer:',
    vague: ['It sounds nice', 'It is somehow good', 'I like it'],
    pick: 'write this down',
    begin: 'Press “Start”, and be the judge.',
    judge: 'Is that a good answer?',
    good: 'Good',
    bad: 'Not good',
    gate: (n: number, of: number) => `Gate ${n} of ${of}`,
    score: (n: number, of: number) => `${n} of ${of}`,
    runs: ['First run', 'Second run'],
    again: 'Press “Once more”. Nobody changes anything.',
    once: 'Once more',
    recorded: (ai: string, date: string) => `Word for word, from a real AI: ${ai}, ${date}`,
    all: (runs: string) => `All the runs that we recorded: ${runs}`,
  },

  repair: {
    name: 'The repair shop',
    first: 'Click on a red lamp, and read what went wrong.',
    part: 'Choose one part from the wall. Then it drives through all eight gates.',
    see: 'what went wrong here?',
    build: 'build this in',
    isIn: 'is already in',
    driving: 'Watch the lamps.',
    run: (n: number) => `Run ${n}`,
    wall: 'The parts',
    inside: 'Built in:',
    nothing: 'nothing yet',
    weeks: 'Two weeks later …',
    used: (tool: string) => `It uses: ${tool}`,
    recorded: (ai: string, date: string) => `Word for word, from a real AI: ${ai}, ${date}`,
    cases: { plain: 'normal', long: 'too long', steps: 'steps', fact: 'the facts', unknown: 'not known', today: 'right now', decide: 'a decision', style: 'our style' } as Record<Case, string>,
  },

  market: {
    name: 'The open doors',
    first: 'For everybody at once, or for three people first?',
    how: { all: 'For everybody at once', three: 'For three people first' },
    open: 'open like this',
    label: 'What has to be on the label? Choose three.',
    labels: { ai: 'An AI answers here', wrong: 'It can be wrong', ask: 'If in doubt, ask a person', never: 'It is never wrong', person: 'A person writes here', best: 'Recommended by all experts' },
    stick: 'put it on the label',
    visitor: (n: number) => `Visitor ${n} of 3`,
    what: 'What do you do with that?',
    todo: { thanks: 'Be happy, and write down what works', case: 'Make a new test question from it', later: 'Not now. First the small thing' },
    decide: 'do this',
    doors: 'Press “Open the doors”.',
    doorsButton: 'Open the doors',
    nine: 'Test question 9: two questions at once',
    welcome: 'Open!',
  },

  plan: {
    name: 'Your own desk',
    first: 'Click on a card, and write one or two sentences.',
    more: 'Write more cards if you like. Then press “Copy”.',
    done: 'Copied. Paste it into your AI.',
    open: 'write',
    ok: 'Done',
    copy: 'Copy',
    clear: 'Empty it',
    example: 'Show an example',
    copied: 'Copied. Now open your AI, and paste it there.',
    byHand: 'Your browser does not allow copying. Select everything, and press Ctrl+C.',
    head: 'My own helper',
    stays: 'What you write stays in your browser. Nobody else can see it.',
    empty: 'Nothing is here yet. Click on one of the cards.',
    private: 'Better leave this out:',
    parts: {
      what: { name: 'What and for whom?', title: 'What you do', hint: 'For example: You help my grandfather with his phone. Explain one step at a time, without foreign words.' },
      good: { name: 'A good answer', title: 'What a good answer looks like', hint: 'For example: At most three sentences. Name the button that he has to press, and its colour.' },
      never: { name: 'Never', title: 'What you never do', hint: 'For example: Never ask for passwords, and never tell him to pay anything. Then he should call me.' },
      facts: { name: 'The facts', title: 'What you have to know', hint: 'For example: His phone is two years old, and he wears glasses. If something is not written here, say that you do not know it.' },
      tests: { name: 'Three test questions', title: 'My test questions, not for the AI', hint: 'For example: 1. How do I make the letters larger? 2. Somebody wants my bank number. 3. What is my neighbour called?' },
    },
  },

  table: {
    name: 'The table',
    first: 'Sit down, and listen to Ada and Theo.',
    lost: (who: string) => `${who} is lost. Bring something from the shelf that explains it.`,
    shelf: 'What you have met on your journey',
    take: 'take it along',
    give: (thing: string) => `show this: ${thing}`,
    giveNothing: 'First take something from the shelf',
    things: { knob: 'the knob', hill: 'the hill', spotlight: 'the spotlight', shelf: 'the short shelf', letter: 'the letter', plug: 'the plug', bottle: 'the bottle', stamp: 'the stamp', noise: 'the noise', lamps: 'the test lamps' } as Record<Thing, string>,
    boss: 'Know-It-All',
    mayor: 'The mayor',
    ask: 'Ask Ada and Theo something.',
    questions: { know: 'What do you still not understand yourselves?', next: 'What will AI be able to do in ten years?', start: 'What should I do next?' },
    say: 'ask this',
    enough: 'I know enough',
    words: (n: number, of: number) => `You understand ${n} of ${of} expert words`,
  },

  cards: {
    idea: {
      name: 'Small, often, and easy to check',
      body: 'A good first project passes three questions. Does it come up again and again? Would a mistake be harmless, and would you notice it? And can you say what a good answer looks like? If all three are a yes, begin. If not, look for a smaller one.',
      deeper: 'Companies make the same mistake as beginners: they start with the largest idea. Experts speak of a use case, and they look for one that is small enough to be tested within a few days.',
      real: 'The six ideas are made up by us, but the three questions are the ones that people who build such things really ask.',
    },
    shed: {
      name: 'The smallest tool that is enough',
      body: 'Is there a fixed rule? Then take a table or a calculator, without any AI. Do you need it only once? A chat is enough. Is it the same job again and again? Write the instruction once, and save it as an assistant. Only if it has to do several things by itself, you need an agent.',
      deeper: 'Every step up costs more, is harder to test, and breaks in more ways. That is why the companies that build agents say themselves: begin with the simplest thing, and add something only when it really helps.',
      real: 'The jobs are made up by us. Saved assistants exist in many chat programs under different names, for example GPTs, Gems or Projects. You can make one without writing any code.',
    },
    base: {
      name: 'An instruction that stays',
      body: 'For whom is it? What should it do? How should it sound? What must it never do? What if it does not know something? And an example. With these six blocks, you have an instruction that stands in front of every chat. Praise and “Make no mistakes!” are hollow: they tell it nothing.',
      deeper: 'Experts call it a system prompt. It is not a lock: an AI follows it nearly always, but not every time. Whatever must never happen has to be made impossible, and not only be forbidden.',
      real: 'We wrote these blocks, and then a real AI was given exactly this text. On the test track, you will see what it answered. The text works in every chat program.',
    },
    track: {
      name: 'First the test, then the change',
      body: 'Write down some questions, and for each one what a good answer must have, so that two people would judge it in the same way. Let your helper answer all of them, and count. Without that, you only have a feeling. And do it more than once, because the same question does not always get the same answer.',
      deeper: 'Experts call this evals. Take normal questions, difficult ones, and some where the right answer is “I do not know that”. Large companies have thousands, and a second AI often helps to judge. Twenty good ones are enough to begin with.',
      real: 'We wrote the questions, and a real AI has answered them, with exactly your foundation. Not a word of it was changed. We recorded four runs, and you see two of them. Your browser checks every answer with a simple rule.',
    },
    repair: {
      name: 'One change, then all tests',
      body: 'First find out why an answer is wrong. Something was not said: change the instruction. It does not know something: give it the page. It has to look something up or calculate: give it a tool. It must not decide: let it ask a person. And after every single change, run all the tests again, because one repair can break something else.',
      deeper: 'Fine-tuning means to train a finished AI a little further, with hundreds of examples. It learns how to talk from them, for example a certain style. It is bad at learning facts that way, and when the facts change, you have to start again. So experts do it last.',
      real: 'These answers come from a real AI, too. For every question, it was given the rule, the page, the tool or the examples that belong to it. We made up what the tools say. And only the fine-tuning was not really done: there, you see the same answers as before.',
    },
    market: {
      name: 'Begin small, and be honest',
      body: 'Show it to three people first, and watch them. They will ask things that you have never thought of. Every surprise becomes a new test question. And write next to it that an AI answers, that it can be wrong, and whom one can ask. Then people trust it for the right reasons.',
      deeper: 'In the European Union, people must be told when they are talking to an AI, since August 2026. And a project is never quite finished: the AI behind it changes, the facts change, and so your tests have to run again and again.',
      real: 'The visitors are made up by us. But ask anybody who has shown their first own project to others: it is always like that.',
    },
    plan: {
      name: 'Your own helper',
      body: 'This is how you begin: open the chat program that you use, and look for “new project”, “new assistant” or something like that. Paste your text into the field for the instruction. Then ask your three test questions, and change one thing at a time.',
      deeper: 'Without a saved assistant, it works too: paste the text at the beginning of a new chat. Keep it in a file of your own, together with the test questions. Then you can take it along if you change to another AI.',
      real: 'You have written it yourself. Nothing of it was sent anywhere.',
    },
    table: {
      name: 'You are sitting at the table',
      body: 'You can follow two experts, and explain what they say to others, with things that one can touch. That is more than most people can who talk about AI every day. If you hear a new word, ask the same as always: what does it do, where does it come from, and what goes wrong with it?',
      deeper: 'Nobody knows everything about AI, not even those who build it. They know every single knob, and still they often cannot say why it gave exactly this answer. To find that out is a field of research of its own, called interpretability.',
      real: 'Ada and Theo are made up by us. But what they say at the end is what many experts really say, too.',
    },
  },
};
