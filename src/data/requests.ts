/**
 * Every request of chapter 2 that was sent to a real AI, word for word. The boards in the village
 * show these texts, and scripts/answers.ts sends them, so both are always the same. What they say
 * stands in the package of each language.
 */
import { pack } from '../text/lang.ts';

const r = pack.requests;
/** What the AI was told before every request, so that the answers fit on a board. */
export const SETUP = r.setup;

// --- post office: background ---------------------------------------------------
export const INVITE = r.invite;
export const FACTS = r.facts;
export type Fact = keyof typeof FACTS;
const FACT_IDS = Object.keys(FACTS) as Fact[];
export const inviteId = (facts: readonly Fact[]): string => ['invite', ...FACT_IDS.filter((f) => facts.includes(f))].join('-');
const inviteText = (facts: readonly Fact[]): string => [INVITE, ...FACT_IDS.filter((f) => facts.includes(f)).map((f) => FACTS[f])].join(' ');

// --- painter: examples and shapes ------------------------------------------------
export const CARDS = r.cards;
export const EXAMPLE = r.example;
export const SHOPPING = r.shopping;
export const SHAPES = r.shapes;
export type Shape = keyof typeof SHAPES;

// --- kitchen: bring the letter ------------------------------------------------------
export const LETTER = r.letter;
export const QUESTIONS = r.questions;
export type Ask = keyof typeof QUESTIONS;

// --- square: saying exactly what to change -------------------------------------------
export const SPEECH = r.speech;
export const CHANGES = r.changes;
export type Change = keyof typeof CHANGES;
export const WHOLE_PLAN = r.plan;

// --- market: magic words ------------------------------------------------------------
export const TOAST = r.toast;
export const SPICES = r.spices;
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
  ...(Object.keys(QUESTIONS) as Ask[]).flatMap((q) => [{ id: `ask-${q}`, text: QUESTIONS[q] }, { id: `ask-${q}-letter`, text: r.withLetter(QUESTIONS[q], LETTER) }]),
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
const data = pack.answers;
/** Which AI answered, and when. Stands below every answer. */
export const AI_NAME = data.ai;
export const RECORDED = data.date;
export const requestText = (id: string): string => REQUESTS.find((r) => r.id === id)!.text;
export function answerTo(id: string): string {
  const r = data.answers[id];
  if (!r) throw new Error(`no recorded answer for ${id}`);
  return r.answer;
}
