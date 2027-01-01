/**
 * The books that the machine can read. Short, simple stories written for this
 * game: each book has its own cast, places and habits, so what the machine has
 * read can be heard in what it says. Every language has its own stories.
 */
import { END, type Alphabet } from '../ai/chopper.ts';
import { makeRng } from '../ai/rng.ts';
import { books as german } from '../text/de/books.ts';
import { books as english } from '../text/en/books.ts';
import type { Lang } from '../text/pack.ts';
import type { Story } from './stories.ts';

export type BookId = 'farm' | 'pirate' | 'space' | 'kitchen';
export const BOOK_IDS: readonly BookId[] = ['farm', 'pirate', 'space', 'kitchen'];
export interface Books extends Alphabet {
  writers: Record<BookId, Story>;
}
const ALL: Record<Lang, Books> = { en: english, de: german };
let now: Books = english;
/** Also needed in the background thread, which has its own memory. */
export function readBooksIn(lang: Lang): void {
  now = ALL[lang];
  own = undefined;
}
export const alphabet = (): Alphabet => now;
/** All words of a text, without spaces and signs. */
export const wordsOf = (text: string): string[] => text.match(/\p{L}+/gu) ?? [];

const STORIES_PER_BOOK = 70;

/** Every story of a book, each a list of sentences. Always the same for the same book. */
export function storiesOf(book: BookId): string[][] {
  const rng = makeRng(1000 + BOOK_IDS.indexOf(book));
  return Array.from({ length: STORIES_PER_BOOK }, () => now.writers[book](rng));
}

/** The text as the machine reads it, with a mark between stories. */
export function textOf(books: readonly BookId[]): string {
  return books.flatMap((b) => storiesOf(b).map((s) => END + ' ' + s.join(' '))).join('') + END;
}

let own: Map<string, BookId> | undefined;
/** Words that appear in one book only, such as "captain" or "rocket". */
function ownWords(): Map<string, BookId> {
  if (own) return own;
  const homes = new Map<string, Set<BookId>>();
  for (const book of BOOK_IDS) {
    for (const w of wordsOf(textOf([book]))) {
      if (!homes.has(w)) homes.set(w, new Set());
      homes.get(w)!.add(book);
    }
  }
  own = new Map();
  for (const [w, books] of homes) if (books.size === 1) own.set(w, [...books][0]!);
  return own;
}

/** Which book does a text sound like? Share of its telling words per book, 0 to 1. */
export function voiceOf(text: string): Record<BookId, number> {
  const count: Record<BookId, number> = { farm: 0, pirate: 0, space: 0, kitchen: 0 };
  let total = 0;
  for (const w of wordsOf(now.small ? text.toLowerCase() : text)) {
    const book = ownWords().get(w);
    if (book) {
      count[book]++;
      total++;
    }
  }
  if (total > 0) for (const b of BOOK_IDS) count[b] /= total;
  return count;
}

/** Short sentences of a book, split before their last word, for learning in slow motion. */
export function linesOf(book: BookId, count: number): { start: string; word: string }[] {
  const found = new Map<string, { start: string; word: string }>();
  for (const s of storiesOf(book).flat()) {
    const m = /^((?:\p{L}+ ){3,5})(\p{L}{3,})\.$/u.exec(s);
    // Every covered word only once, so that each guess is a new one.
    if (m && !found.has(m[2]!)) found.set(m[2]!, { start: m[1]!.trim(), word: m[2]! });
  }
  return [...found.values()].slice(0, count);
}
