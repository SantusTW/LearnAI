/** The short shelf stands in a warehouse: everything around it is endless, only the shelf is not. */
import { makeRng } from '../ai/rng.ts';
import type { Decor } from '../world/decor.ts';
import { hangingLamp, ladder } from '../world/props.ts';
import type { Crew } from '../world/workers.ts';

const W = 357;
const CARD = ['#c9a06a', '#d8b684', '#c08f58', '#4a9c95', '#d0714f', '#8fa0b0', '#dcc79c'];

/** Open steel shelves, full of boxes. They run along x, and the boxes face `side`. */
function rack(d: Decor, x0: number, x1: number, z: number, side: 1 | -1, rows: number, seed: number): void {
  const rng = makeRng(seed);
  const long = x1 - x0;
  const PITCH = 2.1;
  for (let x = x0; x <= x1 + 0.1; x += long / Math.round(long / 4)) for (const dz of [-0.85, 0.85]) d.box(x, (rows * PITCH) / 2, z + dz, 0.2, rows * PITCH + 0.3, 0.2, '#3d6f9c');
  for (let r = 0; r < rows; r++) {
    const y = 0.25 + r * PITCH;
    d.box((x0 + x1) / 2, y, z, long, 0.14, 1.9, '#8a9099');
    d.box((x0 + x1) / 2, y, z + side * 0.95, long, 0.26, 0.12, '#e08a3c');
    for (let x = x0 + 0.25; x < x1 - 0.5; ) {
      const w = Math.min(0.6 + rng() * 0.9, x1 - x - 0.15);
      const h = 0.55 + rng() * 1;
      if (rng() < 0.9) {
        const c = CARD[Math.floor(rng() * rng() * CARD.length)]!;
        const depth = 1 + rng() * 0.6;
        d.box(x + w / 2, y + 0.07 + h / 2, z + side * 0.1, w * 0.94, h, depth, c);
        d.box(x + w / 2, y + 0.07 + h * 0.55, z + side * (0.1 + depth / 2 + 0.01), Math.min(0.34, w * 0.5), 0.2, 0.02, '#fbf4e6');
        if (h < 0.75 && rng() < 0.6) d.box(x + w / 2, y + 0.07 + h * 1.45, z, w * 0.6, h * 0.86, 0.7, CARD[Math.floor(rng() * 3)]!);
      }
      x += w + 0.06;
    }
  }
  d.stop(x0, z - 0.9, x1, z + 0.9, 7);
}

export function warehouse(d: Decor): Crew {
  const { boxes, glow, floor } = d;
  rack(d, W + 5, W + 17, 24, 1, 5, 11);
  rack(d, W + 20, W + 32, 24, 1, 5, 12);
  rack(d, W + 5, W + 17, 73.5, -1, 5, 13);
  rack(d, W + 20, W + 32, 73.5, -1, 5, 14);
  ladder(boxes, W + 11.5, 26.4, -1, floor, 9);
  ladder(boxes, W + 27.5, 71.1, 1, floor, 9);
  // Yellow lanes for the carts, and boxes that wait on wooden boards.
  for (const z of [30, 67]) d.fill(W + 3, -1, z, W + 34, -1, z, 'gold');
  for (const [x, z, n] of [[W + 4.5, 32.5, 3], [W + 31.5, 33, 5], [W + 31.5, 63, 4], [W + 4.5, 64.5, 2], [W + 34, 57, 3]] as const) {
    d.box(x, 0.12, z, 2, 0.14, 2, '#b48450');
    for (let i = 0; i < n; i++) d.box(x + ((i % 2) - 0.5) * 0.95, 0.62 + Math.floor(i / 4) * 0.9, z + ((i >> 1) % 2 ? 0.48 : -0.48), 0.9, 0.86, 0.88, CARD[(i * 3 + Math.round(z)) % CARD.length]!, [0, (i % 3) * 0.06, 0]);
    d.stop(x - 0.9, z - 0.9, x + 0.9, z + 0.9, 4);
  }
  for (const x of [W + 11, W + 27]) for (const z of [33, 64]) hangingLamp(boxes, glow, x, floor + 10.5, z, 90);

  return d.finish([
    { color: '#edc35a', speed: 1, way: [{ x: W + 8, z: 28.2, wait: 3, face: [W + 8, 24], load: 'crates' }, { x: W + 28, z: 28.2, wait: 4, face: [W + 28, 24] }] },
    { color: '#4a9c95', way: [
      { x: W + 23, z: 69.6, wait: 2, face: [W + 23, 74], load: 'crate' }, { x: W + 27.5, z: 69.8 }, { x: W + 27.5, z: 70.75, face: [W + 27.5, 74], wait: 0.3 },
      { x: W + 27.5, z: 71.1, y: 6.2, face: [W + 27.5, 74], wait: 3, doing: 'sort' }, { x: W + 27.5, z: 70.75, face: [W + 27.5, 74], load: null, wait: 0.3 }, { x: W + 26, z: 69.5 },
    ] },
    // Counts everything.
    { color: '#d0714f', way: [{ x: W + 9, z: 69.4, wait: 6, face: [W + 9, 74], doing: 'read' }, { x: W + 14, z: 69.4, wait: 6, face: [W + 14, 74], doing: 'read' }] },
    { color: '#8aa95c', speed: 0.8, way: [{ x: W + 30, z: 37.5, wait: 1, load: 'broom' }, { x: W + 33.5, z: 41 }, { x: W + 31, z: 40.5, wait: 1 }] },
  ]);
}
