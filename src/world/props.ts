/** Furniture that makes a room its own place. Blocks stop the player, everything else is only to look at. */
import { BoxGeometry, Group, Mesh, MeshLambertMaterial, type Object3D } from 'three';
import { makeRng } from '../ai/rng.ts';
import type { BlockName } from './blocks.ts';
import type { Boxes } from './boxes.ts';
import type { Grid } from './grid.ts';

const SPINES = ['#a8483a', '#3d6f78', '#c99433', '#5f7f4c', '#4a5f94', '#8a5f7d', '#d8c6a2', '#7a4f34', '#2f5a55', '#c77b56'];
/** From one board to the next. */
const ROW = 1.18;
const CUBE = new BoxGeometry(1, 1, 1);

/**
 * A wall of books. It runs along x or z, `at` is the line of its back, and the books face `side`.
 * Needs two blocks of depth: the back and the books.
 */
export function bookshelf(grid: Grid, boxes: Boxes, s: { along: 'x' | 'z'; from: number; to: number; at: number; side: 1 | -1; floor: number; rows: number; seed: number }): void {
  const rng = makeRng(s.seed);
  const high = Math.ceil(s.rows * ROW);
  const front = s.at + s.side;
  const block = (u: number, v: number, y0: number, y1: number, b: BlockName) => (s.along === 'x' ? grid.fill(u, y0, v, u, y1, v, b) : grid.fill(v, y0, u, v, y1, u, b));
  for (let u = s.from; u <= s.to; u++) {
    block(u, s.at, s.floor, s.floor + high - 1, 'walnut');
    const end = u === s.from || u === s.to;
    block(u, front, s.floor, s.floor + high - 1, end ? 'walnut' : 'barrier');
    block(u, front, s.floor + high, s.floor + high, 'copper');
    block(u, s.at, s.floor + high, s.floor + high, 'copper');
  }
  const add = (u: number, v: number, y: number, lu: number, lv: number, h: number, c: string, tilt = 0) =>
    s.along === 'x' ? boxes.add(u, y, v, lu, h, lv, c, [0, 0, -tilt]) : boxes.add(v, y, u, lv, h, lu, c, [tilt, 0, 0]);
  const a = s.from + 1;
  const b = s.to;
  const middle = front + 0.5;
  for (let r = 0; r < s.rows; r++) {
    const y = s.floor + 0.06 + r * ROW;
    add((a + b) / 2, middle, y, b - a, 0.96, 0.12, '#9a6d4c');
    let u = a + 0.05;
    while (u < b - 0.2) {
      // Now and then a gap, sometimes with a book lying in it.
      if (rng() < 0.05) {
        if (rng() < 0.6) add(u + 0.3, middle, y + 0.15, 0.56, 0.6, 0.17, SPINES[Math.floor(rng() * SPINES.length)]!);
        u += 0.62;
        continue;
      }
      const w = 0.12 + rng() * 0.15;
      const h = 0.68 + rng() * 0.32;
      const leans = rng() < 0.05;
      if (u + w > b - 0.04) break;
      add(u + w / 2 + (leans ? 0.06 : 0), middle + s.side * (rng() * 0.08), y + 0.06 + h / 2, w * 0.94, 0.62, h, SPINES[Math.floor(rng() * SPINES.length)]!, leans ? 0.14 : 0);
      u += w + (leans ? 0.13 : 0);
    }
  }
}

/** A ladder that leans on a shelf running along x. `z` is the line of its feet, `side` where it leans to. */
export function ladder(boxes: Boxes, x: number, z: number, side: 1 | -1, floor: number, high: number): void {
  const lean = 0.07;
  const long = high / Math.cos(lean);
  const at = (k: number) => z + side * Math.tan(lean) * k;
  for (const dx of [-0.34, 0.34]) boxes.add(x + dx, floor + high / 2, at(high / 2), 0.1, long, 0.12, '#d9a860', [side * lean, 0, 0]);
  for (let y = 0.35; y < high; y += 0.42) boxes.add(x, floor + y, at(y), 0.64, 0.07, 0.1, '#c08a48');
  boxes.add(x, floor + high + 0.02, at(high) + side * 0.06, 0.95, 0.12, 0.14, '#edc35a');
}

/** A lamp on a long cable from the roof. */
export function hangingLamp(boxes: Boxes, glow: Boxes, x: number, y: number, z: number, top: number): void {
  boxes.add(x, (y + 0.5 + top) / 2, z, 0.07, top - y - 0.5, 0.07, '#47525f');
  boxes.add(x, y + 0.44, z, 0.5, 0.3, 0.5, '#bd8345');
  boxes.add(x, y + 0.2, z, 1.25, 0.24, 1.25, '#cf9455');
  glow.add(x, y - 0.06, z, 0.8, 0.3, 0.8, '#ffe2a0');
}

/** A big soft chair. Looks to +z, turned by `yaw`. */
export function armchair(grid: Grid, scene: Object3D, x: number, floor: number, z: number, yaw: number, color: string): void {
  const g = new Group();
  const soft = new MeshLambertMaterial({ color });
  const part = (px: number, py: number, pz: number, w: number, h: number, d: number) => {
    const m = new Mesh(CUBE, soft);
    m.position.set(px, py, pz);
    m.scale.set(w, h, d);
    m.castShadow = m.receiveShadow = true;
    g.add(m);
  };
  part(0, 0.26, 0.04, 1, 0.36, 0.9);
  part(0, 0.75, -0.44, 1.3, 1.4, 0.26);
  for (const s of [-1, 1]) part(s * 0.58, 0.4, 0.02, 0.22, 0.72, 0.98);
  g.position.set(x, floor, z);
  g.rotation.y = yaw;
  scene.add(g);
  grid.fill(Math.floor(x), floor, Math.floor(z), Math.floor(x), floor + 1, Math.floor(z), 'barrier');
}

/** A table, with a lamp if wanted: `lamp` is how far from its middle. */
export function table(grid: Grid, boxes: Boxes, glow: Boxes, x: number, floor: number, z: number, w: number, d: number, lamp?: number): void {
  boxes.add(x, floor + 0.84, z, w, 0.12, d, '#b48450');
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) boxes.add(x + sx * (w / 2 - 0.1), floor + 0.4, z + sz * (d / 2 - 0.1), 0.11, 0.8, 0.11, '#8a5f34');
  if (lamp !== undefined) {
    boxes.add(x + lamp, floor + 1.1, z, 0.08, 0.5, 0.08, '#47525f');
    boxes.add(x + lamp, floor + 0.93, z, 0.3, 0.06, 0.3, '#47525f');
    glow.add(x + lamp, floor + 1.42, z, 0.44, 0.34, 0.44, '#ffdf98');
  }
  for (let bx = Math.floor(x - w / 2 + 0.3); bx <= Math.floor(x + w / 2 - 0.3); bx++) for (let bz = Math.floor(z - d / 2 + 0.3); bz <= Math.floor(z + d / 2 - 0.3); bz++) grid.set(bx, floor, bz, 'barrier');
}

/** Books on the floor or on a table, one on top of the other. */
export function bookPile(boxes: Boxes, x: number, y: number, z: number, n: number, seed: number): void {
  const rng = makeRng(seed);
  let h = y;
  for (let i = 0; i < n; i++) {
    const thick = 0.09 + rng() * 0.08;
    boxes.add(x + rng() * 0.08, h + thick / 2, z + rng() * 0.08, 0.5 + rng() * 0.12, thick, 0.36 + rng() * 0.08, SPINES[Math.floor(rng() * SPINES.length)]!, [0, rng() * 0.9 - 0.45, 0]);
    h += thick;
  }
}
