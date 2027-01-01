/** Chapter 4: the picture AI that has learned from adverts, and the seal that nobody can see. */
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { STRONG } from '../../src/ai/easel.ts';
import { Painter, STEPS, type Wish } from '../../src/ai/painter.ts';
import { makeRng } from '../../src/ai/rng.ts';
import { CERTAIN, stamp, strength } from '../../src/ai/seal.ts';
import { type Dots, draw, photo, SIDE, SUBJECTS } from '../../src/data/drawings.ts';

const load = (n: 1 | 2) => {
  const b = readFileSync(`public/painter-${n}.bin`);
  return new Painter(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer);
};
const first = load(1);
const paint = (p: Painter, wish: Wish, seed: number, strong = STRONG, over?: Dots, from?: number): Dots => [...p.paint(wish, seed, strong, STEPS, over, from)].at(-1)!;
const far = (a: Dots, b: Dots): number => {
  let sum = 0;
  for (let i = 0; i < a.length; i++) sum += (a[i]! - b[i]!) ** 2;
  return sum;
};
const clockAt = (hour: number): Wish => ({ subject: 'clock', held: 'nothing', night: false, hour });

/** Many drawn clocks for every hour, as the picture AI has seen them. 0 is ten past ten. */
const clocks = Array.from({ length: 13 }, (_, hour) => {
  const rng = makeRng(hour + 1);
  return Array.from({ length: 120 }, () => draw({ subject: 'clock', hour }, rng));
});
/** What time a painted clock shows: the hour whose drawing comes closest. */
const read = (dots: Dots): number => {
  const near = clocks.map((all) => Math.min(...all.map((d) => far(d, dots))));
  return near.indexOf(Math.min(...near));
};

describe('the small picture AI', () => {
  it('has as many knobs as the darkroom says, and fits into one short download', () => {
    expect(first.knobs).toBeGreaterThan(360_000);
    expect(first.knobs).toBeLessThan(380_000);
  });
  it('makes the same picture from the same noise, another one from other noise, and follows the words', { timeout: 60_000 }, () => {
    const ship: Wish = { subject: 'ship', held: 'nothing', night: false };
    const a = paint(first, ship, 7);
    expect(paint(first, ship, 7)).toEqual(a);
    expect(far(paint(first, ship, 8), a)).toBeGreaterThan(1e5);
    // Of all things it has seen, a ship comes closest.
    const near = SUBJECTS.map((subject) => {
      const rng = makeRng(2);
      return Math.min(...Array.from({ length: 60 }, () => far(draw({ subject, held: 'nothing', night: false, hour: 0, word: 'KINO' }, rng), a)));
    });
    expect(SUBJECTS[near.indexOf(Math.min(...near))]).toBe('ship');
  });
  it('paints ten past ten whatever you ask for, until it has seen other clocks', { timeout: 120_000 }, () => {
    for (const hour of [6, 3]) expect(read(paint(first, clockAt(hour), 21)), `${hour} o'clock`).toBe(0);
    const second = load(2);
    for (const seed of [21, 22, 23]) expect(read(paint(second, clockAt(6), seed)), `seed ${seed}`).toBe(6);
  });
});

describe('the hidden seal', () => {
  const scenes = SUBJECTS.map((subject, i) => draw({ subject, held: 'nothing', night: i % 2 > 0, hour: 0, word: 'KINO' }, makeRng(i + 1)));
  it('is found in every picture that has one, and in no other', () => {
    for (const [i, d] of [...scenes, photo('paper')].entries()) {
      expect(strength(d), `picture ${i}`).toBeLessThan(CERTAIN);
      expect(strength(stamp(d)), `picture ${i}`).toBeGreaterThan(CERTAIN);
    }
  });
  it('can hardly be seen', () => {
    for (const d of scenes) expect(Math.max(...stamp(d).map((v, i) => Math.abs(v - d[i]!)))).toBeLessThanOrEqual(5);
  });
  it('survives a darker picture and a cut, but not being painted again', { timeout: 60_000 }, () => {
    const ship: Wish = { subject: 'ship', held: 'nothing', night: false };
    const plain = paint(first, ship, 3);
    const sealed = stamp(plain);
    expect(strength(plain)).toBeLessThan(CERTAIN);
    expect(strength(sealed)).toBeGreaterThan(CERTAIN);
    expect(strength(sealed.map((v) => v * 0.62))).toBeGreaterThan(CERTAIN);
    expect(strength(sealed.map((v, i) => (i % (SIDE * 3) < 21 || i < SIDE * 21 ? 26 : v)))).toBeGreaterThan(CERTAIN);
    const again = paint(first, ship, 31, 1, sealed, 0.4);
    expect(strength(again)).toBeLessThan(CERTAIN);
    // It still looks like the same picture.
    expect(far(again, sealed)).toBeLessThan(far(paint(first, ship, 8), sealed));
  });
});
