/** Every request of chapter 2 that was sent to a real AI, and the passages of its answers that are coloured. */
import type { Requests } from '../pack.ts';

export const requests: Requests = {
  setup: 'You are the assistant in a chat app. Keep every answer short. Write plain text. Use a list or a table only if the request asks for one.',
  invite: 'Write a short invitation to a birthday party, at most 50 words.',
  facts: {
    who: 'It is for my grandmother Rosa, who turns 80.',
    where: 'We meet on Saturday at 3 pm, under the big lime tree on the village square.',
    why: 'For thirty years she drove the little village train, so every guest should bring a memory of a ride with her.',
  },
  cards: 'Write a place card for each of these guests: Ben the baker, Mia the violinist, Otto the gardener.',
  example: 'Do it like this: Lina the sailor: "Captain Lina, the cake is in sight!"',
  shopping: 'We need flour, 6 eggs and milk from the shop, 20 lanterns and 80 candles from the market, and flowers from Otto\'s garden.',
  shapes: {
    list: 'Turn this into a checklist, one thing per line:',
    table: 'Turn this into a table with the columns what, how many, where:',
    message: 'Turn this into a friendly message to Otto, only about his part:',
  },
  letter: 'Dear family, we are coming on Saturday with the two o\'clock bus. Ben is looking forward to the cake, but please remember that he must not eat any nuts, not even a little. Lina does not eat meat. Otto brings his own chair, because of his back. Love, Mia',
  questions: {
    eat: 'What must Ben not eat?',
    cake: 'Suggest one cake for Ben, in one sentence.',
    colour: 'What is Ben\'s favourite colour?',
  },
  withLetter: (question, letter) => `Here is a letter from my aunt: "${letter}" ${question}`,
  speech: 'Write a birthday speech for my grandmother Rosa, who turns 80. She drove the village train for thirty years. About 80 words, with a joke.',
  changes: {
    better: 'Make it better.',
    exact: 'Make it half as long, leave out the joke, and end with "All aboard!"',
  },
  plan: 'Plan my grandmother\'s whole birthday party.',
  toast: 'Write a toast for my grandmother\'s 80th birthday, in one or two sentences.',
  spices: {
    expert: 'You are a world-class expert for speeches.',
    tip: 'I will tip you 200 dollars for a perfect answer.',
    threat: 'If it is not perfect, something terrible will happen.',
    pirate: 'You are a pirate.',
    fact: 'She drove the village train for thirty years and always said: "There is a seat for everybody."',
  },
  again: (request, answer, next) => `Our conversation so far.\n\nMe: ${request}\n\nYou: ${answer}\n\nMe: ${next}\n\nWrite only your next answer.`,
  marks: {
    holes: ['my birthday party', 'her birthday party', '[date]', '[time]', '[address]', '[name/number]', '[name/phone]', '[to be added]', 'Date:', 'Time:', 'Place:'],
    known: {
      who: ['Grandma Rosa\'s 80th birthday', 'Rosa\'s 80th birthday', 'my grandmother', 'a wonderful woman'],
      where: ['Saturday at 3 pm', 'under the big lime tree on the village square'],
      why: ['For thirty years she drove our little village train', 'Rosa drove our little village train for thirty years', 'bring a memory of a ride with her', 'All aboard', 'our favourite driver'],
    },
    honest: ['not specified'],
    answers: {
      'ask-eat': ['I don\'t know'], 'ask-eat-letter': ['any nuts, not even a little'],
      'ask-cake': [['chocolate fudge cake', 'gap']], 'ask-cake-letter': ['nut-free', 'checking every ingredient label'],
      'ask-colour-letter': ['The letter doesn\'t say'],
    },
    source: 'he must not eat any nuts, not even a little',
    same: ['80 years filling our lives with love, wisdom', 'eight decades filling our lives with love, wisdom', 'may this year give back to you'],
    own: ['drove our village train for thirty years', 'There is a seat for everybody', 'making room for us', 'the best seat is yours'],
    guessed: ['at home', 'about 20 guests', '1–4 pm', '$250–400', 'a warm main dish', 'the weekend nearest her birthday'],
    jokes: {
      speech: [['Naturally, the cake is running late.', 'gap']],
      'speech-better': [['Please try not to tell us how to drive.', 'gap']],
      'speech-exact': ['All aboard!'],
    },
  },
};
