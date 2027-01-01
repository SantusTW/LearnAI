/** Ties chopper, books and model together. Runs in the training thread and in tests. */
import { alphabet, BOOK_IDS, textOf, type BookId } from '../data/books.ts';
import { type Alphabet, Chopper, END_ID, pretty } from './chopper.ts';
import { choose, DEFAULT_SHAPE, Lessons, temper, TinyModel } from './model.ts';
import { makeRng, type Rng } from './rng.ts';

export const BATCH = 32;
export const LEARN_RATE = 0.006;

const shared = new Map<Alphabet, Chopper>();
/** The one chopper everybody uses. It learned its pieces from all books of this language. */
export function sharedChopper(): Chopper {
  const a = alphabet();
  if (!shared.has(a)) shared.set(a, Chopper.learn(a, textOf(BOOK_IDS), 2000, 1));
  return shared.get(a)!;
}

export const KNOBS = 8;
/** Small corrections, so that a single guess helps a little and not at once. */
const SLOW_RATE = 0.004;

export interface SlowGuess {
  guess: string;
  /** Chance of the real word before and after the correction. */
  before: number;
  after: number;
  knobs: number[];
}
export interface Candidate {
  id: number;
  piece: string;
  chance: number;
}

/** Everything that happens inside for one single new piece. */
export interface Look {
  /** The pieces it looks at, oldest first: number, place, and how much it matters for the next piece (0 to 1). */
  seen: { id: number; piece: string; place: number[]; weight: number }[];
  /** What lights up inside, from -1 to 1. */
  cells: number[];
  /** The likeliest pieces, tallest first, and always the one that was picked. */
  chances: { piece: string; chance: number; picked: boolean }[];
  /** The text with the new piece, or null at the end of a story. */
  text: string | null;
}

export class Brain {
  readonly chopper = sharedChopper();
  readonly model: TinyModel;
  private books: BookId[] = [];
  private lessons: Lessons | undefined;
  private rng: Rng;

  constructor(seed = 1) {
    this.rng = makeRng(seed);
    this.model = new TinyModel({ vocab: this.chopper.size, ...DEFAULT_SHAPE }, this.rng);
  }

  get read(): readonly BookId[] {
    return this.books;
  }

  empty(seed?: number): void {
    if (seed !== undefined) this.rng = makeRng(seed);
    this.books = [];
    this.lessons = undefined;
    this.model.forget(this.rng);
  }

  give(book: BookId): void {
    if (!this.books.includes(book)) this.books.push(book);
    this.lessons = new Lessons(this.chopper.chop(textOf(this.books)), this.rng);
  }

  /** Pieces in everything it has been given, for progress and pacing. */
  get textLength(): number {
    return this.lessons?.ids.length ?? 0;
  }

  /** Learn for a number of steps. Returns the average mistake over them. */
  study(steps: number, rate = LEARN_RATE): number {
    if (!this.lessons) return NaN;
    let sum = 0;
    for (let i = 0; i < steps; i++) {
      sum += this.model.trainBatch(this.lessons.ids, this.lessons.next(BATCH), rate);
    }
    return sum / steps;
  }

  /** Of 100 pieces of its books, how many does it guess right at the first try? */
  score(): number {
    if (!this.lessons) return 0;
    const { ids } = this.lessons;
    const at = this.lessons.sample(400);
    const hits = at.filter((i) => {
      const p = this.model.predictAt(ids, i);
      let best = 0;
      for (let k = 1; k < p.length; k++) if (p[k]! > p[best]!) best = k;
      return best === ids[i];
    });
    return Math.round((hits.length / at.length) * 100);
  }

  /** One guess in slow motion: guess the covered word, look at it, correct a little. */
  tryLine(start: string, word: string): SlowGuess {
    const ids = [END_ID, ...this.chopper.chop(asContinuation(start + ' ' + word))];
    const at = ids.length - 1;
    const words = realWords(this.chopper);
    const p = this.model.predictAt(ids, at);
    const before = p[ids[at]!]!;
    let guess = -1;
    for (const id of words) if (guess < 0 || p[id]! > p[guess]!) guess = id;
    this.model.trainBatch(ids, [at], SLOW_RATE);
    const after = this.model.predictAt(ids, at)[ids[at]!]!;
    return { guess: this.chopper.pieces[guess]!.trim(), before, after, knobs: this.knobs() };
  }

  /** A few of the real settings, to show on the machine. */
  knobs(): number[] {
    const w = this.model.weights;
    return Array.from({ length: KNOBS }, (_, i) => w[Math.floor(((i + 0.5) / KNOBS) * w.length)]!);
  }

  say(start: string, count = 24, boldness = 0.7): string {
    const ids = this.chopper.chop(asContinuation(start));
    const added = this.model.write([END_ID, ...ids], count, boldness, this.rng);
    return pretty(this.chopper.glue([...ids, ...added]));
  }

  /** Writes one piece, and shows everything on the way. */
  look(text: string, boldness: number, top = 5): Look {
    const { model, chopper } = this;
    const ids = this.chopper.chop(asContinuation(text));
    const start = Math.max(0, ids.length - model.shape.context);
    const p = Float64Array.from(model.predict([END_ID, ...ids]));
    const cells = model.inside;
    // How much would the answer change if this piece were missing?
    const weights = ids.slice(start).map((_, i) => {
      const without = [END_ID, ...ids];
      without[1 + start + i] = END_ID;
      const q = model.predict(without);
      let sum = 0;
      for (let k = 0; k < p.length; k++) sum += Math.abs(p[k]! - q[k]!);
      return sum / 2;
    });
    const most = Math.max(...weights, 1e-6);
    const tall = temper(p, boldness);
    const next = choose(p, boldness, this.rng);
    const order = tall.map((_, id) => id).sort((a, b) => tall[b]! - tall[a]!).slice(0, top);
    if (!order.includes(next)) order[top - 1] = next;
    return {
      seen: ids.slice(start).map((id, i) => ({ id, piece: chopper.pieces[id]!.trim(), place: Array.from(model.place(id)), weight: weights[i]! / most })),
      cells,
      chances: order.map((id) => ({ piece: id === END_ID ? '' : chopper.pieces[id]!.trim(), chance: tall[id]!, picked: id === next })),
      text: next === END_ID ? null : chopper.glue([...ids, next]).trim(),
    };
  }

  /** The likeliest next pieces after some text. */
  next(text: string, top: number): Candidate[] {
    const p = this.model.predict([END_ID, ...this.chopper.chop(asContinuation(text))]);
    return Array.from(p, (chance, id) => ({ id, chance, piece: this.chopper.pieces[id]! }))
      .sort((a, b) => b.chance - a.chance)
      .slice(0, top);
  }
}

/** Whole words of the books, the only ones the machine may guess in slow motion. */
const wordIds = new WeakMap<Chopper, Set<number>>();
function realWords(chopper: Chopper): Set<number> {
  if (!wordIds.has(chopper)) wordIds.set(chopper, new Set((textOf(BOOK_IDS).match(/ \p{L}+/gu) ?? []).map((w) => chopper.idOf(w)!)));
  return wordIds.get(chopper)!;
}

/** In the books every word follows a space, so a prompt has to start with one too. */
function asContinuation(text: string): string {
  const t = text.trim();
  return t === '' ? '' : ' ' + t;
}
