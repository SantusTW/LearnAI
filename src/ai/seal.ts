/**
 * A hidden seal for pictures, as in chapter 4. Every dot gets a tiny bit brighter or darker, in a pattern
 * that only the lantern knows. Nobody can see it, but over a thousand dots together it cannot be chance.
 */
import type { Dots } from '../data/drawings.ts';
import { makeRng } from './rng.ts';

const KEY = 20270101;
/** So much every dot changes, of 255. */
const FAINT = 5;
/** From here on, it cannot be chance. Counted in standard deviations. */
export const CERTAIN = 5;

/** Brighter or darker, for every dot. */
function pattern(side: number): Int8Array {
  const rng = makeRng(KEY + side);
  return Int8Array.from({ length: side * side }, () => (rng() < 0.5 ? -1 : 1));
}
export function stamp(dots: Dots): Dots {
  const side = Math.sqrt(dots.length / 3);
  const p = pattern(side);
  return dots.map((v, i) => v + p[Math.floor(i / 3)]! * FAINT);
}
/** What is left of a picture when everything big in it is taken away: the small differences to the neighbours. */
function fine(dots: Dots, side: number): Float32Array {
  const gray = Float32Array.from({ length: side * side }, (_, i) => dots[i * 3]! + dots[i * 3 + 1]! + dots[i * 3 + 2]!);
  return gray.map((v, i) => {
    const [x, y] = [i % side, Math.floor(i / side)];
    const near = [[-1, 0], [1, 0], [0, -1], [0, 1]].flatMap(([a, b]) => (x + a! < 0 || x + a! >= side || y + b! < 0 || y + b! >= side ? [] : [gray[(y + b!) * side + x + a!]!])).sort((a, b) => a - b);
    // Two of the four in the middle, so that the edges of things do not count as much.
    const middle = near.length > 2 ? near.slice(1, -1) : near;
    const d = v - middle.reduce((a, b) => a + b, 0) / middle.length;
    // No single dot may decide everything.
    return Math.max(-60, Math.min(60, d));
  });
}
/** How sure the lantern is that the seal is there. Around 0 without a seal. */
export function strength(dots: Dots): number {
  const side = Math.sqrt(dots.length / 3);
  const p = pattern(side);
  const d = fine(dots, side);
  let sum = 0;
  let power = 1e-6;
  d.forEach((v, i) => {
    sum += v * p[i]!;
    power += v * v;
  });
  return sum / Math.sqrt(power);
}
export const isSealed = (dots: Dots): boolean => strength(dots) > CERTAIN;

/** What one sees in the light of the lantern: only the small differences, made large. */
export function underLantern(dots: Dots): Dots {
  const side = Math.sqrt(dots.length / 3);
  const d = fine(dots, side);
  const out = new Uint8ClampedArray(dots.length);
  d.forEach((v, i) => {
    const k = Math.max(-1, Math.min(1, v / 40));
    out.set([70 + k * 60, 90 + k * 130, 130 + k * 110], i * 3);
  });
  return out;
}
