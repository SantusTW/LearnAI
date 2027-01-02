/** The game's side of the picture AI: orders a picture, and gets it step by step. */
import type { Dots } from '../data/drawings.ts';
import { STEPS, type Wish } from './painter.ts';
import type { Order, PainterName, Stroke } from './painter-worker.ts';

/** How much weight the words get. */
export const STRONG = 1.6;

/** A picture that is being painted. Every step can be waited for. */
export class Painting {
  readonly strokes: Dots[] = [];
  private readonly waiting = new Map<number, (d: Dots) => void>();

  add(step: number, dots: Dots): void {
    this.strokes[step] = dots;
    this.waiting.get(step)?.(dots);
  }
  /** The picture after this many steps. 0 is only noise. */
  step(n: number): Promise<Dots> {
    const there = this.strokes[n];
    return there ? Promise.resolve(there) : new Promise((ok) => this.waiting.set(n, ok));
  }
  get whole(): Promise<Dots> {
    return this.step(STEPS);
  }
}

export class Easel {
  private worker: Worker | null = null;
  private readonly loaded = new Map<PainterName, Promise<void>>();
  private readonly open = new Map<number, Painting>();
  private count = 0;

  private load(name: PainterName): Promise<void> {
    if (!this.worker) {
      this.worker = new Worker(new URL('./painter-worker.ts', import.meta.url), { type: 'module' });
      this.worker.onmessage = ({ data }: MessageEvent<Stroke>) => this.open.get(data.id)?.add(data.step, data.dots);
    }
    const { worker } = this;
    let job = this.loaded.get(name);
    if (!job) {
      job = (async () => {
        const file = `painter-${name === 'first' ? 1 : 2}.bin`;
        const res = await fetch(import.meta.env.BASE_URL + file);
        if (!res.ok) throw new Error(`${file}, ${res.status}`);
        worker.postMessage({ load: name, data: await res.arrayBuffer() } satisfies Order);
      })();
      this.loaded.set(name, job);
    }
    return job;
  }
  /** Fetches a picture AI before it is needed. */
  prepare(name: PainterName): void {
    void this.load(name);
  }
  /** `over`: a picture that is painted once more, instead of a new one. */
  paint(wish: Wish, seed: number, painter: PainterName = 'first', strong = STRONG, over?: Dots): Painting {
    const id = ++this.count;
    const p = new Painting();
    this.open.set(id, p);
    void this.load(painter).then(() => this.worker?.postMessage({ id, painter, wish, seed, strong, ...(over ? { over } : {}) } satisfies Order));
    void p.whole.then(() => this.open.delete(id));
    return p;
  }
  /** The player has left the studio. Coming back, everything is fetched again. */
  end(): void {
    this.worker?.terminate();
    this.worker = null;
    this.loaded.clear();
    this.open.clear();
  }
}
/** One for the whole studio: nobody orders two pictures at the same moment. */
export const easel = new Easel();
