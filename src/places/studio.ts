/** The film studio of chapter 4: a street at night, with a film set on every lot, and an open-air cinema. */
import { makeRng } from '../ai/rng.ts';
import { text } from '../text/lang.ts';
import type { BlockName } from '../world/blocks.ts';
import { Decor } from '../world/decor.ts';
import type { Game, RoomLike } from '../world/game.ts';
import { LOW } from '../world/land.ts';
import { Sign } from '../world/signs.ts';
import type { Crew } from '../world/workers.ts';
import type { Plot } from './frame.ts';

const t = text.four.way;
/** Everything inside the walls of the studio. */
export const LOT = { x0: 9, x1: 151, z0: 17, z1: 81 } as const;
const north = (x: number): Plot => ({ x, z: 38, yaw: 0 });
const south = (x: number): Plot => ({ x, z: 60, yaw: Math.PI });
export const PLOTS = {
  darkroom: north(30), propstore: north(58), camera: north(86), seal: north(114),
  booth: south(58), evidence: south(86), call: south(114),
  copycat: { x: 126, z: 48, yaw: -Math.PI / 2 },
} as const satisfies Record<string, Plot>;
/** The lot without a lesson: the cinema. */
export const CINEMA: Plot = south(30);
const STREET = 48.5;

function ground(game: Game): void {
  const { grid } = game;
  for (let x = LOT.x0; x <= LOT.x1; x++) for (let z = LOT.z0; z <= LOT.z1; z++) {
    const cz = z + 0.5;
    let top: BlockName = (Math.floor(x / 3) + Math.floor(z / 3)) % 2 ? 'slate' : 'concrete';
    if (Math.abs(cz - STREET) < 3.4) top = 'ink';
    else if (Math.abs(cz - STREET) < 4.6) top = 'concrete';
    // The floors of the film sets are made of wood.
    for (const p of Object.values(PLOTS)) if (Math.abs(x + 0.5 - p.x) < 10.6 && Math.abs(cz - p.z) < 15 && Math.abs(cz - STREET) > 11) top = (x + (z >> 2)) % 6 ? 'walnut' : 'plank';
    if (x > 127 && Math.abs(cz - STREET) < 12) top = 'parquet';
    // A red carpet from the street to the cinema.
    if (x > 27 && x < 32 && z > 52 && z < 64) top = 'velvet';
    grid.set(x, LOW - 1, z, top);
    grid.fill(x, LOW - 3, z, x, LOW - 2, z, 'rock');
    const edge = x === LOT.x0 || x === LOT.x1 || z === LOT.z0 || z === LOT.z1;
    if (!edge) continue;
    if (x > LOT.x0) grid.fill(x, LOW, z, x, LOW + 2, z, (x + z) % 9 ? 'h4' : 'cream');
    grid.fill(x, LOW + (x > LOT.x0 ? 3 : 0), z, x, LOW + 12, z, 'barrier');
  }
}

// --- furniture of a film studio ------------------------------------------------------

/** A spotlight on three legs. It looks to one side. */
function spot(d: Decor, x: number, z: number, way: 1 | -1, color = '#fff0c4'): void {
  for (const a of [0, 2.1, 4.2]) d.box(x + Math.cos(a) * 0.35, 0.8, z + Math.sin(a) * 0.35, 0.07, 1.7, 0.07, '#26303a', [Math.sin(a) * 0.35, 0, -Math.cos(a) * 0.35]);
  d.box(x, 1.9, z, 0.08, 1, 0.08, '#26303a');
  d.box(x, 2.6, z, 0.7, 0.7, 0.7, '#47525f', [way * 0.35, 0, 0]);
  d.light(x, 2.48, z + way * 0.36, 0.56, 0.56, 0.08, color);
  for (const s of [-1, 1]) d.box(x + s * 0.5, 2.55, z + way * 0.5, 0.06, 0.7, 0.5, '#26303a', [0, s * way * 0.5, 0]);
  d.stop(x, z, x, z, 4);
}
/** The chair of somebody who tells everybody else what to do. */
function chair(d: Decor, x: number, z: number, back: 1 | -1, color = '#9a3038'): void {
  for (const s of [-0.42, 0.42]) {
    d.box(x + s, 0.45, z, 0.07, 1.1, 0.07, '#b48450', [0.6, 0, 0]);
    d.box(x + s, 0.45, z, 0.07, 1.1, 0.07, '#b48450', [-0.6, 0, 0]);
    d.box(x + s, 1.3, z + back * 0.3, 0.07, 1, 0.07, '#b48450');
  }
  d.box(x, 0.9, z, 0.86, 0.07, 0.66, color);
  d.box(x, 1.5, z + back * 0.3, 0.86, 0.46, 0.06, color);
  d.stop(x, z, x, z, 2);
}
/** A big film camera on rails. */
function camera(d: Decor, x: number, z: number): void {
  for (const s of [-0.5, 0.5]) d.box(x, 0.06, z + s, 5, 0.1, 0.1, '#9aa4c8');
  d.box(x, 0.4, z, 1.5, 0.2, 1.3, '#47525f');
  for (const [a, b] of [[-0.5, -0.5], [0.5, -0.5], [-0.5, 0.5], [0.5, 0.5]] as const) d.round(x + a, 0.24, z + b, 0.34, 0.14, '#26303a', [Math.PI / 2, 0, 0]);
  d.box(x, 1.1, z, 0.24, 1.3, 0.24, '#55616f');
  d.box(x, 2, z, 1.3, 0.8, 0.7, '#26303a');
  d.round(x - 0.3, 2.75, z, 0.8, 0.24, '#26303a', [Math.PI / 2, 0, 0]);
  d.round(x + 0.45, 2.7, z, 0.7, 0.24, '#26303a', [Math.PI / 2, 0, 0]);
  d.round(x + 0.85, 2, z, 0.5, 0.5, '#55616f', [0, 0, Math.PI / 2]);
  d.light(x + 0.2, 2.1, z + 0.37, 0.16, 0.16, 0.04, '#ff6a5a');
  d.stop(x - 0.7, z - 0.6, x + 0.7, z + 0.6, 4);
}
/** A painted wall that only looks like a house. From behind, one sees the slats. */
function flat(d: Decor, x: number, z: number, wall: string, roof: string): void {
  d.box(x, 1.9, z, 2.4, 3.8, 0.12, wall);
  d.box(x, 3.95, z, 2.7, 0.5, 0.16, roof);
  for (const s of [-1, 1]) {
    d.box(x, 0.95, z + s * 0.08, 0.8, 1.7, 0.04, '#6b4a3a');
    d.light(x - 0.65, 2.7, z + s * 0.08, 0.6, 0.7, 0.04, '#ffe0a0');
    d.light(x + 0.65, 2.7, z + s * 0.08, 0.6, 0.7, 0.04, '#ffe0a0');
  }
  d.stop(x - 1.2, z, x + 1.1, z, 5);
}
function cactus(d: Decor, x: number, z: number): void {
  d.round(x, 0.3, z, 0.9, 0.6, '#c06444');
  d.box(x, 1.5, z, 0.5, 2, 0.5, '#4f8f5c');
  d.box(x + 0.5, 1.5, z, 0.6, 0.3, 0.34, '#4f8f5c');
  d.box(x + 0.7, 1.9, z, 0.3, 0.9, 0.34, '#4f8f5c');
  d.box(x - 0.45, 1.9, z, 0.5, 0.3, 0.34, '#4f8f5c');
  d.box(x - 0.62, 2.2, z, 0.28, 0.7, 0.34, '#4f8f5c');
  d.stop(x, z, x, z, 4);
}
function trunks(d: Decor, x: number, z: number, seed: number): void {
  const rng = makeRng(seed);
  for (const [dx, up, s] of [[0, 0.4, 1.3], [1.35, 0.35, 1], [0.3, 1.1, 0.9]] as const) {
    const c = ['#9a3038', '#3d6f86', '#6b4a3a', '#3d8a84'][Math.floor(rng() * 4)]!;
    d.box(x + dx, up, z, s, 0.7, 0.8, c);
    for (const e of [-0.5, 0.5]) d.box(x + dx + e * s * 0.96, up, z, 0.07, 0.74, 0.84, '#edc35a');
  }
  d.stop(x - 0.6, z - 0.3, x + 1.7, z + 0.3, 3);
}
/** A lamp of the street, with a round glass. */
function lamp(d: Decor, x: number, z: number): void {
  d.box(x, 1.9, z, 0.16, 3.8, 0.16, '#26303a');
  d.round(x, 0.2, z, 0.6, 0.4, '#26303a');
  for (const s of [-1, 1]) {
    d.box(x + s * 0.4, 3.7, z, 0.7, 0.1, 0.1, '#26303a');
    d.light(x + s * 0.7, 3.45, z, 0.44, 0.44, 0.44, '#fff0c9');
  }
  d.light(x, 4.1, z, 0.5, 0.5, 0.5, '#fff0c9');
  d.stop(x, z, x, z, 5);
}

function station(d: Decor): void {
  d.box(9.3, 0.02, 48.5, 0.5, 0.06, 30, '#fbf4e6');
  for (const [from, to] of [[34.5, 43.5], [53.5, 62.5]] as const) {
    d.box(12, 4.1, (from + to) / 2, 5.6, 0.2, to - from, '#9a3038', [0, 0, 0.1]);
    for (const z of [from + 0.6, to - 0.6]) {
      d.box(13.2, 2, z, 0.26, 4, 0.26, '#47525f');
      d.stop(13.2, z, 13.2, z, 4);
    }
    for (let i = 0; i < 9; i++) d.light(14.86, 4.42, from + 0.5 + i, 0.16, 0.16, 0.16, i % 2 ? '#ffd98a' : '#ffb3a0');
  }
  const s = new Sign(6.4, 1, t.station, { back: '#26303a', color: '#ffd98a', max: 0.56, weight: 700 }, 110);
  s.rotation.y = Math.PI / 2;
  s.position.set(13.06, LOW + 4.9, 48.5);
  d.add(s);
  d.box(13, 4.9, 48.5, 0.1, 1.2, 6.6, '#9a3038');
  for (const z of [45.4, 51.6]) {
    d.box(13, 2.2, z, 0.2, 4.4, 0.2, '#47525f');
    d.stop(13, z, 13, z, 5);
  }
}

function yards(d: Decor): void {
  for (const x of [22, 44, 72, 100, 122]) for (const z of [43.4, 53.6]) lamp(d, x, z);
  // Painted houses and things for films between the lots.
  const walls = [['#c9684a', '#7a3b33'], ['#4e9fb0', '#2f5d70'], ['#d9a441', '#8a5f34'], ['#8aa95c', '#4f6a3a'], ['#a583b5', '#5d4a70'], ['#d9887c', '#7a3b43']] as const;
  [44.5, 72.5, 100.5].forEach((x, i) => {
    const at = (k: number, z: number) => { const [wall, roof] = walls[(i * 2 + k) % 6]!; flat(d, x, z, wall, roof); };
    at(0, 33);
    at(1, 66);
    at(3, 27);
    at(4, 72);
  });
  cactus(d, 44.5, 37.5);
  cactus(d, 72.5, 61);
  cactus(d, 100.5, 38);
  trunks(d, 100, 61, 3);
  trunks(d, 43.6, 60.5, 8);
  trunks(d, 71.9, 38, 4);
  spot(d, 20, 41.5, 1);
  spot(d, 99.5, 41.6, 1, '#ffd3a0');
  spot(d, 45.5, 56, -1, '#cfe0ff');
  chair(d, 73, 42, 1);
  chair(d, 46.3, 41.6, 1, '#3d6f86');
  camera(d, 20.5, 31);
  // Stars in the pavement, as in old film cities.
  for (let i = 0; i < 24; i++) {
    const [x, z] = [24 + i * 4, i % 2 ? 44.4 : 52.6];
    for (const a of [0, 0.63, 1.26]) d.box(x, 0.015, z, 1, 0.03, 0.24, '#edc35a', [0, a * 2, 0]);
  }
  // Dashes in the middle of the street.
  for (let x = 20; x < 124; x += 4) d.box(x, 0.01, STREET, 1.8, 0.03, 0.18, '#edc35a');
}

export function buildStudio(game: Game, room: RoomLike): Crew {
  const d = new Decor(game, room, LOW);
  ground(game);
  station(d);
  yards(d);
  const stroll = (x0: number, x1: number, z: number, color: string, more: object = {}) => ({ color, way: [{ x: x0, z, wait: 2 }, { x: x1, z, wait: 3 }, { x: x1, z: z + 0.9 }, { x: x0, z: z + 0.9 }], ...more });
  return d.finish([
    stroll(18, 50, 50.4, '#6c86b8', { speed: 1 }),
    stroll(92, 121, 45.6, '#8aa95c', { speed: 1.2 }),
    { color: '#a583b5', speed: 0.9, way: [{ x: 16.4, z: 36, load: 'broom', wait: 2 }, { x: 16.4, z: 45, wait: 2 }] },
    { color: '#edc35a', speed: 1, way: [{ x: 76, z: 53, load: 'cart', wait: 2 }, { x: 60, z: 51.4 }, { x: 60, z: 52.6, wait: 3 }, { x: 76, z: 53 }] },
    { color: '#d0714f', speed: 1.1, way: [{ x: 70, z: 45.4, load: 'lantern', wait: 2 }, { x: 84, z: 45.4, wait: 3 }, { x: 84, z: 46.3 }, { x: 70, z: 46.3 }] },
  ]);
}
