/** The entrance: a giant keyboard. The player has just been typed in and walks over the keys. */
import { MeshLambertMaterial } from 'three';
import { Swarm } from '../world/boxes.ts';
import type { Decor } from '../world/decor.ts';
import { MID } from '../world/land.ts';
import { Letters, TURN } from '../world/letters.ts';
import type { Crew } from '../world/workers.ts';

const Z = MID + 0.5;
/** From one key to the next. The golden one in the middle of its row is the plate that opens the bridge. */
const PITCH = 2.7;
const KEY = 2.5;
export const PLATE = 18;
const ROWS: readonly (readonly [number, readonly string[]])[] = [
  [PLATE + PITCH, ['1', '2', '3', '4', '5', '6', '7']],
  [PLATE, ['Q', 'W', 'E', '', 'R', 'T', 'Y']],
  [PLATE - PITCH, ['A', 'S', 'D', 'F', 'G', 'H', 'J']],
  [PLATE - PITCH * 2, ['Z', 'X', 'C', 'V', 'B', 'N', 'M']],
];
/** How far a key stands out, and how far it goes down. */
const UP = 0.16;
const DOWN = 0.015;

export function entrance(d: Decor): Crew {
  const keys: { x: number; z: number; w: number; name: string; down: number }[] = [];
  for (const [x, names] of ROWS) names.forEach((name, i) => name && keys.push({ x, z: Z + (i - 3) * PITCH, w: KEY, name, down: 0 }));
  const near = PLATE - PITCH * 3;
  keys.push({ x: near, z: Z, w: PITCH * 5 - 0.2, name: 'Space', down: 0 }, { x: near, z: Z - PITCH * 3, w: KEY, name: 'Shift', down: 0 }, { x: near, z: Z + PITCH * 3, w: KEY, name: 'Esc', down: 0 });

  const caps = new Swarm(keys.map((k) => (k.name.length > 1 ? '#cfd6d2' : '#f6edda')), new MeshLambertMaterial());
  const letters = new Letters([...keys.map((k) => k.name), 'Enter']);
  caps.mesh.receiveShadow = true;
  d.add(caps.mesh, letters.mesh);
  letters.put(keys.length, PLATE, d.floor + 0.14, Z, 0.95, TURN.ground);
  d.moves((dt) => {
    const { at, onGround } = d.game.player;
    keys.forEach((k, i) => {
      const on = onGround && Math.abs(at.x - k.x) < KEY / 2 && Math.abs(at.z - k.z) < k.w / 2 && at.y < d.floor + 0.5 && d.game.mode === 'play';
      if (on && k.down < 0.05) d.game.sound.key();
      k.down += ((on ? 1 : 0) - k.down) * Math.min(1, dt * 16);
      const top = d.floor + UP + (DOWN - UP) * k.down;
      caps.put(i, k.x, top - 0.2, k.z, KEY, 0.4, k.w);
      letters.put(i, k.x, top + 0.012, k.z, k.name.length > 1 ? 0.75 : 1.5, TURN.ground);
    });
  });

  // A mouse, as big as a car, and the cable through which the player came.
  const [mx, mz] = [13.2, 56.3];
  d.box(mx, 0.45, mz, 4.6, 0.9, 2.9, '#f6edda');
  d.box(mx - 0.3, 1.1, mz, 3.6, 0.5, 2.5, '#f6edda');
  d.box(mx - 0.6, 1.45, mz, 2.2, 0.3, 2, '#ecdcc0');
  d.box(mx + 1.2, 1.12, mz, 1.6, 0.52, 0.12, '#26303a');
  d.box(mx + 1.3, 1.4, mz, 0.8, 0.36, 0.36, '#d0714f');
  d.box(mx + 7, 0.2, mz, 9.6, 0.24, 0.24, '#47525f');
  d.stop(11, 55, 15, 57, 4);
  const CABLES = ['#c98a4b', '#4a9c95', '#d0714f', '#edc35a', '#55616f', '#8aa95c'];
  CABLES.forEach((c, i) => d.round(-44, -1.4 - (i % 2) * 1.1, Z + (i - 2.5) * 1.5, 1.2, 96, c, [0, 0, Math.PI / 2]));
  d.box(3.4, -1.9, Z, 2.4, 3.6, 11, '#47525f');

  // The tunnel of cables around the first bridge. Light runs along it, into the machine.
  const ring = [[-3.6, 0.2], [-3.6, 3.4], [-2.2, 5.9], [2.2, 5.9], [3.6, 3.4], [3.6, 0.2]] as const;
  for (const x of [24.6, 27.2, 29.8]) {
    for (const s of [-1, 1]) d.box(x, 2.4, Z + s * 4.1, 0.7, 6.8, 0.6, '#c98a4b');
    d.box(x, 6.6, Z, 0.7, 0.6, 8.8, '#c98a4b');
    d.light(x - 0.4, 6.1, Z, 0.16, 0.3, 1.4);
  }
  ring.forEach(([dz, up], i) => d.round(27.2, up, Z + dz, 0.55, 8.4, CABLES[i]!, [0, 0, Math.PI / 2]));
  const sparks = new Swarm(Array.from({ length: 12 }, () => '#ffffff'), d.game.scenery.glowing('#fff6d8'));
  d.add(sparks.mesh);
  d.moves((_, time) => {
    for (let i = 0; i < 12; i++) {
      const [dz, up] = ring[i % 6]!;
      sparks.put(i, 23.2 + ((time * 2.6 + i * 2.9) % 8), d.floor + up, Z + dz, 0.5, 0.64, 0.64);
    }
  });

  return d.finish([
    { color: '#8aa95c', speed: 0.8, way: [{ x: 20.6, z: 44.8, wait: 1, load: 'broom' }, { x: 20.6, z: 40.8 }, { x: 17.4, z: 40.8, wait: 1 }, { x: 17.4, z: 44.8 }] },
    { color: '#d0714f', way: [{ x: 19.4, z: 53, wait: 2, face: [19.4, 60], load: 'letter' }, { x: 9, z: 52.6, wait: 2, face: [6, 53], load: null }] },
    { color: '#4a9c95', way: [{ x: 10.2, z: 56.4, face: [13, 56.4], wait: Infinity, doing: 'sort' }] },
  ]);
}
