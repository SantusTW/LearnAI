/** The word city gets what a city needs: lamps, lit windows, gardens, taller houses around it, and people. */
import type { BlockName } from '../world/blocks.ts';
import type { Decor } from '../world/decor.ts';
import { tree } from '../world/land.ts';
import type { Crew } from '../world/workers.ts';

const W = 207;
const WALLS: readonly BlockName[] = ['h0', 'h1', 'h2', 'h4', 'h3', 'h5', 'h6', 'h7'];

function lamp(d: Decor, x: number, z: number): void {
  d.box(x, 1.5, z, 0.14, 3, 0.14, '#47525f');
  d.box(x, 0.12, z, 0.4, 0.24, 0.4, '#47525f');
  d.light(x, 3.15, z, 0.44, 0.44, 0.44);
  d.box(x, 3.42, z, 0.6, 0.12, 0.6, '#47525f');
  d.stop(x, z, x, z, 4);
}

/** Small windows on all four sides of a house that is two blocks wide and one high, and a door. */
export function windows(d: Decor, x: number, z: number): void {
  for (const s of [0.45, 1.55]) {
    d.light(x - 0.02, 0.58, z + s, 0.06, 0.4, 0.34);
    d.light(x + 2.02, 0.58, z + s, 0.06, 0.4, 0.34);
    d.light(x + s, 0.58, z - 0.02, 0.34, 0.4, 0.06);
    d.light(x + s, 0.58, z + 2.02, 0.34, 0.4, 0.06);
  }
  d.box(x - 0.02, 0.36, z + 1, 0.07, 0.72, 0.4, '#7c543b');
}

/** One lot on which no word lives. */
export function garden(d: Decor, x: number, z: number, kind: number): void {
  const { grid } = d.game;
  grid.fill(x, d.floor - 1, z, x + 1, d.floor - 1, z + 1, 'grass');
  if (kind === 0) tree(grid, x, d.floor, z, 'hedge', 3);
  else if (kind === 1) tree(grid, x + 1, d.floor, z + 1, 'bloom', 3);
  else if (kind === 2 || kind === 5) {
    // A bench under a lamp.
    lamp(d, x + 0.5, z + 1.5);
    d.box(x + 1.5, 0.42, z + 1, 0.5, 0.1, 1.7, '#b48450');
    d.box(x + 1.72, 0.78, z + 1, 0.08, 0.5, 1.7, '#b48450');
    for (const s of [0.35, 1.65]) d.box(x + 1.5, 0.2, z + s, 0.4, 0.4, 0.1, '#47525f');
  } else if (kind === 3 || kind === 6) {
    // A bed of flowers.
    d.box(x + 1, 0.12, z + 1, 1.9, 0.24, 1.9, '#a58a60');
    for (let i = 0; i < 9; i++) {
      const [fx, fz] = [x + 0.4 + (i % 3) * 0.6, z + 0.4 + Math.floor(i / 3) * 0.6];
      d.box(fx, 0.4, fz, 0.07, 0.34, 0.07, '#6d9159');
      d.box(fx, 0.62, fz, 0.26, 0.2, 0.26, ['#d0714f', '#edc35a', '#e09aa0', '#f3e8d2'][(i + x) % 4]!);
    }
  } else {
    // A little fountain.
    d.box(x + 1, 0.2, z + 1, 1.9, 0.4, 1.9, '#d3bd95');
    d.box(x + 1, 0.38, z + 1, 1.5, 0.1, 1.5, '#7cc4be');
    d.box(x + 1, 0.7, z + 1, 0.34, 0.9, 0.34, '#d3bd95');
    d.box(x + 1, 1.16, z + 1, 0.7, 0.14, 0.7, '#8fd0c8');
    d.stop(x + 0.2, z + 0.2, x + 1.8, z + 1.8, 2);
  }
}

export function town(d: Decor): Crew {
  const { grid } = d.game;
  // Taller houses along both edges, so that the city does not end at a hedge.
  for (const [z, face] of [[10, 1], [85, -1]] as const) for (let i = 0; i < 15; i++) {
    const x = W + 21 + i * 5;
    const high = 4 + ((i * 7 + z) % 4);
    d.fill(x, 0, z, x + 3, high - 1, z + 2, WALLS[(i * 3 + (z > 48 ? 2 : 0)) % WALLS.length]!);
    d.fill(x, high, z, x + 3, high, z + 2, i % 2 ? 'cream' : 'walnut');
    d.stop(x, z, x + 3, z + 2, high + 4);
    const front = z + 1.5 + face * 1.52;
    for (let h = 1; h < high; h++) for (let k = 0; k < 3; k++) {
      if ((i * 5 + h * 3 + k * 7) % 4 === 0) d.box(x + 0.75 + k * 1.25, h + 0.1, front, 0.6, 0.7, 0.08, '#55616f');
      else d.light(x + 0.75 + k * 1.25, h + 0.1, front, 0.6, 0.7, 0.08);
    }
    d.box(x + 2, 0.45, front, 0.8, 0.9, 0.12, '#7c543b');
    d.box(x + 2, high + 1.5, z + 1.5, 0.7, 1.1, 0.7, '#a86f38');
  }
  // A park on both sides of the stairs.
  for (const z of [18, 27, 68, 77]) {
    grid.fill(W + 4, d.floor - 1, z - 3, W + 16, d.floor - 1, z + 3, 'grass');
    tree(grid, W + 6, d.floor, z - 1, 'hedge', 4);
    tree(grid, W + 14, d.floor, z + 1, 'bloom', 3);
    lamp(d, W + 10.5, z + 0.5);
  }
  for (const z of [44.5, 52.5]) for (const x of [W + 22, W + 95.5]) lamp(d, x, z);

  const walk = (z: number, from: number, to: number, color: string, more: object = {}) => ({ color, way: [{ x: from, z, wait: 2 }, { x: to, z, wait: 3 }, { x: to, z: z + 0.9 }, { x: from, z: z + 0.9 }], ...more });
  // Streets are two blocks wide, between rows of houses that are four blocks apart.
  return d.finish([
    walk(17.6, W + 28, W + 60, '#4a9c95'),
    walk(33.6, W + 40, W + 70, '#d0714f', { speed: 1.3 }),
    walk(45.6, W + 62, W + 88, '#edc35a'),
    walk(57.6, W + 30, W + 58, '#6c86b8', { speed: 0.9 }),
    { color: '#8aa95c', speed: 0.8, way: [{ x: W + 47.6, z: 66, load: 'broom', wait: 1 }, { x: W + 47.6, z: 80, wait: 1 }] },
    { color: '#a583b5', speed: 0.9, way: [{ x: W + 12, z: 31.6, load: 'cart', wait: 3 }, { x: W + 20.5, z: 31.6 }, { x: W + 20.5, z: 22, wait: 3 }, { x: W + 20.5, z: 31.6 }] },
  ]);
}
