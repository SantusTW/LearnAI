/** The town of chapter 5: one street, a river in the middle with a bridge, a square, and eight places that need a decision. */
import { text } from '../text/lang.ts';
import type { BlockName } from '../world/blocks.ts';
import { Decor } from '../world/decor.ts';
import type { Game, RoomLike } from '../world/game.ts';
import { LOW } from '../world/land.ts';
import { LAND, RIVER, type Riverland } from '../world/riverland.ts';
import { Sign } from '../world/signs.ts';
import type { Crew } from '../world/workers.ts';
import type { Plot } from './frame.ts';

const t = text.five.way;
const north = (x: number): Plot => ({ x, z: 34, yaw: 0 });
const south = (x: number): Plot => ({ x, z: 63, yaw: Math.PI });
export const PLOTS = {
  glass: north(28), files: north(55), power: north(90), open: north(117),
  mirror: south(55), tasks: south(90), court: south(117),
  meeting: { x: 136, z: 48, yaw: -Math.PI / 2 },
} as const satisfies Record<string, Plot>;
/** The middle of the square, next to the station. */
export const SQUARE = { x: 28, z: 66 } as const;
const STREET = 48.5;
/** What the floors of the places are made of. */
const FLOORS: Record<keyof typeof PLOTS, BlockName> = { glass: 'cream', files: 'parquet', power: 'concrete', open: 'parquet', mirror: 'mint', tasks: 'path', court: 'cream', meeting: 'parquet' };
/** From here to there, the street crosses the river. */
const BRIDGE = { z0: 44, z1: 52 } as const;
const GAPS = [15, 41, 103, 130] as const;

const wet = (x: number, z: number) => x >= RIVER.x0 && x <= RIVER.x1 && (z < BRIDGE.z0 || z > BRIDGE.z1);

function ground(game: Game): void {
  const { grid } = game;
  const { x0, x1, z0, z1 } = LAND;
  for (let x = x0; x <= x1; x++) for (let z = z0; z <= z1; z++) {
    const [cx, cz] = [x + 0.5, z + 0.5];
    const edge = x === x0 || x === x1 || z === z0 || z === z1;
    if (wet(x, z)) {
      // Nobody falls into the river.
      grid.fill(x, LOW - 2, z, x, LOW + 7, z, null);
      if (edge || x === RIVER.x0 || x === RIVER.x1) grid.fill(x, LOW, z, x, LOW + 7, z, 'barrier');
      continue;
    }
    let top: BlockName = 'grass';
    const round = Math.hypot(cx - SQUARE.x, cz - SQUARE.z);
    for (const [id, p] of Object.entries(PLOTS) as [keyof typeof PLOTS, Plot][]) {
      const [a, b] = p.yaw === 0 ? [cx - p.x, cz - p.z] : p.yaw === Math.PI ? [p.x - cx, p.z - cz] : [cz - p.z, p.x - cx];
      if (Math.abs(a) < 10.6 && b < 1.5 && b > -16) top = FLOORS[id];
      else if (Math.abs(a) < 2 && b > 0 && b < 12 && p.yaw !== -Math.PI / 2) top = 'path';
    }
    if (round < 12.4) top = round > 11.2 ? 'path' : (Math.floor(round / 1.7) + Math.floor((Math.atan2(cz - SQUARE.z, cx - SQUARE.x) / Math.PI) * 8)) % 2 ? 'cream' : 'concrete';
    const off = Math.abs(cz - STREET);
    if (cx < 134) {
      if (off < 2.6) top = (x + (z & 1) * 2) % 4 ? 'concrete' : 'path';
      else if (off < 4.2) top = 'path';
    }
    if (x < 14 && z > 28 && z < 69) top = 'concrete';
    if (x > 13 && x < 24 && z > 51 && z < 62 && round > 11) top = 'path';
    // The bridge, and the walls of the river.
    if (x >= RIVER.x0 - 1 && x <= RIVER.x1 + 1) top = z >= BRIDGE.z0 && z <= BRIDGE.z1 ? (x % 2 ? 'cream' : 'concrete') : 'concrete';
    grid.set(x, LOW - 1, z, top);
    grid.fill(x, LOW - 3, z, x, LOW - 2, z, x >= RIVER.x0 - 1 && x <= RIVER.x1 + 1 ? 'concrete' : 'soil');
    if (!edge) continue;
    // A hedge to see, and an unseen wall above it. At the platform there is no hedge, only the edge.
    const open = x === x0 && z > 28 && z < 69;
    if (!open) grid.set(x, LOW, z, 'hedge');
    grid.fill(x, LOW + (open ? 0 : 1), z, x, LOW + 9, z, 'barrier');
  }
}

function lamp(d: Decor, land: Riverland, x: number, z: number): void {
  d.box(x, 1.7, z, 0.16, 3.4, 0.16, '#3f5a54');
  d.box(x, 0.18, z, 0.5, 0.36, 0.5, '#3f5a54');
  d.box(x, 3.1, z, 0.7, 0.08, 0.08, '#3f5a54');
  d.light(x, 3.66, z, 0.5, 0.56, 0.5, '#fff3d4');
  d.box(x, 4.02, z, 0.72, 0.14, 0.72, '#3f5a54');
  land.cap(x, LOW + 4.09, z, 0.72, 0.72, 0.12);
  d.stop(x, z, x, z, 5);
}
function bench(d: Decor, land: Riverland, x: number, z: number, back: 1 | -1): void {
  d.box(x, 0.46, z, 2, 0.1, 0.6, '#4a9c95');
  d.box(x, 0.9, z + back * 0.32, 2, 0.6, 0.08, '#4a9c95');
  for (const s of [-0.8, 0.8]) d.box(x + s, 0.22, z, 0.1, 0.44, 0.5, '#47525f');
  land.cap(x, LOW + 1.2, z + back * 0.32, 2, 0.1, 0.1);
  d.stop(x - 0.6, z, x + 0.6, z, 2);
}

function bridge(d: Decor, land: Riverland): void {
  const middle = (RIVER.x0 + RIVER.x1 + 1) / 2;
  for (const [z, out] of [[BRIDGE.z0, -1], [BRIDGE.z1, 1]] as const) {
    // A wall with an arch below, and posts with lamps.
    d.fill(RIVER.x0 - 1, 0, z, RIVER.x1 + 1, 0, z, 'concrete');
    d.stop(RIVER.x0 - 1, z, RIVER.x1 + 1, z, 8);
    d.box(middle, 1.08, z + 0.5, 8.3, 0.16, 1.2, '#eadcc1');
    land.cap(middle, LOW + 1.16, z + 0.5, 8.3, 1.2, 0.1);
    for (const x of [RIVER.x0 - 0.5, RIVER.x1 + 1.5]) lamp(d, land, x, z + 0.5);
    for (const [x, h] of [[RIVER.x0 + 0.2, 0.5], [RIVER.x1 + 0.8, 0.5]] as const) d.box(x, -0.5, z + 0.5 + out * 0.3, 1, h, 1, '#aeb1ad');
    const s = new Sign(3, 0.56, t.river, { back: '#3d6f86', color: '#fbf4e6', max: 0.62, weight: 700 }, 120);
    s.position.set(middle, LOW + 0.56, z + 0.5 - out * 0.52);
    if (out > 0) s.rotation.y = Math.PI;
    d.add(s);
  }
  // Railings along the river.
  for (const x of [RIVER.x0 - 0.5, RIVER.x1 + 1.5]) for (const [from, to] of [[LAND.z0 + 1, BRIDGE.z0], [BRIDGE.z1 + 1, LAND.z1]] as const) {
    d.box(x, 0.95, (from + to) / 2, 0.1, 0.1, to - from, '#3f5a54');
    d.box(x, 0.5, (from + to) / 2, 0.06, 0.06, to - from, '#3f5a54');
    for (let z = from + 0.5; z < to; z += 1.9) d.box(x, 0.48, z, 0.1, 0.96, 0.1, '#3f5a54');
    d.stop(x, from, x, to - 1, 6);
  }
}

function station(d: Decor, land: Riverland): void {
  d.box(9.3, 0.02, 48.5, 0.5, 0.06, 40, '#fbf4e6');
  for (const [from, to] of [[32.5, 43.5], [53.5, 64.5]] as const) {
    d.box(11.7, 4.1, (from + to) / 2, 5, 0.2, to - from, '#3d6f86', [0, 0, 0.1]);
    for (const z of [from + 0.6, to - 0.6]) {
      d.box(13.2, 2, z, 0.26, 4, 0.26, '#3f5a54');
      d.stop(13.2, z, 13.2, z, 4);
    }
    bench(d, land, 11.8, from + 4, 1);
  }
  const s = new Sign(6.4, 1, t.station, { back: '#3d6f86', color: '#fbf4e6', max: 0.56, weight: 700 }, 110);
  s.rotation.y = Math.PI / 2;
  s.position.set(13.06, LOW + 4.9, 48.5);
  d.add(s);
  d.box(13, 4.9, 48.5, 0.1, 1.2, 6.6, '#26303a');
  for (const z of [45.4, 51.6]) {
    d.box(13, 2.2, z, 0.2, 4.4, 0.2, '#3f5a54');
    d.stop(13, z, 13, z, 5);
  }
}

/** Hedges between the places, and trees on both sides of the street. */
function gardens(d: Decor, land: Riverland): void {
  const tree = (x: number, z: number, tall: number, kind: 'green' | 'bloom') => {
    land.tree(x + 0.5, LOW, z + 0.5, tall, kind);
    d.stop(x, z, x, z, 5);
  };
  for (const [z0, z1, side] of [[LAND.z0 + 1, 36, -1], [61, LAND.z1 - 1, 1]] as const) for (const x of GAPS) {
    if (x === 15 && side > 0) continue;
    for (let z = z0; z <= z1; z++) for (const dx of [0, 1]) {
      d.game.grid.set(x + dx, LOW, z, 'hedge');
      d.game.grid.fill(x + dx, LOW + 1, z, x + dx, LOW + 6, z, 'barrier');
    }
    land.cap(x + 1, LOW + 1, (z0 + z1 + 1) / 2, 2, z1 - z0 + 1, 0.14);
    for (const k of [0, 1, 2]) land.tree(x + 1, LOW, z0 + 3 + k * 7.5, 6 + ((x + k) % 2), k === 1 ? 'bloom' : 'green');
  }
  // Snow on the hedge around everything.
  const { x0, x1, z0, z1 } = LAND;
  for (const [a, b] of [[x0, RIVER.x0], [RIVER.x1 + 1, x1 + 1]] as const) for (const z of [z0, z1]) land.cap((a + b) / 2, LOW + 1, z + 0.5, b - a, 1, 0.14);
  land.cap(x1 + 0.5, LOW + 1, (z0 + z1 + 1) / 2, 1, z1 - z0 + 1, 0.14);
  for (const [i, x] of [20, 34, 46, 63, 82, 98, 109, 124].entries()) {
    tree(x, 42, 5.6 + (i % 3) * 0.5, i % 2 ? 'green' : 'bloom');
    if (x > 40) tree(x, 54, 5.4 + ((i + 1) % 3) * 0.5, i % 2 ? 'bloom' : 'green');
  }
  for (const x of [24, 52, 60, 86, 94, 114, 120]) for (const z of [43.5, 53.5]) if (x > 40 || z < 50) lamp(d, land, x + 0.5, z);
  // Next to the ways in, never on them.
  for (const x of [58.9, 93.7, 112.4]) bench(d, land, x, 41.6, -1);
  for (const x of [61, 95.8, 121.6]) bench(d, land, x, 55.4, 1);
  // A flower bed on both banks.
  for (const [x, z] of [[66.5, 41.5], [79.5, 41.5], [66.5, 55.5], [79.5, 55.5]] as const) {
    d.box(x, 0.16, z, 3, 0.32, 1.6, '#a58a60');
    for (let i = 0; i < 12; i++) d.box(x - 1.2 + (i % 6) * 0.48, 0.5, z - 0.4 + Math.floor(i / 6) * 0.8, 0.3, 0.36, 0.3, ['#d0714f', '#edc35a', '#e09aa0', '#a583b5'][(i + x) % 4 | 0]!);
    land.cap(x, LOW + 0.64, z, 3, 1.5, 0.14);
    d.stop(x - 1.4, z - 0.6, x + 1.4, z + 0.6, 2);
  }
}

export function buildTown(game: Game, room: RoomLike, land: Riverland): Crew {
  const d = new Decor(game, room, LOW);
  ground(game);
  station(d, land);
  bridge(d, land);
  gardens(d, land);
  const stroll = (x0: number, x1: number, z: number, color: string, more: object = {}) => ({ color, way: [{ x: x0, z, wait: 2 }, { x: x1, z, wait: 3 }, { x: x1, z: z + 0.9 }, { x: x0, z: z + 0.9 }], ...more });
  return d.finish([
    stroll(18, 62, 51.2, '#6c86b8', { speed: 1 }),
    stroll(79, 128, 45.1, '#8aa95c', { speed: 1.2 }),
    { color: '#edc35a', speed: 1, way: [{ x: 101, z: 52, load: 'cart', wait: 2 }, { x: 84, z: 51.4 }, { x: 84, z: 52.4, wait: 3 }, { x: 101, z: 52.6 }] },
    { color: '#a583b5', speed: 0.9, way: [{ x: 47, z: 45.2, load: 'broom', wait: 2 }, { x: 36, z: 45.2, wait: 3 }] },
  ]);
}

/** The ground changes its colour with the seasons. */
export function lawn(game: Game, season: number): void {
  const { grid } = game;
  const want: BlockName = season < 1.5 ? 'grass' : season < 2.5 ? 'leafy' : 'snow';
  for (let x = LAND.x0; x <= LAND.x1; x++) for (let z = LAND.z0; z <= LAND.z1; z++) {
    for (const old of ['grass', 'leafy', 'snow'] as const) if (old !== want && grid.is(x, LOW - 1, z, old)) grid.set(x, LOW - 1, z, want);
  }
}
