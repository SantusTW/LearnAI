/** Spotlights belong into a theatre. Little robots sit at the sides and watch. */
import { Crowd, type Seat } from '../world/crowd.ts';
import type { Decor } from '../world/decor.ts';
import type { Crew } from '../world/workers.ts';

const W = 315;
const STAGE = W + 23;
const RED = '#a8323b';
const DEEP = '#86262f';
const GOLD = '#dfb248';

export function theatre(d: Decor): Crew {
  const { floor } = d;
  // Heavy curtains on both sides of the stage, in folds.
  for (const [from, to] of [[28.3, 36], [61, 68.6]] as const) {
    for (let z = from, i = 0; z < to; z += 0.55, i++) d.box(STAGE + 0.6 + (i % 2) * 0.34, 5.6, z + 0.27, 0.5, 11.2, 0.6, i % 2 ? DEEP : RED);
    d.box(STAGE + 0.55, 2.6, (from + to) / 2, 0.9, 0.34, to - from, GOLD);
    d.stop(STAGE, from, STAGE + 1.6, to, 8);
  }
  for (let z = 28.3, i = 0; z < 68.6; z += 1.34, i++) {
    d.box(STAGE + 0.5 + (i % 2) * 0.24, 12.4 - (i % 2) * 0.24, z + 0.67, 0.6, 2.8, 1.36, i % 2 ? DEEP : RED);
    d.box(STAGE + 0.42 + (i % 2) * 0.24, 10.95 - (i % 2) * 0.48, z + 0.67, 0.64, 0.22, 1.36, GOLD);
  }
  d.box(STAGE + 0.8, 14, 48.5, 1.4, 0.6, 41, GOLD);
  for (const z of [28, 69]) {
    d.box(STAGE + 0.8, 7, z, 1.6, 14, 1.2, '#c98a4b');
    d.stop(STAGE, z - 0.5, STAGE + 1.5, z + 0.5, 8);
  }

  // Rows of soft seats left and right of the free space in the middle.
  const seats: Seat[] = [];
  for (const side of [-1, 1]) for (let r = 0; r < 5; r++) for (let k = 0; k < 4; k++) {
    const x = W + 5.5 + r * 2.5;
    const z = 48.5 + side * (13.2 + k * 1.35);
    if (Math.abs(z - 48.5) > 17.6 - (r === 0 ? 1.4 : 0)) continue;
    d.box(x, 0.36, z, 0.95, 0.3, 1.05, RED);
    d.box(x - 0.48, 0.86, z, 0.2, 1.25, 1.05, DEEP);
    d.box(x - 0.48, 1.52, z, 0.24, 0.12, 1.1, GOLD);
    d.box(x, 0.12, z, 0.3, 0.24, 0.9, '#47525f');
    d.stop(x - 0.4, z - 0.4, x + 0.4, z + 0.4, 4);
    if ((r * 5 + k * 3 + (side > 0 ? 1 : 0)) % 5 < 3) seats.push({ x: x + 0.02, up: 0.28, z, at: [STAGE, 48.5] });
  }
  new Crowd(d, seats, true);

  // Golden boxes high up on the sides, and a lamp of rings above everything.
  for (const [z, s] of [[28.9, 1], [68.1, -1]] as const) for (const x of [W + 8, W + 16]) {
    d.box(x, 4.4, z, 5, 0.4, 2, '#7c543b');
    d.box(x, 5.1, z + s * 0.95, 5, 1.1, 0.16, RED);
    d.box(x, 5.7, z + s * 0.95, 5.2, 0.16, 0.26, GOLD);
    for (const dx of [-2.4, 2.4]) d.box(x + dx, 3.8, z, 0.3, 7.6, 1.9, '#c98a4b');
    d.box(x, 7.5, z, 5.4, 0.3, 2.2, GOLD);
    d.light(x, 7.2, z, 0.5, 0.3, 0.5);
    d.stop(x - 2.5, z - 1, x + 2.5, z + 0.9, 9);
  }
  new Crowd(d, [[W + 7, 28.9], [W + 9, 28.9], [W + 15.4, 28.9], [W + 17, 68.1], [W + 7.6, 68.1]].map(([x, z]) => ({ x: x!, up: 4.6, z: z!, at: [STAGE, 48.5] as const })), false);
  const top = 80 - floor;
  d.box(W + 11, (top + 13) / 2, 48.5, 0.1, top - 13, 0.1, '#47525f');
  for (const [r, up] of [[2.6, 12.2], [1.5, 13.2]] as const) for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    d.box(W + 11 + Math.cos(a) * r, up, 48.5 + Math.sin(a) * r, 0.24, 0.24, r * 0.56, GOLD, [0, -a, 0]);
    if (i % 2) d.light(W + 11 + Math.cos(a) * r, up + 0.34, 48.5 + Math.sin(a) * r, 0.24, 0.42, 0.24);
  }

  return d.finish([
    // Shows late guests the way.
    { color: '#edc35a', way: [{ x: W + 4, z: 54, wait: 4, face: [W + 10, 48], load: 'lantern' }, { x: W + 4, z: 58.5, wait: 2, face: [W + 10, 62] }] },
    { color: '#8aa95c', speed: 0.8, way: [{ x: W + 21, z: 34.4, wait: 1, load: 'broom' }, { x: W + 20.6, z: 31, wait: 1 }, { x: W + 21.6, z: 32.6 }] },
  ]);
}
