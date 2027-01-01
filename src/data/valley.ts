/** The shape of the foggy hill with its three holes, and how a machine walks down on it. */
const FLOOR = 26;
/** West end of the island. */
export const W = 108;
export const E = W + 48;
export const [Z0, Z1] = [26, 82];
export const BOTTOM = 13;
export type Spot = { readonly x: number; readonly z: number };

/** Every hole is round and gets flat at the bottom. Only the first one is the best. */
const SHAPES = [
  { x: 138.4, z: 64.6, deep: 10.1, wide: 8 },
  { x: 121.4, z: 41.5, deep: 5.5, wide: 4.4 },
  { x: 118.6, z: 68.8, deep: 7.1, wide: 4.7 },
] as const;
/** Here the robot begins. */
export const START: Spot = { x: 116.4, z: 35.9 };
/** Learning rates, and how the walk with them is shown. With a `fade` below 1, every step turns the knobs less far than the one before. */
export const SIZES = {
  tiny: { rate: 0.18, fade: 1, steps: 26, seconds: 0.13 },
  good: { rate: 2, fade: 1, steps: 9, seconds: 0.55 },
  giant: { rate: 41, fade: 1, steps: 7, seconds: 0.75 },
  fading: { rate: 41, fade: 0.8, steps: 12, seconds: 0.75 },
} as const;
export type Size = keyof typeof SIZES;

const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));

/** Everything leans a little towards the best hole, and rises to the bridge in the east. */
export function heightAt(x: number, z: number): number {
  const [best] = SHAPES;
  let h = 22.87 + 0.077 * (Math.hypot(x - best.x, z - best.z, 6) - 6);
  for (const s of SHAPES) h -= s.deep * Math.exp(-((x - s.x) ** 2 + (z - s.z) ** 2) / (2 * s.wide ** 2));
  h = Math.min(FLOOR, h);
  const k = clamp((18 - Math.hypot(x - E, z - 48.5)) / 14, 0, 1);
  return h + (FLOOR - h) * k * k * (3 - 2 * k);
}

/** One step of gradient descent: as far as `rate` says, in the direction where the ground goes down. */
export function stepDown(x: number, z: number, rate: number): [number, number] {
  const d = 0.1;
  const a = (heightAt(x + d, z) - heightAt(x - d, z)) / (2 * d);
  const b = (heightAt(x, z + d) - heightAt(x, z - d)) / (2 * d);
  return [clamp(x - rate * a, W + 3, E - 3), clamp(z - rate * b, Z0 + 3, Z1 - 3)];
}

/** The lowest points of the holes: a little beside their middle, because the ground leans. */
const HOLES: readonly Spot[] = SHAPES.map(({ x, z }) => {
  for (let i = 0; i < 300; i++) [x, z] = stepDown(x, z, 1) as [typeof x, typeof z];
  return { x, z };
});
/** The best settings. */
export const VALLEY = HOLES[0]!;
/** Every way from here leads up, but there is a better place. */
export const WRONG = HOLES.slice(1);

const LOWEST = heightAt(VALLEY.x, VALLEY.z);
/** Mistakes out of 100. */
export const mistakesAt = (x: number, z: number) => clamp(Math.round(5 + (93 * (heightAt(x, z) - LOWEST)) / (FLOOR - LOWEST)), 5, 98);
