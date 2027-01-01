/**
 * A real, very small language model.
 *
 * It looks at the last few pieces of text and gives every piece it knows a
 * chance of coming next. Large chat AIs do the same job with a different inner
 * design (transformers) and billions of numbers instead of about sixty thousand.
 *
 *   last pieces -> number lists (embeddings) -> hidden layer -> chance per piece
 */
import { END_ID } from './chopper.ts';
import type { Rng } from './rng.ts';

type Numbers = Float32Array | Float64Array;

export interface ModelShape {
  vocab: number;
  context: number;
  dims: number;
  hidden: number;
}

export const DEFAULT_SHAPE = { context: 6, dims: 16, hidden: 64 } as const;

export class TinyModel {
  readonly shape: ModelShape;
  /** All settings ("weights") of the model in one list. */
  readonly weights: Numbers;
  private readonly grads: Numbers;
  private readonly m: Numbers;
  private readonly v: Numbers;
  private steps = 0;

  // Where each part starts inside `weights`.
  private readonly atW1: number;
  private readonly atB1: number;
  private readonly atW2: number;
  private readonly atB2: number;

  private readonly x: Numbers;
  private readonly h: Numbers;
  private readonly p: Numbers;
  private readonly dh: Numbers;
  private readonly dx: Numbers;
  /** The pieces it is looking at. */
  private readonly seen: Int32Array;

  constructor(shape: ModelShape, rng: Rng, Kind: Float32ArrayConstructor | Float64ArrayConstructor = Float32Array) {
    this.shape = shape;
    const { vocab, context, dims, hidden } = shape;
    const input = context * dims;
    this.atW1 = vocab * dims;
    this.atB1 = this.atW1 + input * hidden;
    this.atW2 = this.atB1 + hidden;
    this.atB2 = this.atW2 + hidden * vocab;
    const total = this.atB2 + vocab;
    this.weights = new Kind(total);
    this.grads = new Kind(total);
    this.m = new Kind(total);
    this.v = new Kind(total);
    this.x = new Kind(input);
    this.h = new Kind(hidden);
    this.p = new Kind(vocab);
    this.dh = new Kind(hidden);
    this.dx = new Kind(input);
    this.seen = new Int32Array(context);
    this.forget(rng);
  }

  /** Empty the machine: random settings, nothing learned. */
  forget(rng: Rng): void {
    const { context, dims, hidden } = this.shape;
    const spread = (n: number) => (rng() * 2 - 1) * Math.sqrt(3 / n);
    const w = this.weights;
    for (let i = 0; i < this.atW1; i++) w[i] = spread(dims);
    for (let i = this.atW1; i < this.atB1; i++) w[i] = spread(context * dims);
    for (let i = this.atB1; i < this.atW2; i++) w[i] = 0;
    for (let i = this.atW2; i < this.atB2; i++) w[i] = spread(hidden) * 0.5;
    for (let i = this.atB2; i < w.length; i++) w[i] = 0;
    this.m.fill(0);
    this.v.fill(0);
    this.steps = 0;
  }

  /** Chance of every piece to come next. The result is reused by the next call. */
  predict(before: readonly number[]): Numbers {
    return this.run(before, before.length);
  }

  /** What lit up inside at the last prediction, from -1 to 1. */
  get inside(): number[] {
    return Array.from(this.h);
  }
  /** The place of a piece: its list of numbers. */
  place(id: number): Numbers {
    const { dims } = this.shape;
    return this.weights.subarray(id * dims, (id + 1) * dims);
  }

  /** Chances for the piece at a place inside a longer text. */
  predictAt(ids: ArrayLike<number>, at: number): Numbers {
    return this.run(ids, at);
  }

  /** The pieces before a place. With a new story, everything from the last one is forgotten. */
  private look(ids: ArrayLike<number>, end: number): void {
    let over = false;
    for (let c = this.seen.length - 1, at = end - 1; c >= 0; c--, at--) {
      over ||= at < 0 || ids[at] === END_ID;
      this.seen[c] = over ? END_ID : ids[at]!;
    }
  }

  private run(ids: ArrayLike<number>, end: number): Numbers {
    const { vocab, context, dims, hidden } = this.shape;
    const { weights: w, x, h, p } = this;
    this.look(ids, end);
    for (let c = 0; c < context; c++) {
      const id = this.seen[c]!;
      for (let d = 0; d < dims; d++) x[c * dims + d] = w[id * dims + d]!;
    }
    const input = context * dims;
    for (let j = 0; j < hidden; j++) {
      let sum = w[this.atB1 + j]!;
      const row = this.atW1 + j * input;
      for (let i = 0; i < input; i++) sum += w[row + i]! * x[i]!;
      h[j] = Math.tanh(sum);
    }
    let max = -Infinity;
    for (let k = 0; k < vocab; k++) {
      let sum = w[this.atB2 + k]!;
      const row = this.atW2 + k * hidden;
      for (let j = 0; j < hidden; j++) sum += w[row + j]! * h[j]!;
      p[k] = sum;
      if (sum > max) max = sum;
    }
    let total = 0;
    for (let k = 0; k < vocab; k++) total += p[k] = Math.exp(p[k]! - max);
    for (let k = 0; k < vocab; k++) p[k]! /= total;
    return p;
  }

  /** How wrong the model is about piece `at`: 0 is perfect, higher is worse. */
  private learnFrom(ids: ArrayLike<number>, at: number): number {
    const { vocab, context, dims, hidden } = this.shape;
    const { weights: w, grads: g, x, h, dh, dx } = this;
    const p = this.run(ids, at);
    const target = ids[at]!;
    const loss = -Math.log(Math.max(p[target]!, 1e-12));

    dh.fill(0);
    for (let k = 0; k < vocab; k++) {
      const err = p[k]! - (k === target ? 1 : 0);
      g[this.atB2 + k]! += err;
      const row = this.atW2 + k * hidden;
      for (let j = 0; j < hidden; j++) {
        dh[j]! += err * w[row + j]!;
        g[row + j]! += err * h[j]!;
      }
    }
    dx.fill(0);
    const input = context * dims;
    for (let j = 0; j < hidden; j++) {
      const err = dh[j]! * (1 - h[j]! * h[j]!);
      g[this.atB1 + j]! += err;
      const row = this.atW1 + j * input;
      for (let i = 0; i < input; i++) {
        dx[i]! += err * w[row + i]!;
        g[row + i]! += err * x[i]!;
      }
    }
    for (let c = 0; c < context; c++) {
      const id = this.seen[c]!;
      for (let d = 0; d < dims; d++) g[id * dims + d]! += dx[c * dims + d]!;
    }
    return loss;
  }

  /** One learning step on a handful of examples. Returns the average mistake. */
  trainBatch(ids: ArrayLike<number>, positions: readonly number[], rate: number): number {
    const loss = this.gradients(ids, positions);
    const { weights: w, grads: g, m, v } = this;
    const t = ++this.steps;
    const fixM = 1 - 0.9 ** t;
    const fixV = 1 - 0.999 ** t;
    const step = (rate * Math.sqrt(fixV)) / fixM;
    for (let i = 0; i < w.length; i++) {
      const gi = g[i]!;
      m[i] = 0.9 * m[i]! + 0.1 * gi;
      v[i] = 0.999 * v[i]! + 0.001 * gi * gi;
      w[i]! -= (step * m[i]!) / (Math.sqrt(v[i]!) + 1e-8);
    }
    return loss;
  }

  /** Average mistake and its slope for every setting. Exposed for the tests. */
  gradients(ids: ArrayLike<number>, positions: readonly number[]): number {
    this.grads.fill(0);
    let loss = 0;
    for (const at of positions) loss += this.learnFrom(ids, at);
    const scale = 1 / positions.length;
    for (let i = 0; i < this.grads.length; i++) this.grads[i]! *= scale;
    return loss * scale;
  }

  gradientAt(i: number): number {
    return this.grads[i]!;
  }

  /** Average mistake without learning anything. */
  mistake(ids: ArrayLike<number>, positions: readonly number[]): number {
    let loss = 0;
    for (const at of positions) loss -= Math.log(Math.max(this.run(ids, at)[ids[at]!]!, 1e-12));
    return loss / positions.length;
  }

  /**
   * Write on, one piece at a time. `boldness` 0 always takes the likeliest
   * piece; 1 follows the chances; more than 1 takes more risks.
   */
  write(start: readonly number[], count: number, boldness: number, rng: Rng, stopAtEnd = true): number[] {
    const ids = [...start];
    const added: number[] = [];
    for (let n = 0; n < count; n++) {
      const next = choose(this.predict(ids), boldness, rng);
      if (stopAtEnd && next === END_ID) break;
      ids.push(next);
      added.push(next);
    }
    return added;
  }
}

/** The chances after the "how daring" setting: low makes the tallest taller, high makes all more alike. */
export function temper(chances: ArrayLike<number>, boldness: number): number[] {
  const power = 1 / boldness;
  let top = 0;
  for (let i = 0; i < chances.length; i++) top = Math.max(top, chances[i]!);
  const scaled = Array.from(chances, (p) => Math.pow(p / top, power));
  const total = scaled.reduce((a, b) => a + b, 0);
  return scaled.map((s) => s / total);
}
export function choose(chances: ArrayLike<number>, boldness: number, rng: Rng): number {
  let best = 0;
  for (let i = 1; i < chances.length; i++) if (chances[i]! > chances[best]!) best = i;
  if (boldness <= 0) return best;
  const scaled = temper(chances, boldness);
  let r = rng();
  for (let i = 0; i < scaled.length; i++) {
    r -= scaled[i]!;
    if (r <= 0) return i;
  }
  return best;
}

/** Goes through all positions of a text in random order, a batch at a time. */
export class Lessons {
  readonly ids: Int32Array;
  private readonly order: number[];
  private at = 0;
  private readonly rng: Rng;

  constructor(ids: readonly number[], rng: Rng) {
    this.ids = Int32Array.from(ids);
    this.order = Array.from({ length: Math.max(0, ids.length - 1) }, (_, i) => i + 1);
    this.rng = rng;
    this.shuffle();
  }

  private shuffle(): void {
    for (let i = this.order.length - 1; i > 0; i--) {
      const j = Math.floor(this.rng() * (i + 1));
      [this.order[i], this.order[j]] = [this.order[j]!, this.order[i]!];
    }
    this.at = 0;
  }

  next(size: number): number[] {
    if (this.at + size > this.order.length) this.shuffle();
    const batch = this.order.slice(this.at, this.at + size);
    this.at += size;
    return batch;
  }

  sample(size: number): number[] {
    return this.order.slice(0, size);
  }
}
