/**
 * What belongs to one language. Everything a player can read or hear comes from such a package, so
 * English and German are equally complete. To add a language, copy the folder `en`, translate it,
 * and add it to `lang.ts`. Types and tests tell what is still missing.
 */
import type { Recording } from '../data/requests.ts';
import type { WordId } from '../data/expert-words.ts';
import type { Case, Kind } from '../data/project.ts';
import type { Mark } from '../world/paper.ts';
import type { Text } from './en/text.ts';
import type { VoiceId } from './en/voice.ts';

export type Lang = 'en' | 'de';
export const LANGS: readonly Lang[] = ['en', 'de'];

/** What the village sends to a real AI, and which passages of its answers are coloured on the board. */
export interface Requests {
  setup: string;
  invite: string;
  facts: Record<'who' | 'where' | 'why', string>;
  cards: string;
  example: string;
  shopping: string;
  shapes: Record<'list' | 'table' | 'message', string>;
  letter: string;
  questions: Record<'eat' | 'cake' | 'colour', string>;
  withLetter: (question: string, letter: string) => string;
  speech: string;
  changes: Record<'better' | 'exact', string>;
  plan: string;
  toast: string;
  spices: Record<'expert' | 'tip' | 'threat' | 'pirate' | 'fact', string>;
  /** How a conversation is sent again with a new message. */
  again: (request: string, answer: string, next: string) => string;
  marks: {
    /** What the AI had to leave open, or got wrong because nobody had told it. */
    holes: readonly string[];
    /** What can only come from the player. */
    known: Record<'who' | 'where' | 'why', readonly string[]>;
    /** What the table says where nobody had given a number. */
    honest: readonly string[];
    answers: Record<string, readonly Mark[]>;
    /** The sentence in the letter that an answer comes from. */
    source: string;
    /** In every toast without a fact: it would fit any grandmother. */
    same: readonly string[];
    /** Only about Rosa. */
    own: readonly string[];
    /** What nobody had told the AI. */
    guessed: readonly string[];
    jokes: Partial<Record<string, readonly Mark[]>>;
  };
}
export type ToolId = 'telescope' | 'move' | 'look' | 'lower' | 'search' | 'read' | 'send' | 'sack';
export type PageId = 'old' | 'new' | 'cafe' | 'tide' | 'feast';
/** What the harbour of chapter 3 sends to a real AI, which tools it may use there, and what these tools answer. */
export interface Harbour {
  setup: string;
  sail: string;
  crate: string;
  route: string;
  page: (page: string, question: string) => string;
  pages: Record<PageId, string>;
  post: string;
  letters: readonly string[];
  coal: string;
  tools: Record<ToolId, { name: string; about: string; input?: Record<string, string> }>;
  results: {
    storm: string;
    clear: string;
    moved: string;
    where: (crate: number, mark: number) => string;
    hit: string;
    missed: string;
    sent: string;
    sack: (n: number) => string;
    empty: string;
  };
}
/** One thing that happened in a recorded run: the AI says something, uses a tool, or gets its result. */
export type Step = { say: string } | { use: string; with: Record<string, string | number> } | { got: string };
export interface Run {
  order: string;
  steps: Step[];
}
/** What the player's own helper in chapter 6 is given besides its foundation, and how one can tell that an answer is good. */
export interface HelperPack {
  /** The first line of every instruction. */
  setup: string;
  /** Two versions of the same rule. */
  rules: Record<'short' | 'list', string>;
  projects: Record<Kind, {
    page: string;
    example: string;
    tool: { name: string; about: string; result: string };
    /** A person who decides, as a tool: what the helper passes on, and what comes back. */
    human: { name: string; about: string; input: string; result: string };
    pass: string;
    /** What has to be in a good answer. */
    proof: Record<Extract<Case, 'plain' | 'fact' | 'style'>, string>;
  }>;
  /** How it says that it does not know something. */
  unknown: string;
}
/** One recorded answer, which of its tools it has used for it, and a mark for everything it had been given. */
export interface Helped {
  says: string;
  used?: string[];
  given: string;
}
export interface City {
  lots: number;
  groups: string[];
  words: { w: string; g: number; x: number; z: number; near: string[] }[];
  lost: { w: string; like: Record<string, number> }[];
}
export interface TalkLine {
  who: 'ada' | 'theo';
  /** Expert words stand in braces: {id|how it is said here}. */
  text: string;
}
export interface Reason {
  says: string;
  why: string;
  try: string;
}
/** A spoken line, and when each of its sentences starts, in seconds. */
export interface Spoken {
  text: string[];
  at: number[];
  length: number;
}
/** Words that are part of the scenery or of an experiment. */
export interface Props {
  /** Everyday requests on the river of words. A bar shows where a real chopper cuts. */
  river: readonly string[];
  /** Pieces with their real numbers, on the crates of the chopper, and the words they come from. */
  parcels: readonly (readonly [string, number])[];
  parcelWords: readonly string[];
  /** Three rows of letters on the giant keyboard, and the wide keys around them. */
  keys: readonly [readonly string[], readonly string[], readonly string[]];
  wideKeys: { space: string; shift: string; enter: string };
  printed: { strip: string; sheets: readonly string[] };
  /** The word with two meanings, and how far the light of each word pulls it. */
  spots: { first: string; second: string; word: string; pull: Record<string, number> };
  /** Words without a home in word city, each with what the guide says about it, and the riddle. */
  lost: Record<string, VoiceId>;
  riddle: string;
  /** The name of the street for every group of words. */
  streets: Record<string, string>;
}

export interface Pack {
  text: Text;
  voice: Readonly<Record<VoiceId, string[]>>;
  recordings: Record<string, Spoken>;
  /** Where each word of the machine starts in its recording, and how long it is. */
  words: Record<string, [number, number]>;
  expert: { words: Record<WordId, { word: string; plain: string }>; talk: readonly TalkLine[]; reasons: readonly Reason[] };
  requests: Requests;
  answers: { ai: string; date: string; answers: Record<string, Recording> };
  harbour: Harbour;
  runs: { ai: string; date: string; runs: Record<string, Run> };
  helper: HelperPack;
  helped: { ai: string; date: string; answers: Record<string, Helped> };
  city: City;
  props: Props;
}
