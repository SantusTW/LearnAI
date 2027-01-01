/**
 * Every request of chapter 2 that was sent to a real AI, word for word. The boards in the village
 * show these texts, and scripts/answers.ts sends them, so both are always the same.
 */
import recorded from './answers.json' with { type: 'json' };

/** What the AI was told before every request, so that the answers fit on a board. */
export const SETUP = 'You are the assistant in a chat app. Keep every answer short. Write plain text. Use a list or a table only if the request asks for one.';

// --- post office: background ---------------------------------------------------
export const INVITE = 'Write a short invitation to a birthday party, at most 50 words.';
export const FACTS = {
  who: 'It is for my grandmother Rosa, who turns 80.',
  where: 'We meet on Saturday at 3 pm, under the big lime tree on the village square.',
  why: 'For thirty years she drove the little village train, so every guest should bring a memory of a ride with her.',
} as const;
export type Fact = keyof typeof FACTS;
const FACT_IDS = Object.keys(FACTS) as Fact[];
export const inviteId = (facts: readonly Fact[]): string => ['invite', ...FACT_IDS.filter((f) => facts.includes(f))].join('-');
const inviteText = (facts: readonly Fact[]): string => [INVITE, ...FACT_IDS.filter((f) => facts.includes(f)).map((f) => FACTS[f])].join(' ');

// --- painter: examples and shapes ------------------------------------------------
export const CARDS = 'Write a place card for each of these guests: Ben the baker, Mia the violinist, Otto the gardener.';
export const EXAMPLE = 'Do it like this: Lina the sailor: "Captain Lina, the cake is in sight!"';
export const SHOPPING = 'We need flour, 6 eggs and milk from the shop, 20 lanterns and 80 candles from the market, and flowers from Otto\'s garden.';
export const SHAPES = {
  none: 'Make this clearer:',
  list: 'Turn this into a checklist, one thing per line:',
  table: 'Turn this into a table with the columns what, how many, where:',
  message: 'Turn this into a friendly message to Otto, only about his part:',
} as const;
export type Shape = keyof typeof SHAPES;

// --- kitchen: bring the letter ------------------------------------------------------
export const LETTER = 'Dear family, we are coming on Saturday with the two o\'clock bus. Ben is looking forward to the cake, but please remember that he must not eat any nuts, not even a little. Lina does not eat meat. Otto brings his own chair, because of his back. Love, Mia';
export const QUESTIONS = {
  eat: 'What must Ben not eat?',
  bus: 'When does Mia arrive?',
  cake: 'Suggest one cake for Ben, in one sentence.',
  colour: 'What is Ben\'s favourite colour?',
} as const;
export type Ask = keyof typeof QUESTIONS;
const withLetter = (q: string): string => `Here is a letter from my aunt: "${LETTER}" ${q}`;

// --- square: saying exactly what to change -------------------------------------------
export const SPEECH = 'Write a birthday speech for my grandmother Rosa, who turns 80. She drove the village train for thirty years. About 80 words, with a joke.';
export const CHANGES = {
  better: 'Make it better.',
  exact: 'Make it half as long, leave out the joke, and end with "All aboard!"',
} as const;
export type Change = keyof typeof CHANGES;
export const WHOLE_PLAN = 'Plan my grandmother\'s whole birthday party.';

// --- market: magic words ------------------------------------------------------------
export const TOAST = 'Write a toast for my grandmother\'s 80th birthday, in one or two sentences.';
export const SPICES = {
  expert: 'You are a world-class expert for speeches.',
  tip: 'I will tip you 200 dollars for a perfect answer.',
  threat: 'If it is not perfect, something terrible will happen.',
  pirate: 'You are a pirate.',
  fact: 'She drove the village train for thirty years and always said: "There is a seat for everybody."',
} as const;
export type Spice = keyof typeof SPICES;

export interface Request {
  id: string;
  text: string;
  /** This request continues a conversation that began with another one. */
  after?: string;
}
const sets: Fact[][] = [[], ['who'], ['where'], ['why'], ['who', 'where'], ['who', 'why'], ['where', 'why'], ['who', 'where', 'why']];
export const REQUESTS: readonly Request[] = [
  ...sets.map((s) => ({ id: inviteId(s), text: inviteText(s) })),
  { id: 'cards', text: CARDS },
  { id: 'cards-example', text: `${CARDS} ${EXAMPLE}` },
  ...(Object.keys(SHAPES) as Shape[]).map((s) => ({ id: `shape-${s}`, text: `${SHAPES[s]} ${SHOPPING}` })),
  ...(Object.keys(QUESTIONS) as Ask[]).flatMap((q) => [{ id: `ask-${q}`, text: QUESTIONS[q] }, { id: `ask-${q}-letter`, text: withLetter(QUESTIONS[q]) }]),
  { id: 'speech', text: SPEECH },
  ...(Object.keys(CHANGES) as Change[]).map((c) => ({ id: `speech-${c}`, text: CHANGES[c], after: 'speech' })),
  { id: 'plan', text: WHOLE_PLAN },
  { id: 'toast', text: TOAST },
  ...(Object.keys(SPICES) as Spice[]).map((s) => ({ id: `toast-${s}`, text: `${SPICES[s]} ${TOAST}` })),
];

export interface Recording {
  request: string;
  answer: string;
}
const data = recorded as { ai: string; date: string; answers: Record<string, Recording> };
/** Which AI answered, and when. Stands below every answer. */
export const AI_NAME = data.ai;
export const RECORDED = data.date;
export const requestText = (id: string): string => REQUESTS.find((r) => r.id === id)!.text;
export function answerTo(id: string): string {
  const r = data.answers[id];
  if (!r) throw new Error(`no recorded answer for ${id}`);
  return r.answer;
}
