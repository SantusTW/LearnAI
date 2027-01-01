/** The harbour of chapter 3: a long quay by the sea, houses on the other side, a beach, and a pier for the big ships. */
import { makeRng } from '../ai/rng.ts';
import { text } from '../text/lang.ts';
import type { BlockName } from '../world/blocks.ts';
import { Decor } from '../world/decor.ts';
import type { Game, RoomLike } from '../world/game.ts';
import { LOW, tree } from '../world/land.ts';
import { Sign } from '../world/signs.ts';
import type { Crew } from '../world/workers.ts';
import { Frame, type Plot } from './frame.ts';

const t = text.three.way;
/** The quay, and the pier that leads out to sea at its end. North of it is water. */
export const QUAY = { x0: 9, x1: 127, z0: 28, z1: 84 } as const;
export const PIER = { x0: 127, x1: 152, z0: 33, z1: 62 } as const;
const north = (x: number): Plot => ({ x, z: 38, yaw: 0 });
const south = (x: number): Plot => ({ x, z: 60, yaw: Math.PI });
export const PLOTS = {
  lookout: north(30), crane: north(58), cargo: north(86), bottle: north(114),
  plug: south(58), archive: south(86), stamp: south(114),
  nonstop: { x: 126, z: 48, yaw: -Math.PI / 2 },
} as const satisfies Record<string, Plot>;
const CAFE: Plot = south(30);
/** The beach in front of the fourth place goes down into the water. */
const SAND = { x0: 102, x1: 126, z: 32 } as const;
export const sandy = (x: number, z: number): boolean => x >= SAND.x0 && x <= SAND.x1 && z < SAND.z + 9;
const STREET = 48.5;

const onLand = (x: number, z: number) => (x >= QUAY.x0 && x <= QUAY.x1 && z >= QUAY.z0 && z <= QUAY.z1) || (x >= PIER.x0 && x <= PIER.x1 && z >= PIER.z0 && z <= PIER.z1) || (x >= SAND.x0 && x <= SAND.x1 && z >= 23 && z < SAND.z);

function ground(game: Game): void {
  const { grid } = game;
  for (let x = QUAY.x0; x <= PIER.x1; x++) for (let z = 23; z <= QUAY.z1; z++) {
    if (!onLand(x, z)) continue;
    const cz = z + 0.5;
    const pier = x > QUAY.x1;
    let top: BlockName = z < 44 ? ((x + (z >> 2)) % 7 === 0 ? 'parquet' : 'plank') : 'concrete';
    let down = 0;
    if (sandy(x, z)) {
      top = 'path';
      down = z < 27 ? 2 : z < 31 ? 1 : 0;
    } else if (pier) top = z % 5 ? 'plank' : 'parquet';
    else if (x < 15 && z > 29 && z < 68) top = 'concrete';
    else if (Math.abs(cz - STREET) < 3.1 + Math.sin(x * 0.27) * 0.3) top = 'path';
    else if (z > 66) top = 'grass';
    else if (z >= 44) top = (Math.floor(x / 2) + Math.floor(z / 2)) % 3 ? 'concrete' : 'cream';
    // The edge of the quay is made of stone.
    if (!sandy(x, z) && (!onLand(x, z - 1) || !onLand(x + 1, z) || !onLand(x, z + 1))) top = 'concrete';
    grid.set(x, LOW - 1 - down, z, top);
    grid.fill(x, LOW - 5, z, x, LOW - 2 - down, z, sandy(x, z) ? 'path' : 'rock');
    const edge = !onLand(x - 1, z) || !onLand(x + 1, z) || !onLand(x, z - 1) || !onLand(x, z + 1);
    // Unseen, so that nobody falls into the water, or walks up the hill.
    if (edge) grid.fill(x, LOW - down, z, x, LOW + 9, z, 'barrier');
  }
}

// --- furniture of a harbour --------------------------------------------------------

function lamp(d: Decor, x: number, z: number): void {
  d.box(x, 1.7, z, 0.16, 3.4, 0.16, '#3d6f86');
  d.box(x, 0.14, z, 0.44, 0.28, 0.44, '#3d6f86');
  d.light(x, 3.6, z, 0.46, 0.5, 0.46, '#fff3d4');
  d.box(x, 3.92, z, 0.66, 0.14, 0.66, '#3d6f86');
  d.stop(x, z, x, z, 5);
}
function bench(d: Decor, x: number, z: number, back: 1 | -1): void {
  d.box(x, 0.46, z, 2, 0.1, 0.6, '#3d8a84');
  d.box(x, 0.9, z + back * 0.32, 2, 0.6, 0.08, '#3d8a84');
  for (const s of [-0.8, 0.8]) d.box(x + s, 0.22, z, 0.1, 0.44, 0.5, '#47525f');
  d.stop(x - 0.6, z, x + 0.6, z, 2);
}
function bollard(d: Decor, x: number, z: number): void {
  d.round(x, 0.3, z, 0.5, 0.6, '#47525f');
  d.round(x, 0.66, z, 0.7, 0.18, '#55616f');
  d.stop(x, z, x, z, 1);
}
function crates(d: Decor, x: number, z: number, seed: number): void {
  const rng = makeRng(seed);
  const colors = ['#c9a06a', '#b48450', '#d8b684', '#4a9c95', '#d0714f'];
  for (const [dx, dz, up] of [[0, 0, 0], [1.15, 0.1, 0], [0.1, 1.1, 0], [0.5, 0.2, 1]] as const) {
    const s = 0.86 + rng() * 0.16;
    const turn = [0, rng() * 0.5 - 0.25, 0] as const;
    d.box(x + dx, up * 0.96 + s / 2, z + dz, s, s, s, colors[Math.floor(rng() * 5)]!, turn);
    d.box(x + dx, up * 0.96 + s / 2, z + dz, s + 0.03, 0.14, s + 0.03, '#8a5f34', turn);
  }
  d.stop(x - 0.4, z - 0.4, x + 1.5, z + 1.5, 3);
}
function barrels(d: Decor, x: number, z: number, color = '#3d6f86'): void {
  for (const [dx, dz] of [[0, 0], [0.95, 0.15], [0.4, 0.9]] as const) {
    d.round(x + dx, 0.55, z + dz, 0.8, 1.1, color);
    for (const up of [0.25, 0.85]) d.round(x + dx, up, z + dz, 0.86, 0.1, '#edc35a');
  }
  d.stop(x - 0.3, z - 0.3, x + 1.2, z + 1.2, 2);
}
/** Coils of rope, as thick as an arm. */
function rope(d: Decor, x: number, z: number): void {
  for (let i = 0; i < 4; i++) d.round(x, 0.09 + i * 0.16, z, 1.2 - i * 0.05, 0.13, i % 2 ? '#e3cf8d' : '#d3bd95');
  d.round(x, 0.66, z, 0.5, 0.04, '#8a5f34');
  d.stop(x, z, x, z, 1);
}
function flag(d: Decor, x: number, z: number, high: number, colors: readonly [string, string]): void {
  d.box(x, high / 2, z, 0.14, high, 0.14, '#fbf4e6');
  d.box(x, high + 0.1, z, 0.28, 0.2, 0.28, '#edc35a');
  const cloth = [0, 1, 2, 3].map((i) => ({ i, at: x + 0.34 + i * 0.5 }));
  for (const { i, at } of cloth) d.box(at, high - 0.6 + Math.sin(i * 1.3) * 0.07, z + Math.sin(i * 1.5) * 0.12, 0.52, 1.1, 0.06, colors[i % 2]!, [0, Math.cos(i * 1.5) * 0.35, 0]);
  d.stop(x, z, x, z, 3);
}

function station(d: Decor): void {
  d.box(9.3, 0.02, 48.5, 0.5, 0.06, 38, '#fbf4e6');
  for (const z of [33, 41, 56, 64]) {
    d.box(13.2, 2, z, 0.26, 4, 0.26, '#3d6f86');
    d.stop(13.2, z, 13.2, z, 4);
  }
  for (const [from, to] of [[31.5, 42.5], [54.5, 65.5]] as const) {
    d.box(12, 4.1, (from + to) / 2, 5.6, 0.2, to - from, '#4a9c95', [0, 0, 0.1]);
    bench(d, 12, from + 5, 1);
  }
  const s = new Sign(6, 1, t.station, { back: '#3d6f86', color: '#fbf4e6', max: 0.56, weight: 700 }, 110);
  s.rotation.y = Math.PI / 2;
  s.position.set(13.06, LOW + 4.9, 48.5);
  d.add(s);
  d.box(13, 4.9, 48.5, 0.1, 1.2, 6.2, '#26303a');
  for (const z of [45.6, 51.4]) {
    d.box(13, 2.2, z, 0.2, 4.4, 0.2, '#26303a');
    d.stop(13, z, 13, z, 5);
  }
  // The station house, with an anchor in front of it.
  d.fill(11, 0, 69, 17, 3, 76, 'h1');
  d.fill(10, 4, 68, 18, 4, 77, 'slate');
  d.fill(11, 5, 69, 17, 5, 76, 'slate');
  d.fill(12, 6, 70, 16, 6, 75, 'slate');
  d.box(14.5, 1.2, 68.94, 1.4, 2.4, 0.12, '#7c543b');
  for (const x of [12.3, 16.7]) {
    d.box(x, 2, 68.96, 1.4, 1.4, 0.1, '#fbf4e6');
    d.light(x, 2, 68.92, 1.16, 1.14, 0.1);
  }
  d.box(20, 1.5, 66, 0.3, 2.8, 0.3, '#47525f', [0, 0, 0.16]);
  d.box(20.3, 2.7, 66, 1.3, 0.24, 0.24, '#47525f', [0, 0, 0.16]);
  for (const s2 of [-1, 1]) d.box(19.8 + s2 * 0.62, 0.55, 66, 1.2, 0.3, 0.3, '#47525f', [0, 0, s2 * 0.75 + 0.16]);
  d.stop(19, 66, 20, 66, 3);
}

/** The lot without a lesson: a café with a terrace. Its menu lies in the archive. */
function cafe(game: Game): void {
  const f = new Frame(game, CAFE, LOW);
  f.house(-7, -16, 14, 7, 5, 'mint', 'clay', { door: 0, windows: [-4.6, -2.4, 2.4, 4.6] });
  const sign = new Sign(7, 0.9, t.cafe, { back: '#b9532f', color: '#fbf4e6', max: 0.56, weight: 700 }, 110);
  sign.position.set(0, 4.05, -8.9);
  f.add(sign);
  for (const [x, z, c] of [[-6, -5, '#d0714f'], [-1.8, -6, '#edc35a'], [6, -5.4, '#4a9c95']] as const) {
    f.round(x, 0.78, z, 1.3, 0.08, '#fbf4e6');
    f.box(x, 0.4, z, 0.12, 0.8, 0.12, '#47525f');
    f.box(x, 1.7, z, 0.09, 1.9, 0.09, '#8a5f34');
    f.round(x, 2.6, z, 2.7, 0.14, c);
    f.round(x, 2.74, z, 1.6, 0.16, '#fbf4e6');
    for (const s of [-1, 1]) {
      f.box(x + s * 1.05, 0.44, z, 0.5, 0.08, 0.5, '#b48450');
      f.box(x + s * 1.28, 0.8, z, 0.06, 0.66, 0.5, '#b48450');
    }
    f.round(x + 0.3, 0.9, z + 0.2, 0.2, 0.16, '#dfeaf0');
    f.stop(x - 1.2, z - 0.4, x + 1.2, z + 0.4, 2);
  }
  f.place();
}

function yards(d: Decor): void {
  const { grid } = d.game;
  // Green strips between the houses.
  for (const x of [43, 71, 99]) for (const z of [64, 70, 76]) tree(grid, x + 1, LOW, z, z === 70 ? 'bloom' : 'hedge', 4);
  for (const x of [43, 71, 99]) for (let z = 62; z <= 79; z++) {
    for (const dx of [0, 2]) if (!grid.visible(x + dx, LOW, z)) grid.set(x + dx, LOW, z, 'hedge');
    for (const dx of [0, 1, 2]) grid.fill(x + dx, LOW + 1, z, x + dx, LOW + 6, z, 'barrier');
  }
  for (const x of [22, 44, 72, 100, 122]) for (const z of [43.4, 53.6]) lamp(d, x, z);
  for (const x of [44, 72]) {
    crates(d, x - 1, 31, x);
    barrels(d, x + 1.4, 35.4, x === 44 ? '#b9532f' : '#3d6f86');
    bench(d, x, 41.4, 1);
    bench(d, x, 57.2, 1);
  }
  crates(d, 98.6, 33, 9);
  rope(d, 101, 39);
  rope(d, 20, 36);
  rope(d, 46.5, 38);
  for (const x of [18, 24, 41, 47, 69, 75, 97]) bollard(d, x + 0.5, 29.5);
  for (const z of [36, 60]) for (const x of [131, 139, 147]) bollard(d, x + 0.5, z === 36 ? 34.5 : 60.5);
  flag(d, 19.5, 41, 7.5, ['#4a9c95', '#fbf4e6']);
  flag(d, 71.5, 29.6, 8, ['#d0714f', '#fbf4e6']);
  flag(d, 100.5, 29.8, 8, ['#edc35a', '#3d6f86']);
  flag(d, 124.5, 56.5, 8, ['#4a9c95', '#edc35a']);
  // Nets hung up to dry, with floats in them.
  for (const x of [103.5]) {
    for (const s of [0, 4.4]) d.box(x + s, 1.2, 57.6, 0.14, 2.4, 0.14, '#8a5f34');
    for (let i = 0; i < 9; i++) d.box(x + 0.24 + i * 0.49, 1.35 - Math.sin((i / 8) * Math.PI) * 0.18, 57.6, 0.04, 1.7, 0.04, '#dfeaf0');
    for (let i = 0; i < 5; i++) d.box(x + 2.2, 0.7 + i * 0.36 - 0.1, 57.6, 4.3, 0.04, 0.04, '#dfeaf0');
    for (let i = 0; i < 4; i++) d.box(x + 0.5 + i * 1.1, 0.5, 57.6, 0.26, 0.26, 0.26, '#d0714f');
    d.stop(x, 57.6, x + 4.4, 57.6, 3);
  }
}

export function buildHarbour(game: Game, room: RoomLike): Crew {
  const d = new Decor(game, room, LOW);
  ground(game);
  station(d);
  cafe(game);
  yards(d);
  const stroll = (x0: number, x1: number, z: number, color: string, more: object = {}) => ({ color, way: [{ x: x0, z, wait: 2 }, { x: x1, z, wait: 3 }, { x: x1, z: z + 0.9 }, { x: x0, z: z + 0.9 }], ...more });
  return d.finish([
    stroll(18, 50, 50.2, '#6c86b8', { speed: 1 }),
    stroll(92, 121, 45.6, '#8aa95c', { speed: 1.2 }),
    { color: '#a583b5', speed: 0.9, way: [{ x: 16.4, z: 34, load: 'broom', wait: 2 }, { x: 16.4, z: 45, wait: 2 }] },
    { color: '#edc35a', speed: 1, way: [{ x: 76, z: 53, load: 'crates', wait: 2 }, { x: 60, z: 51.4 }, { x: 60, z: 52.6, wait: 3 }, { x: 76, z: 53 }] },
    { color: '#d0714f', speed: 1.1, way: [{ x: 70, z: 45.4, load: 'crate', wait: 2 }, { x: 84, z: 45.4, wait: 3, load: null }, { x: 84, z: 46.3 }, { x: 70, z: 46.3 }] },
  ]);
}
