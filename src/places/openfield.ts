/** The open field of chapter 6. At first there are only pegs in the grass. The road grows with every finished place. */
import { makeRng } from '../ai/rng.ts';
import { text } from '../text/lang.ts';
import type { BlockName } from '../world/blocks.ts';
import { Decor } from '../world/decor.ts';
import type { Game, RoomLike } from '../world/game.ts';
import { LOW } from '../world/land.ts';
import { LAND, PETALS } from '../world/meadows.ts';
import { Sign } from '../world/signs.ts';
import type { Crew } from '../world/workers.ts';
import type { Plot } from './frame.ts';

const t = text.six;
const north = (x: number): Plot => ({ x, z: 34, yaw: 0 });
const south = (x: number): Plot => ({ x, z: 63, yaw: Math.PI });
export const PLOTS = {
  idea: north(30), shed: north(58), base: north(86), track: north(114),
  repair: { x: 136, z: 48, yaw: -Math.PI / 2 },
  market: south(114), plan: south(86), table: south(30),
} as const satisfies Record<string, Plot>;
export type PlotId = keyof typeof PLOTS;
/** What lies on the ground of the places. Everywhere else, there is grass. */
const FLOORS: Record<PlotId, BlockName> = { idea: 'grass', shed: 'grass', base: 'soil', track: 'grass', repair: 'concrete', market: 'cream', plan: 'parquet', table: 'grass' };
const STREET = 48.5;
/** The road begins here, at the platform. */
const BEGIN = 14;

/** From the world to a place, as `Frame.inside` does. */
const within = (p: Plot, x: number, z: number): [number, number] => (p.yaw === 0 ? [x - p.x, z - p.z] : p.yaw === Math.PI ? [p.x - x, p.z - z] : [z - p.z, p.x - x]);

function ground(game: Game): void {
  const { grid } = game;
  const { x0, x1, z0, z1 } = LAND;
  for (let x = x0; x <= x1; x++) for (let z = z0; z <= z1; z++) {
    let top: BlockName = 'grass';
    for (const [id, p] of Object.entries(PLOTS) as [PlotId, Plot][]) {
      const [a, b] = within(p, x + 0.5, z + 0.5);
      if (Math.abs(a) < 10.6 && b < 1.5 && b > -16) top = FLOORS[id];
    }
    if (x < BEGIN && z > 28 && z < 69) top = 'concrete';
    grid.set(x, LOW - 1, z, top);
    grid.fill(x, LOW - 3, z, x, LOW - 2, z, 'soil');
    if (x === x0 || x === x1 || z === z0 || z === z1) grid.fill(x, LOW, z, x, LOW + 9, z, 'barrier');
  }
}

/** The cells of the road up to this place, in the order in which they are laid. */
function* road(to: number, spurs: readonly PlotId[]): Generator<[number, number, BlockName]> {
  for (let x = BEGIN; x <= to; x++) for (let z = 45; z <= 51; z++) yield [x, z, z === 45 || z === 51 ? 'path' : (x + (z & 1) * 2) % 4 ? 'cream' : 'path'];
  for (const id of spurs) {
    const p = PLOTS[id];
    if (p.x > 130) continue;
    for (let b = 2; b <= 12; b++) for (let a = -2; a <= 1; a++) {
      const z = p.yaw === 0 ? p.z + b - 1 : p.z - b;
      if (z < 45 || z > 51) yield [p.x + a, z, 'path'];
    }
  }
}
/** Lays the road to all these places. What is there already stays as it is. */
export async function lay(game: Game, places: readonly PlotId[], instantly: boolean): Promise<void> {
  const { grid } = game;
  const to = Math.max(BEGIN + 6, ...places.map((id) => Math.min(133, PLOTS[id].x + 2)));
  let last = -1;
  let n = 0;
  for (const [x, z, block] of road(to, places)) {
    if (!grid.is(x, LOW - 1, z, 'grass')) continue;
    grid.set(x, LOW - 1, z, block);
    if (instantly || x === last) continue;
    last = x;
    if (n++ % 3 === 0) game.sound.plank(n % 9);
    await game.wait(0.07);
  }
}

/** A post with the name of the place, and ropes between pegs around it. */
function plots(d: Decor): void {
  const at = (p: Plot, a: number, b: number): [number, number] => (p.yaw === 0 ? [p.x + a, p.z + b] : p.yaw === Math.PI ? [p.x - a, p.z - b] : [p.x - b, p.z + a]);
  const names = { idea: t.idea.name, shed: t.shed.name, base: t.base.name, track: t.track.name, repair: t.repair.name, market: t.market.name, plan: t.plan.name, table: t.table.name } as const;
  for (const [i, [id, p]] of (Object.entries(PLOTS) as [PlotId, Plot][]).entries()) {
    const peg = (a: number, b: number) => {
      const [x, z] = at(p, a, b);
      d.box(x, 0.4, z, 0.18, 0.8, 0.18, '#c99a63');
      d.box(x, 0.78, z, 0.22, 0.1, 0.22, '#d0453a');
    };
    const rope = (a0: number, b0: number, a1: number, b1: number) => {
      const [[x, z], [u, v]] = [at(p, a0, b0), at(p, a1, b1)];
      d.box((x + u) / 2, 0.68, (z + v) / 2, Math.max(0.04, Math.abs(u - x)), 0.04, Math.max(0.04, Math.abs(v - z)), '#fbf4e6');
    };
    for (const s of [-1, 1]) {
      for (const b of [1.6, -4.3, -10.2, -16.2]) peg(s * 10.9, b);
      rope(s * 10.9, 1.6, s * 10.9, -16.2);
      peg(s * 3.6, -16.2);
      peg(s * 4, 1.6);
      rope(s * 10.9, 1.6, s * 4, 1.6);
    }
    rope(-10.9, -16.2, 10.9, -16.2);
    // The name, where one comes in.
    const [x, z] = at(p, -5.6, 2.2);
    const [px, pz] = at(p, -5.6, 2.04);
    d.box(px, 0.95, pz, 0.2, 1.9, 0.2, '#8d6247');
    const turn = [0, p.yaw, 0] as const;
    d.box(x, 1.7, z, 3.5, 0.84, 0.14, '#a5784a', turn);
    const s = new Sign(3.3, 0.68, `${i + 1}. ${names[id]}`, { back: '#fbf4e6', max: 0.52, weight: 700 }, 110);
    const [u, v] = at(p, -5.6, 2.29);
    s.position.set(u, LOW + 1.7, v);
    s.rotation.y = p.yaw;
    d.add(s);
    d.stop(x, z, x, z, 4);
  }
}

function fence(d: Decor): void {
  const { x0, x1, z0, z1 } = LAND;
  const bar = (x: number, z: number, w: number, long: number) => {
    for (const up of [0.45, 0.85]) d.box(x, up, z, w, 0.09, long, '#d9bd8c');
  };
  for (const z of [z0 + 0.5, z1 + 0.5]) {
    bar((x0 + x1 + 1) / 2, z, x1 - x0, 0.09);
    for (let x = x0 + 1; x <= x1; x += 3) d.box(x, 0.5, z, 0.2, 1, 0.2, '#b48450');
  }
  bar(x1 + 0.5, (z0 + z1 + 1) / 2, 0.09, z1 - z0);
  for (let z = z0 + 2; z <= z1; z += 3) d.box(x1 + 0.5, 0.5, z, 0.2, 1, 0.2, '#b48450');
  for (const [from, to] of [[z0, 28], [69, z1]] as const) bar(x0 + 0.5, (from + to + 1) / 2, 0.09, to - from);
}

/** Little heads of flowers wherever nobody builds anything. */
function wild(d: Decor): void {
  const rng = makeRng(91);
  const free = (x: number, z: number) => {
    if (x < 16 || z < LAND.z0 + 2 || z > LAND.z1 - 1 || x > LAND.x1 - 2) return false;
    if (Math.abs(z - STREET) < 5.4) return false;
    return !Object.values(PLOTS).some((p: Plot) => {
      const [a, b] = within(p, x, z);
      return (Math.abs(a) < 12 && b < 4 && b > -20) || (Math.abs(a) < 3.5 && b >= 0 && b < 14);
    });
  };
  for (let i = 0; i < 130; i++) {
    const [cx, cz] = [16 + rng() * 140, LAND.z0 + rng() * 69];
    if (!free(cx, cz)) continue;
    const color = PETALS[i % PETALS.length]!;
    for (let k = 0; k < 9; k++) {
      const [x, z] = [cx + (rng() - 0.5) * 4, cz + (rng() - 0.5) * 4];
      if (!free(x, z)) continue;
      const up = 0.24 + rng() * 0.3;
      d.box(x, up / 2, z, 0.05, up, 0.05, '#6d9a50');
      const s = 0.17 + rng() * 0.1;
      d.box(x, up, z, s, s * 0.7, s, color, [0, rng() * 3, 0]);
    }
  }
  // The south side between the plan and the table stays empty: a pond with reeds.
  const [px, pz] = [58, 67];
  for (let i = -6; i <= 6; i++) {
    const w = Math.sqrt(1 - (i / 6.6) ** 2) * 9;
    d.box(px, 0.03, pz + i, w * 2 + 1.4, 0.05, 1.02, '#d9c68e');
    d.box(px, 0.07, pz + i, w * 2, 0.05, 1.02, '#63b3cd');
  }
  for (let i = 0; i < 20; i++) {
    const a = (i / 20) * Math.PI * 2;
    const [x, z] = [px + Math.cos(a) * 9.4, pz + Math.sin(a) * 6.6];
    if (Math.sin(a) < -0.5) continue;
    for (const k of [0, 1, 2]) d.box(x + k * 0.22, 0.6, z + (k % 2) * 0.3, 0.07, 1.1 + (k % 2) * 0.4, 0.07, '#7ba95c', [0.08 * k, 0, 0.06]);
    d.box(x, 1.24, z, 0.14, 0.34, 0.14, '#8d6247');
  }
  for (const [x, z] of [[54, 66], [61, 69], [57, 70]] as const) {
    d.round(x, 0.11, z, 1, 0.04, '#7fb060');
    d.box(x + 0.1, 0.24, z, 0.26, 0.2, 0.26, '#f3b9cb');
  }
  d.stop(px - 10, pz - 7, px + 10, pz + 7, 6);
}

function station(d: Decor): void {
  d.box(9.3, 0.02, 48.5, 0.5, 0.06, 40, '#fbf4e6');
  for (const z of [38, 59]) {
    d.box(11.6, 0.46, z, 0.7, 0.1, 2.6, '#4a9c95');
    d.box(11.3, 0.9, z, 0.08, 0.6, 2.6, '#4a9c95');
    for (const s of [-1, 1]) d.box(11.6, 0.22, z + s, 0.6, 0.44, 0.1, '#47525f');
    d.stop(11.3, z - 1, 11.8, z + 0.9, 2);
  }
  // Tubs with flowers, and the last sign of the line.
  for (const z of [33, 43.6, 53.4, 64]) {
    d.box(12.6, 0.3, z, 1, 0.6, 1, '#a5784a');
    for (let i = 0; i < 5; i++) d.box(12.3 + (i % 3) * 0.3, 0.74, z - 0.25 + (i % 2) * 0.46, 0.26, 0.26, 0.26, PETALS[i]!);
    d.stop(12.2, z - 0.4, 12.9, z + 0.4, 2);
  }
  const s = new Sign(6.4, 1, t.way.station, { back: '#4a9c95', color: '#fbf4e6', max: 0.56, weight: 700 }, 110);
  s.rotation.y = Math.PI / 2;
  s.position.set(13.06, LOW + 4.9, 48.5);
  d.add(s);
  d.box(13, 4.9, 48.5, 0.1, 1.2, 6.6, '#8d6247');
  for (const z of [45.4, 51.6]) {
    d.box(13, 2.2, z, 0.2, 4.4, 0.2, '#8d6247');
    d.stop(13, z, 13, z, 5);
  }
}

export function buildField(game: Game, room: RoomLike): Crew {
  const d = new Decor(game, room, LOW);
  ground(game);
  station(d);
  plots(d);
  fence(d);
  wild(d);
  const stroll = (x0: number, x1: number, z: number, color: string, more: object = {}) => ({ color, way: [{ x: x0, z, load: 'crate' as const, wait: 2 }, { x: x1, z, wait: 2 }, { x: x1, z: z + 0.9, load: null, wait: 2 }, { x: x0, z: z + 0.9 }], ...more });
  return d.finish([
    stroll(19, 48, 52.3, '#6c86b8', { speed: 1.1 }),
    stroll(66, 104, 44, '#8aa95c', { speed: 1.2, tool: 'hammer' }),
    { color: '#edc35a', speed: 1, way: [{ x: 101, z: 53, load: 'cart', wait: 2 }, { x: 70, z: 52.4 }, { x: 70, z: 53.4, wait: 3 }, { x: 101, z: 53.8 }] },
    { color: '#a583b5', speed: 0.9, way: [{ x: 43, z: 43.6, load: 'broom', wait: 2 }, { x: 22, z: 43.6, wait: 3 }] },
  ]);
}
