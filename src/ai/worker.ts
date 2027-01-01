/** Runs the small models in the background, so the world never stutters while they learn. */
import { type BookId, readBooksIn } from '../data/books.ts';
import type { Lang } from '../text/pack.ts';
import { Brain, type Candidate, type Look, type SlowGuess } from './brain.ts';
import { unpackInto } from './packed.ts';

export type BrainName = 'trained' | 'fresh' | 'mine';
export interface Calls {
  load: { args: { data: ArrayBuffer }; result: null };
  next: { args: { brain: BrainName; text: string; top: number }; result: Candidate[] };
  say: { args: { brain: BrainName; text: string; count: number; boldness: number }; result: string };
  look: { args: { brain: BrainName; text: string; boldness: number }; result: Look };
  give: { args: { brain: BrainName; book: BookId }; result: null };
  study: { args: { brain: BrainName; steps: number }; result: number };
  empty: { args: { brain: BrainName; seed: number }; result: null };
  score: { args: { brain: BrainName }; result: number };
  tryLine: { args: { brain: BrainName; start: string; word: string }; result: SlowGuess };
  knobs: { args: { brain: BrainName }; result: number[] };
}
export type CallName = keyof Calls;
export interface Request<K extends CallName = CallName> {
  id: number;
  name: K;
  args: Calls[K]['args'];
}

// The name of this thread says which language it reads.
readBooksIn(self.name as Lang);
const brains: Record<BrainName, Brain> = { trained: new Brain(7), fresh: new Brain(3), mine: new Brain(5) };

const handlers: { [K in CallName]: (a: Calls[K]['args']) => Calls[K]['result'] } = {
  load: ({ data }) => (unpackInto(data, brains.trained.model.weights), null),
  next: ({ brain, text, top }) => brains[brain].next(text, top),
  say: ({ brain, text, count, boldness }) => brains[brain].say(text, count, boldness),
  look: ({ brain, text, boldness }) => brains[brain].look(text, boldness),
  give: ({ brain, book }) => (brains[brain].give(book), null),
  study: ({ brain, steps }) => brains[brain].study(steps),
  empty: ({ brain, seed }) => (brains[brain].empty(seed), null),
  score: ({ brain }) => brains[brain].score(),
  tryLine: ({ brain, start, word }) => brains[brain].tryLine(start, word),
  knobs: ({ brain }) => brains[brain].knobs(),
};

self.onmessage = (e: MessageEvent<Request>) => {
  const { id, name, args } = e.data;
  try {
    const result = (handlers[name] as (a: unknown) => unknown)(args);
    self.postMessage({ id, result });
  } catch (err) {
    self.postMessage({ id, error: err instanceof Error ? err.message : String(err) });
  }
};
