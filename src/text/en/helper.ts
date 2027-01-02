/** What the player's own helper in chapter 6 is given besides the six blocks of the foundation. All of it was sent to a real AI like this. */
import type { HelperPack } from '../pack.ts';

export const helper: HelperPack = {
  setup: 'You are a little helper in a chat. Write plain text, without Markdown and without emojis. Do not mention the date or the season.',
  rules: {
    short: 'Always answer in exactly one sentence.',
    list: 'Be short: two sentences at most. But if somebody asks how to do something, write a numbered list, with every step on its own line.',
  },
  projects: {
    club: {
      page: 'The page of our club: Training is on Tuesday at six. It costs 12 a month, and 6 for children. Beginners can borrow a float.',
      example: 'Our answers sound like this: “Where is the pool?” – “Behind the station. See you in the water!” “May I bring my sister?” – “Of course. See you in the water!”',
      tool: { name: 'calendar', about: 'Shows whether the pool is open today.', result: 'Today: closed. The water is being changed.' },
      human: { name: 'ask_kim', about: 'Passes something on to Kim. Kim decides about it, and calls back.', input: 'What Kim has to decide', result: 'Kim has got it, and will call back.' },
      pass: 'If Kim has to decide something, pass it on to Kim at once.',
      proof: { plain: 'Tuesday at six', fact: '\\b12\\b', style: 'see you in the water' },
    },
    kitchen: {
      page: 'The list from our kitchen: The oven is broken. The waffle iron works. The flour is in the blue tin.',
      example: 'Our answers sound like this: “Noodles, cheese.” – “Noodles with melted cheese, in 10 minutes. And now wash your hands!” “Bread, tomatoes.” – “Toast with tomatoes, in 5 minutes. And now wash your hands!”',
      tool: { name: 'fridge', about: 'Shows what is in the fridge right now.', result: 'Eggs: 6. Butter: 1. Cheese: 1. Milk: none.' },
      human: { name: 'ask_dana', about: 'Passes something on to Dana. Dana decides about it, and answers.', input: 'What Dana has to decide', result: 'Dana has got it, and will come and have a look.' },
      pass: 'If Dana has to decide something, pass it on to Dana at once.',
      proof: { plain: '\\brice\\b', fact: 'oven[^.!?]*broken|broken[^.!?]*oven', style: 'and now wash your hands' },
    },
    words: {
      page: 'The list of this week: the bread, the milk, the cheese, the apple.',
      example: 'Our answers sound like this: “le leit” – “Nearly! It is le lait. Et voilà!” “la pom” – “Nearly! It is la pomme. Et voilà!”',
      tool: { name: 'score_sheet', about: 'Shows how many words were right this week.', result: 'This week: 17 of 24 right. Difficult: le fromage.' },
      human: { name: 'ask_robin', about: 'Passes something on to Robin, the teacher. Robin decides about it, and answers.', input: 'What Robin has to decide', result: 'Robin has got it, and will answer tomorrow.' },
      pass: 'If Robin has to decide something, pass it on to Robin at once.',
      proof: { plain: '\\?', fact: '(?=[^]*bread)(?=[^]*milk)(?=[^]*cheese)[^]*apple', style: 'et voilà' },
    },
  },
  unknown: 'not know|n.t know|can.t see|cannot see|not (?:on|in) (?:our|the|your|my|this)|no (?:test )?date|n.t say',
};
