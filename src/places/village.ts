/** The village of chapter 2: streets, the square with the lime tree, houses, gardens and the station. */
import { BoxGeometry, Mesh, MeshLambertMaterial } from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { makeRng } from '../ai/rng.ts';
import { text } from '../text/lang.ts';
import type { BlockName } from '../world/blocks.ts';
import { Decor } from '../world/decor.ts';
import type { Game, RoomLike } from '../world/game.ts';
import { painted } from '../world/hall.ts';
import { LOW, tree } from '../world/land.ts';
import { Sign } from '../world/signs.ts';
import type { Crew } from '../world/workers.ts';
import { Frame, type Plot } from './frame.ts';

const t = text.two.way;
/** The ground everybody can walk on. */
export const LAND = { x0: 9, x1: 154, z0: 9, z1: 87 } as const;
const north = (x: number): Plot => ({ x, z: 31, yaw: 0 });
const south = (x: number): Plot => ({ x, z: 66, yaw: Math.PI });
export const PLOTS = {
  gaps: north(30), background: north(58), show: north(86), letter: north(114),
  steps: south(114), magic: south(86), desk: south(58),
  twister: { x: 127, z: 48, yaw: -Math.PI / 2 },
} as const satisfies Record<string, Plot>;
const FREE: Plot = south(30);
/** The middle of the square. */
const MIDDLE = [72, 48.5] as const;
const STREET = 48.5;

function lamp(d: Decor, x: number, z: number): void {
  d.box(x, 1.6, z, 0.16, 3.2, 0.16, '#47525f');
  d.box(x, 0.14, z, 0.44, 0.28, 0.44, '#47525f');
  d.light(x, 3.4, z, 0.46, 0.5, 0.46, '#fff3d4');
  d.box(x, 3.72, z, 0.66, 0.14, 0.66, '#47525f');
  d.stop(x, z, x, z, 5);
}
function bench(d: Decor, x: number, z: number, back: 1 | -1): void {
  d.box(x, 0.46, z, 2, 0.1, 0.6, '#b48450');
  d.box(x, 0.9, z + back * 0.32, 2, 0.6, 0.08, '#b48450');
  for (const s of [-0.8, 0.8]) d.box(x + s, 0.22, z, 0.1, 0.44, 0.5, '#47525f');
  d.stop(x - 0.6, z, x + 0.6, z, 2);
}
function flowers(d: Decor, x: number, z: number, w: number, deep: number, seed: number): void {
  const rng = makeRng(seed);
  d.box(x, 0.1, z, w, 0.2, deep, '#a58a60');
  for (let i = 0; i < w * deep * 2.2; i++) {
    const [fx, fz] = [x + (rng() - 0.5) * (w - 0.4), z + (rng() - 0.5) * (deep - 0.4)];
    const up = 0.3 + rng() * 0.25;
    d.box(fx, up / 2 + 0.1, fz, 0.07, up, 0.07, '#6d9159');
    d.box(fx, up + 0.16, fz, 0.25, 0.2, 0.25, ['#d0714f', '#edc35a', '#e09aa0', '#f3e8d2', '#a583b5'][i % 5]!);
  }
}

function ground(game: Game): void {
  const { grid } = game;
  const { x0, x1, z0, z1 } = LAND;
  for (let x = x0; x <= x1; x++) for (let z = z0; z <= z1; z++) {
    const [cx, cz] = [x + 0.5, z + 0.5];
    let top: BlockName = 'grass';
    const round = Math.hypot(cx - MIDDLE[0], (cz - MIDDLE[1]) * 1.02);
    // Nobody paves a street with a ruler.
    const edge = 2.9 + Math.sin(cx * 0.31) * 0.3;
    if (round < 13.4) top = round > 12.3 ? 'path' : (Math.floor(round / 1.6) + Math.floor((Math.atan2(cz - MIDDLE[1], cx - MIDDLE[0]) / Math.PI) * 9)) % 3 ? 'cream' : 'parquet';
    else if (x < 15 && z > 29 && z < 68) top = 'concrete';
    else if (Math.abs(cz - STREET) < edge && cx < 128) top = 'path';
    else for (const p of Object.values(PLOTS).concat(FREE)) {
      if (!p.yaw || p.yaw === Math.PI) if (Math.abs(cx - p.x) < 2 && (p.yaw ? cz < p.z + 2 && cz > STREET : cz > p.z - 2 && cz < STREET)) top = 'path';
    }
    if (cx >= 126 && Math.abs(cz - 48) < 13.5) top = Math.abs(cz - 48) < 12.5 && cx > 127 ? 'parquet' : 'walnut';
    grid.set(x, LOW - 1, z, top);
    grid.fill(x, LOW - 3, z, x, LOW - 2, z, 'soil');
    const border = x === x0 || x === x1 || z === z0 || z === z1;
    if (!border) continue;
    // A hedge to see, and an unseen wall above it. At the platform there is no hedge, only the edge.
    const open = x === x0 && z > 29 && z < 68;
    if (!open) grid.set(x, LOW, z, 'hedge');
    grid.fill(x, LOW + (open ? 0 : 1), z, x, LOW + 9, z, 'barrier');
  }
}

function station(d: Decor): void {
  // The edge of the platform, and the house with a clock.
  d.box(9.3, 0.02, 48.5, 0.5, 0.06, 38, '#fbf4e6');
  d.fill(11, 0, 19, 17, 3, 26, 'h2');
  d.fill(10, 4, 18, 18, 4, 27, 'clay');
  d.fill(11, 5, 19, 17, 5, 26, 'clay');
  d.fill(12, 6, 20, 16, 6, 25, 'clay');
  d.box(14.5, 1.2, 27.05, 1.4, 2.4, 0.12, '#7c543b');
  for (const x of [12.3, 16.7]) {
    d.box(x, 2, 27.03, 1.4, 1.4, 0.1, '#fbf4e6');
    d.light(x, 2, 27.07, 1.16, 1.14, 0.1);
  }
  d.round(14.5, 3.35, 27.08, 1, 0.16, '#fbf4e6', [Math.PI / 2, 0, 0]);
  d.box(14.5, 3.5, 27.2, 0.07, 0.32, 0.04, '#26303a');
  d.box(14.62, 3.35, 27.2, 0.26, 0.07, 0.04, '#26303a');
  // A roof over the platform.
  for (const z of [33, 41, 56, 64]) {
    d.box(13.2, 2, z, 0.26, 4, 0.26, '#3d8a84');
    d.stop(13.2, z, 13.2, z, 4);
  }
  for (const [from, to] of [[31.5, 42.5], [54.5, 65.5]] as const) {
    d.box(12, 4.1, (from + to) / 2, 5.6, 0.2, to - from, '#d0714f', [0, 0, 0.1]);
    bench(d, 12, from + 5, 1);
  }
  for (const [x, z, yaw] of [[13.06, 48.5, Math.PI / 2]] as const) {
    const s = new Sign(6, 1, t.signs.station, { back: '#3d8a84', color: '#fbf4e6', max: 0.56, weight: 700 }, 110);
    s.rotation.y = yaw;
    s.position.set(x, LOW + 4.9, z);
    d.add(s);
  }
  d.box(13, 4.9, 48.5, 0.1, 1.2, 6.2, '#26303a');
  for (const z of [45.6, 51.4]) d.box(13, 2.2, z, 0.2, 4.4, 0.2, '#26303a');
  for (const z of [45.6, 51.4]) d.stop(13, z, 13, z, 5);
}

/** A very old tree, and a bench around it. */
function lime(d: Decor): void {
  const [x, z] = [71, 41];
  d.fill(x, 0, z, x + 1, 7, z + 1, 'walnut');
  for (const [dx, dz] of [[-1, 0], [2, 1], [0, 2], [1, -1]] as const) d.fill(x + dx, 0, z + dz, x + dx, 0, z + dz, 'walnut');
  const [cx, cy, cz] = [x + 1, 10.4, z + 1];
  for (let i = -8; i <= 8; i++) for (let k = -8; k <= 8; k++) for (let h = -4; h <= 5; h++) {
    const r = Math.hypot(i / 7.4, k / 7.4, h / (h < 0 ? 3.3 : 4.8)) + Math.sin(i * 1.7 + h) * 0.05 + Math.cos(k * 1.3 + i) * 0.05;
    // Only the skin: nobody sees the inside.
    if (r < 1 && r > 0.66) d.fill(Math.round(cx + i), Math.round(cy + h), Math.round(cz + k), Math.round(cx + i), Math.round(cy + h), Math.round(cz + k), (i * 3 + k * 5 + h) % 7 === 0 ? 'h3' : 'hedge');
  }
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    d.box(cx + Math.cos(a) * 2.5, 0.45, cz + Math.sin(a) * 2.5, 0.6, 0.1, 1.7, '#b48450', [0, -a, 0]);
  }
  d.stop(x - 1.6, z - 1.6, x + 2.6, z + 2.6, 4);
}

/** Between the places: hedges, trees, and houses that look over them. */
function gardens(d: Decor): void {
  const { grid } = d.game;
  for (const [side, z0, z1] of [[-1, 11, 33], [1, 63, 85]] as const) for (const x of [15, 43, 71, 99, 127]) {
    for (let z = z0; z <= z1; z++) {
      const near = side < 0 ? z > z1 - 2 : z < z0 + 2;
      if (x === 15 && near) continue;
      for (const dx of [0, 2]) grid.set(x + dx, LOW, z, near ? 'hedge' : 'hedge');
      for (const dx of [0, 1, 2]) grid.fill(x + dx, LOW + 1, z, x + dx, LOW + 6, z, 'barrier');
    }
    for (const k of [0, 1, 2]) tree(grid, x + 1, LOW, z0 + 4 + k * 7, k === 1 ? 'bloom' : 'hedge', 4 + ((x + k) % 2));
  }
  flowers(d, 20.5, 42.5, 5, 1.6, 3);
  flowers(d, 20.5, 54.5, 5, 1.6, 4);
  for (const x of [38, 50, 94, 106]) for (const z of [43.4, 53.6]) lamp(d, x, z);
  for (const [x, z] of [[61.5, 41], [82.5, 41], [61.5, 56], [82.5, 56]] as const) lamp(d, x, z);
  for (const x of [44, 100]) {
    flowers(d, x, 41.6, 6, 1.8, x);
    flowers(d, x, 55.4, 6, 1.8, x + 1);
    bench(d, x, 39.6, -1);
    bench(d, x, 57.4, 1);
  }
  for (const [x, z] of [[20, 38], [22, 59], [36, 40], [52, 39.5], [91, 39], [107, 40], [36, 57], [91, 58.5], [107, 57], [121, 38], [121, 58]] as const) tree(grid, x, LOW, z, (x + z) % 3 ? 'hedge' : 'bloom', 3 + (x % 2));
}

/** The eighth lot belongs to nobody: a pond with a few ducks. */
function pond(game: Game, d: Decor): void {
  const f = new Frame(game, FREE, LOW);
  for (let i = -8; i <= 7; i++) for (let k = -15; k <= -5; k++) {
    const r = Math.hypot((i + 0.5) / 7.5, (k + 10) / 5.2);
    if (r > 1) continue;
    const [x, z] = f.at(i + 0.5, k + 0.5).map(Math.floor) as [number, number];
    game.grid.set(x, LOW - 1, z, r > 0.82 ? 'path' : 'h1');
    game.grid.fill(x, LOW, z, x, LOW + 4, z, 'barrier');
  }
  for (const [x, z] of [[-9, -5], [8, -14]] as const) f.tree(x, z, 'hedge', 4);
  f.place();
  const shape = mergeGeometries(([[0.5, 0.3, 0.8, 0, 0.15, 0, '#fbf4e6'], [0.28, 0.3, 0.28, 0, 0.45, 0.32, '#3d8a84'], [0.16, 0.08, 0.2, 0, 0.42, 0.54, '#edc35a'], [0.3, 0.1, 0.2, 0, 0.28, -0.46, '#d3bd95']] as const)
    .map(([w, h, deep, x, y, z, color]) => painted(new BoxGeometry(w, h, deep).translate(x, y, z), color)));
  const ducks = [1, 1, 0.7].map((size) => {
    const m = new Mesh(shape, new MeshLambertMaterial({ vertexColors: true }));
    m.scale.setScalar(size);
    d.add(m);
    return m;
  });
  const [cx, cz] = f.at(0, -10);
  d.moves((_, time) => ducks.forEach((duck, i) => {
    const a = time * (0.14 + i * 0.03) + i * 2.1;
    duck.position.set(cx + Math.cos(a) * (3 + i), LOW + 0.02 + Math.sin(time * 2 + i) * 0.03, cz + Math.sin(a) * (1.8 + i * 0.5));
    duck.rotation.y = -a;
  }));
  bench(d, 24, 61.6, -1);
}

export function buildVillage(game: Game, room: RoomLike): Crew {
  const d = new Decor(game, room, LOW);
  ground(game);
  station(d);
  lime(d);
  gardens(d);
  pond(game, d);
  const stroll = (x0: number, x1: number, z: number, color: string, more: object = {}) => ({ color, way: [{ x: x0, z, wait: 2 }, { x: x1, z, wait: 3 }, { x: x1, z: z + 0.9 }, { x: x0, z: z + 0.9 }], ...more });
  return d.finish([
    stroll(18, 56, 50.2, '#6c86b8', { speed: 1 }),
    stroll(86, 122, 45.9, '#8aa95c', { speed: 1.2 }),
    { color: '#a583b5', speed: 0.9, way: [{ x: 16.4, z: 34, load: 'broom', wait: 2 }, { x: 16.4, z: 45, wait: 2 }] },
    { color: '#edc35a', speed: 1, way: [{ x: 60, z: 53, load: 'cart', wait: 2 }, { x: 46, z: 51.4 }, { x: 46, z: 52.6, wait: 3 }, { x: 60, z: 53 }] },
  ]);
}
