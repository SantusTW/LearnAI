/**
 * The small picture AI of chapter 4: a real diffusion model with 370,000 knobs. It starts with nothing
 * but noise, and in every step it guesses how much of what it sees is noise, and takes a little of it
 * away. It has been trained by scripts/painter.py, and here the same sums run in the browser.
 */
import { type Dots, HELD, type Held, SIDE, type Subject, SUBJECTS } from '../data/drawings.ts';
import { makeRng } from './rng.ts';

/** What the picture should show. Whatever is missing, nobody has said. */
export interface Wish {
  subject?: Subject;
  held?: Held;
  night?: boolean;
  /** 0 is ten past ten, 1 to 12 are full hours. */
  hour?: number;
}
const NOT_SAID = [SUBJECTS.length, HELD.length, 2, 13] as const;
export const wordsOf = ({ subject, held, night, hour }: Wish): readonly number[] => [
  subject === undefined ? NOT_SAID[0] : SUBJECTS.indexOf(subject),
  held === undefined ? NOT_SAID[1] : HELD.indexOf(held),
  night === undefined ? NOT_SAID[2] : Number(night),
  hour ?? NOT_SAID[3],
];

/** How many steps lead from noise to a picture. */
export const STEPS = 24;
const WIDE = 64;
/** What goes into every layer, what comes out, and in what size of picture it works. */
const LAYERS = [[3, 32, 32], [32, 32, 32], [32, 48, 32], [48, 48, 16], [48, 64, 16], [64, 64, 8], [64, 64, 8], [64, 64, 8], [112, 48, 16], [48, 48, 16], [80, 32, 32], [32, 32, 32], [32, 3, 32]] as const;
const HALVES = new Set([2, 4]);

interface Table { name: string; shape: number[]; scale: number[] }
const silu = (x: number) => x / (1 + Math.exp(-x));

/** Every number moves to its neighbours, 3 by 3, with a weight for each of them. */
function conv(from: Float32Array, ins: number, outs: number, side: number, stride: 1 | 2, weight: Float32Array, bias: Float32Array): Float32Array {
  const wide = side + 2;
  const padded = new Float32Array(ins * wide * wide);
  for (let c = 0; c < ins; c++) for (let y = 0; y < side; y++) {
    const at = (c * side + y) * side;
    padded.set(from.subarray(at, at + side), (c * wide + y + 1) * wide + 1);
  }
  const small = side / stride;
  const size = small * small;
  const to = new Float32Array(outs * size);
  for (let o = 0; o < outs; o++) {
    const sum = to.subarray(o * size, (o + 1) * size).fill(bias[o]!);
    for (let i = 0; i < ins; i++) for (let k = 0; k < 3; k++) {
      const w = (o * ins + i) * 9 + k * 3;
      const a = weight[w]!;
      const b = weight[w + 1]!;
      const c = weight[w + 2]!;
      for (let y = 0; y < small; y++) {
        let p = (i * wide + y * stride + k) * wide;
        const end = (y + 1) * small;
        for (let q = y * small; q < end; q++, p += stride) sum[q]! += a * padded[p]! + b * padded[p + 1]! + c * padded[p + 2]!;
      }
    }
  }
  return to;
}
/** Twice as large, and side by side with a picture of that size from before. */
function grow(from: Float32Array, channels: number, side: number, beside: Float32Array): Float32Array {
  const large = side * 2;
  const to = new Float32Array(channels * large * large + beside.length);
  for (let c = 0, q = 0; c < channels; c++) for (let y = 0; y < large; y++) for (let x = 0; x < large; x++) to[q++] = from[(c * side + (y >> 1)) * side + (x >> 1)]!;
  to.set(beside, channels * large * large);
  return to;
}
function linear(x: Float32Array, weight: Float32Array, bias: Float32Array): Float32Array {
  return bias.map((b, o) => {
    let sum = b;
    for (let i = 0; i < x.length; i++) sum += x[i]! * weight[o * x.length + i]!;
    return sum;
  });
}

export class Painter {
  private readonly tables = new Map<string, Float32Array>();
  /** How many numbers it has learned. */
  readonly knobs: number;

  /** Reads what scripts/painter.py has kept: a list of tables, and then all numbers as small whole ones. */
  constructor(data: ArrayBuffer) {
    const head = new DataView(data).getUint32(0, true);
    const list = JSON.parse(new TextDecoder().decode(new Uint8Array(data, 4, head))) as Table[];
    const small = new Int8Array(data, 4 + head);
    let at = 0;
    for (const { name, shape, scale } of list) {
      const size = shape.reduce((a, b) => a * b, 1);
      const row = size / scale.length;
      const x = new Float32Array(size);
      for (let i = 0; i < size; i++) x[i] = small[at + i]! * scale[Math.floor(i / row)]!;
      this.tables.set(name, x);
      at += size;
    }
    this.knobs = at;
  }
  private get(name: string): Float32Array {
    return this.tables.get(name)!;
  }

  /** One look at a picture: in which direction does the noise lie? `t` says how noisy it is, 1 is only noise. */
  look(x: Float32Array, t: number, words: readonly number[]): Float32Array {
    const time = new Float32Array(WIDE);
    for (let i = 0; i < WIDE / 2; i++) {
      const a = t * 1000 * Math.exp(i * (-Math.log(1000) / (WIDE / 2 - 1)));
      time[i] = Math.sin(a);
      time[i + WIDE / 2] = Math.cos(a);
    }
    const e = linear(linear(time, this.get('t1.weight'), this.get('t1.bias')).map(silu), this.get('t2.weight'), this.get('t2.bias'));
    words.forEach((w, i) => {
      const table = this.get(`words.${i}.weight`);
      for (let j = 0; j < WIDE; j++) e[j]! += table[w * WIDE + j]!;
    });
    for (let j = 0; j < WIDE; j++) e[j] = silu(e[j]!);

    const layer = (i: number, from: Float32Array): Float32Array => {
      const [ins, outs, side] = LAYERS[i]!;
      const to = conv(from, ins, outs, side, HALVES.has(i) ? 2 : 1, this.get(`convs.${i}.weight`), this.get(`convs.${i}.bias`));
      if (i === LAYERS.length - 1) return to;
      const hear = linear(e, this.get(`hear.${i}.weight`), this.get(`hear.${i}.bias`));
      const size = to.length / outs;
      for (let o = 0; o < outs; o++) {
        const factor = 1 + hear[o]!;
        const shift = hear[o + outs]!;
        for (let q = o * size; q < (o + 1) * size; q++) {
          const v = to[q]! * factor + shift;
          to[q] = v / (1 + Math.exp(-v));
        }
      }
      return to;
    };
    const a = layer(1, layer(0, x));
    const b = layer(3, layer(2, a));
    const c = layer(4, b);
    for (const i of [5, 6, 7]) {
      const more = layer(i, c);
      for (let q = 0; q < c.length; q++) c[q]! += more[q]!;
    }
    const d = layer(9, layer(8, grow(c, 64, 8, b)));
    return layer(12, layer(11, layer(10, grow(d, 48, 16, a))));
  }

  /**
   * The picture after every step, from pure noise to the end. The same seed gives the same noise.
   * `over` is a picture to paint again: it only gets noisy up to `from`, so that most of it stays.
   */
  *paint(wish: Wish, seed: number, strong = 1, steps = STEPS, over?: Dots, from = 1): Generator<Dots> {
    const words = wordsOf(wish);
    let x = noise(seed);
    if (over) {
      const [a, b] = [Math.cos(from * Math.PI / 2), Math.sin(from * Math.PI / 2)];
      const old = numbersOf(over);
      x = x.map((n, i) => old[i]! * a + n * b);
    }
    yield dotsOf(x);
    for (let s = 0; s < steps; s++) {
      const [t0, t1] = [from * (1 - s / steps), from * (1 - (s + 1) / steps)];
      const v = this.look(x, t0, words);
      // Compared with what it would paint without any words, the words can be given more weight.
      if (strong !== 1) this.look(x, t0, NOT_SAID).forEach((free, i) => (v[i] = free + (v[i]! - free) * strong));
      const [a, b, c, d] = [Math.cos(t0 * Math.PI / 2), Math.sin(t0 * Math.PI / 2), Math.cos(t1 * Math.PI / 2), Math.sin(t1 * Math.PI / 2)];
      const last = s === steps - 1;
      x = x.map((now, i) => {
        const clean = Math.min(1, Math.max(-1, now * a - v[i]! * b));
        return last ? clean : clean * c + ((now - clean * a) / b) * d;
      });
      yield dotsOf(x);
    }
  }
}

/** Random dots, as on a television without a programme. */
export function noise(seed: number): Float32Array {
  const rng = makeRng(seed);
  return Float32Array.from({ length: 3 * SIDE * SIDE }, () => Math.sqrt(-2 * Math.log(1 - rng())) * Math.cos(2 * Math.PI * rng()));
}
/** From dots with three colours each to one picture per colour, in numbers from -1 to 1. */
function numbersOf(dots: Dots): Float32Array {
  const size = SIDE * SIDE;
  return Float32Array.from({ length: size * 3 }, (_, i) => dots[(i % size) * 3 + Math.floor(i / size)]! / 127.5 - 1);
}
/** From one picture per colour to dots with three colours each. */
function dotsOf(x: Float32Array): Dots {
  const size = SIDE * SIDE;
  const dots = new Uint8ClampedArray(size * 3);
  for (let i = 0; i < size; i++) for (let c = 0; c < 3; c++) dots[i * 3 + c] = (x[c * size + i]! + 1) * 127.5;
  return dots;
}
