/** Around the Know-It-All: rows of seats, flags, and many little robots that are on the player's side. */
import { BoxGeometry, Mesh, MeshLambertMaterial } from 'three';
import { Crowd, type Seat } from '../world/crowd.ts';
import type { Decor } from '../world/decor.ts';
import type { Crew } from '../world/workers.ts';

const W = 503;
/** Middle of the round square, and the machine. */
const MIDDLE = [W + 15, 48.5] as const;
const MACHINE = [W + 31.5, 48.5] as const;
const FIRST = 17;
const DEEP = 1.9;
const ROWS = 5;
/** The line on which the train comes in. */
export const RAILS = 62.5;
const FLAGS = ['#d0714f', '#4a9c95', '#edc35a', '#6c86b8'];

/** In which row a place is. Free are the way in and everything near the machine. */
function rowAt(x: number, z: number): number {
  const r = Math.hypot(x - MIDDLE[0], z - MIDDLE[1]);
  if (r < FIRST || Math.abs(z - MIDDLE[1]) < 5 || x > W + 25) return -1;
  return Math.min(ROWS - 1, Math.floor((r - FIRST) / DEEP));
}

export function arena(d: Decor, inside: (x: number, z: number) => boolean): { crew: Crew; crowd: Crowd } {
  const { grid } = d.game;
  for (let x = W; x <= W + 43; x++) for (let z = 20; z <= 76; z++) {
    const row = rowAt(x + 0.5, z + 0.5);
    if (row < 0 || !inside(x, z)) continue;
    d.fill(x, 0, z, x, row, z, row % 2 ? 'walnut' : 'copper');
    grid.set(x, d.floor + row, z, 'parquet');
    d.fill(x, row + 1, z, x, 11, z, 'barrier');
  }
  const seats: Seat[] = [];
  for (let row = 0; row < ROWS; row++) {
    const r = FIRST + (row + 0.5) * DEEP;
    const n = Math.floor((Math.PI * 2 * r) / 1.9);
    for (let i = 0; i < n; i++) {
      const a = ((i + (row % 2) * 0.5) / n) * Math.PI * 2;
      const [x, z] = [MIDDLE[0] + Math.cos(a) * r, MIDDLE[1] + Math.sin(a) * r];
      const whole = [[0.5, 0.5], [0.5, -0.5], [-0.5, 0.5], [-0.5, -0.5]].every(([p, q]) => rowAt(x + p!, z + q!) >= 0 && inside(Math.floor(x + p! * 2.4), Math.floor(z + q! * 2.4)));
      if (!whole || (i * 5 + row * 3) % 7 === 0) continue;
      seats.push({ x, up: rowAt(x, z) + 1, z, at: MACHINE });
    }
  }
  const crowd = new Crowd(d, seats, false);

  // Flags all around, moving a little in the air.
  const cloth = new BoxGeometry(0.06, 1.5, 2.3);
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * Math.PI * 2 + 0.22;
    const r = FIRST + ROWS * DEEP - 1.6;
    const [x, z] = [MIDDLE[0] + Math.cos(a) * r, MIDDLE[1] + Math.sin(a) * r];
    if (!inside(Math.floor(x), Math.floor(z)) || x > W + 41 || Math.abs(z - 48.5) < 5 || (x > W + 24 && z > 56)) continue;
    const base = Math.max(0, rowAt(x, z) + 1);
    d.box(x, base + 3.4, z, 0.2, 6.8, 0.2, '#b48450');
    d.box(x, base + 6.9, z, 0.36, 0.36, 0.36, '#edc35a');
    d.stop(x, z, x, z, 4);
    const flag = new Mesh(cloth, new MeshLambertMaterial({ color: FLAGS[i % 4]! }));
    d.add(flag);
    d.moves((_, time) => {
      const turn = 0.5 + Math.sin(time * 1.3 + i) * 0.22;
      flag.rotation.y = turn;
      flag.position.set(x + Math.sin(turn) * 1.2, d.floor + base + 5.9, z + Math.cos(turn) * 1.2);
    });
  }

  // Rails for the little train that comes when the test is won.
  for (const z of [RAILS - 0.8, RAILS + 0.8]) d.box(W + 78, 0.08, z, 100, 0.16, 0.16, '#55616f');
  for (let x = W + 29; x < W + 128; x += 1.5) d.box(x, 0.02, RAILS, 0.5, 0.1, 2.8, '#8d6247');
  d.box(W + 86, -0.5, RAILS, 84, 0.9, 3.4, '#c98a4b');

  const crew = d.finish([
    { color: '#d0714f', tool: 'flag', way: [{ x: W + 7.5, z: 42.4, face: [...MACHINE], wait: Infinity, doing: 'stamp' }] },
    { color: '#4a9c95', tool: 'flag', way: [{ x: W + 7.5, z: 54.6, face: [...MACHINE], wait: Infinity, doing: 'stamp' }] },
  ]);
  return { crew, crowd };
}
