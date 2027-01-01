/** The player builds an AI here, so it is a workshop with tools as tall as a person. */
import { Swarm } from '../world/boxes.ts';
import type { Decor } from '../world/decor.ts';
import { hangingLamp } from '../world/props.ts';
import type { Crew } from '../world/workers.ts';

const W = 447;
const WOOD = '#b48450';
const STEEL = '#8a97a5';
const DARK = '#47525f';

/** Big tools on hooks, on a wall that faces `side`. */
function toolWall(d: Decor, x0: number, z: number, side: 1 | -1): void {
  const front = z + 0.5 + side * 0.62;
  d.fill(x0, 0, z, x0 + 15, 7, z, 'teal');
  d.fill(x0, 8, z, x0 + 15, 8, z, 'copper');
  const b = (x: number, up: number, w: number, h: number, c: string, turn = 0, depth = 0.24) => d.box(x0 + x, up, front, w, h, depth, c, [0, 0, turn * side]);
  for (const x of [1.4, 4.6, 7.6, 10.6, 13.8]) b(x, 6.6, 0.24, 0.24, '#edc35a', 0, 0.4);
  // Hammer, saw, spanner, screwdriver, ruler.
  b(1.4, 4.2, 0.36, 4.2, WOOD); b(1.4, 6, 2, 0.8, DARK, 0, 0.5);
  b(4.6, 3.6, 1.2, 3.6, '#c3c9ce', 0.06); for (let i = 0; i < 9; i++) b(5.24 + i * 0.022, 2 + i * 0.4, 0.2, 0.2, '#c3c9ce', 0.78); b(4.5, 5.9, 1.4, 1.2, '#d0714f', 0.06, 0.34);
  b(7.6, 4, 0.56, 3.4, STEEL); for (const s of [-1, 1]) { b(7.6 + s * 0.42, 6, 0.44, 1, STEEL, s * -0.2); b(7.6 + s * 0.4, 2.1, 0.4, 0.8, STEEL, s * 0.2); }
  b(10.6, 5.4, 0.7, 1.9, '#edc35a', 0, 0.5); b(10.6, 3.5, 0.24, 2.2, STEEL); b(10.6, 2.3, 0.42, 0.34, STEEL);
  b(13.8, 4.2, 0.9, 5, '#ecdcc0'); for (let i = 0; i < 12; i++) b(13.5, 2 + i * 0.4, i % 3 ? 0.3 : 0.5, 0.06, DARK, 0, 0.28);
  d.stop(x0, z, x0 + 15, z + (side > 0 ? 1 : 0), 9);
}

export function workshop(d: Decor): Crew {
  const { boxes, glow, floor } = d;
  toolWall(d, W + 4, 23, 1);
  toolWall(d, W + 25, 23, 1);
  toolWall(d, W + 4, 73, -1);
  toolWall(d, W + 25, 73, -1);

  // Benches in front of the walls, with work on them.
  const bench = (x: number, z: number) => {
    d.box(x, 1.02, z, 6.4, 0.22, 1.8, WOOD);
    for (const sx of [-2.9, 2.9]) for (const sz of [-0.7, 0.7]) d.box(x + sx, 0.46, z + sz, 0.24, 0.92, 0.24, '#8a5f34');
    d.box(x, 0.4, z, 5.6, 0.12, 1.5, '#8a5f34');
    d.stop(x - 3.1, z - 0.8, x + 3.1, z + 0.8, 4);
  };
  bench(W + 12, 27.4);
  bench(W + 33, 27.4);
  bench(W + 12, 70);
  // A little robot that is not finished yet: body and head are there, the arms lie next to it.
  const [rx, rz] = [W + 12.4, 27.4];
  d.box(rx, 1.42, rz, 0.62, 0.52, 0.44, '#8aa95c');
  d.box(rx, 2, rz, 0.8, 0.58, 0.6, '#d99f5e');
  for (const s of [-0.19, 0.19]) { d.box(rx + s, 2.08, rz + 0.31, 0.24, 0.24, 0.03, '#fffaf0'); d.box(rx + s, 2.06, rz + 0.33, 0.1, 0.14, 0.03, '#26303a'); }
  d.box(rx + 1.3, 1.2, rz + 0.2, 0.5, 0.14, 0.18, '#55616f', [0, 0.4, 0]);
  d.box(rx + 1.6, 1.2, rz - 0.3, 0.5, 0.14, 0.18, '#55616f', [0, -0.3, 0]);
  // Cogs, a vice, paint and boards.
  for (const [x, up, z, r, c] of [[W + 9.8, 1.25, 27.2, 0.9, '#edc35a'], [W + 31.4, 1.25, 27.5, 1.1, '#cf9455'], [W + 31.5, 1.47, 27.4, 0.7, '#4a9c95'], [W + 10.3, 1.25, 70, 1, '#d0714f']] as const) {
    d.round(x, up, z, r, 0.2, c);
    for (let i = 0; i < 4; i++) d.box(x, up, z, r * 1.3, 0.18, 0.2, c, [0, (i * Math.PI) / 4, 0]);
    d.round(x, up + 0.02, z, r * 0.3, 0.22, DARK);
  }
  d.box(W + 34.8, 1.5, 27.6, 0.7, 0.7, 0.9, DARK);
  d.box(W + 34.8, 1.7, 28.3, 0.16, 0.16, 0.9, STEEL);
  (['#4a9c95', '#d0714f', '#edc35a'] as const).forEach((c, i) => { d.round(W + 13 + i * 0.9, 1.4, 70.1, 0.6, 0.6, STEEL); d.round(W + 13 + i * 0.9, 1.72, 70.1, 0.5, 0.05, c); });
  for (let i = 0; i < 6; i++) d.box(W + 33, 0.14 + i * 0.22, 69.6 + (i % 2) * 0.14, 6, 0.18, 1.1, i % 2 ? '#d8b684' : '#c99a63', [0, (i - 2.5) * 0.02, 0]);
  d.stop(W + 30, 69, W + 35.9, 70.2, 3);
  for (const x of [W + 12, W + 33]) for (const z of [28.6, 69]) hangingLamp(boxes, glow, x, floor + 9.6, z, 88);

  // Sparks where somebody is welding.
  const sparks = new Swarm(Array.from({ length: 14 }, () => '#ffffff'), d.game.scenery.glowing('#fff1b0'));
  d.add(sparks.mesh);
  d.moves((_, time) => {
    const on = (time % 5.2) < 2.6;
    for (let i = 0; i < 14; i++) {
      const k = (time * 1.7 + i * 0.173) % 1;
      const a = i * 2.4;
      const s = on ? 0.07 * (1 - k) : 0.001;
      sparks.put(i, W + 33.2 + Math.cos(a) * k * 0.9, floor + 1.35 + Math.sin(k * Math.PI) * 0.7, 27.7 + Math.sin(a) * k * 0.6, s, s, s);
    }
  });

  return d.finish([
    { color: '#d0714f', tool: 'hammer', way: [{ x: W + 12.4, z: 29, face: [W + 12.4, 26], wait: Infinity, doing: 'stamp' }] },
    { color: '#4a9c95', way: [{ x: W + 33.2, z: 29, face: [W + 33.2, 26], wait: Infinity, doing: 'sort' }] },
    { color: '#edc35a', way: [{ x: W + 21.5, z: 29.2, wait: 2, face: [W + 21.5, 24], load: 'cog' }, { x: W + 16.6, z: 29.2, wait: 2, face: [W + 14, 27], load: null }] },
    { color: '#8aa95c', speed: 0.8, way: [{ x: W + 18, z: 69, wait: 1, load: 'broom' }, { x: W + 26, z: 68.4 }, { x: W + 22, z: 70.4, wait: 1 }] },
    { color: '#6c86b8', speed: 0.9, way: [{ x: W + 6, z: 67.8, wait: 3, load: 'cart' }, { x: W + 15.6, z: 67.8, wait: 4 }] },
  ]);
}
