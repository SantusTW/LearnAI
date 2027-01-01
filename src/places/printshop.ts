/** "Next word" writes one word after the other, so it is a print shop. */
import { CylinderGeometry, Mesh, MeshLambertMaterial, PlaneGeometry } from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type { Decor } from '../world/decor.ts';
import { Letters, paperStrip, TURN } from '../world/letters.ts';
import { ladder } from '../world/props.ts';
import type { Crew } from '../world/workers.ts';

const INK = '#3d5a80';
const PAPER = '#fbf4e6';

export function printShop(d: Decor): Crew {
  const { floor } = d;
  d.checker(30, 29, 59, 67, 'concrete', 'cream', 2);

  // Endless strips of paper on both sides, with the words that this machine likes best.
  const strip = paperStrip('the cat slept in the sun . the dog ran to the door . the little bird sang a song .');
  for (const [z, turn, way] of [[32.4, 0, 1], [64.6, Math.PI, -1]] as const) {
    const [x0, x1] = [34, 57];
    const high = 1.9;
    strip.texture.repeat.x = (x1 - x0) / high / strip.long;
    const paper = new Mesh(new PlaneGeometry(x1 - x0, high), new MeshLambertMaterial({ map: strip.texture.clone(), emissive: PAPER, emissiveIntensity: 0.3 }));
    paper.position.set((x0 + x1) / 2, floor + 7.4, z);
    paper.rotation.y = turn;
    d.add(paper);
    d.moves((dt) => (paper.material.map!.offset.x += way * dt * 0.05));
    const back = way * -0.5;
    for (const x of [x0, x1]) {
      d.round(x, 7.4, z + back * 0.6, 0.8, 2.5, INK);
      d.round(x, 3.6, z + back * 0.6, 0.3, 7.2, '#55616f');
      d.round(x, 8.75, z + back * 0.6, 1, 0.24, '#edc35a');
      d.stop(x - 0.2, z + back * 0.6, x - 0.2, z + back * 0.6);
    }
    for (const x of [41.5, 49.5]) d.box(x, 8.6, z + back * 0.3, 0.16, 0.5, 0.16, '#55616f');
    d.box((x0 + x1) / 2, 8.9, z + back * 0.3, x1 - x0, 0.14, 0.14, '#55616f');
  }

  // The big press on the left: three rollers that turn against each other.
  d.box(42, 2.3, 30.7, 6, 4.6, 0.36, INK);
  for (const z of [30.7, 34.1]) d.box(42, 4.7, z, 6.4, 0.3, 0.6, '#edc35a');
  // Open in front, so that the rollers can be seen.
  for (const x of [39.25, 44.75]) d.box(x, 2.3, 34.1, 0.5, 4.6, 0.4, INK);
  for (const [x, up] of [[40.5, 1.6], [43.4, 1.6], [41.95, 3.3]] as const) d.box(x, up, 34.05, 0.36, 0.36, 0.5, '#edc35a');
  d.box(42, 0.75, 34.1, 5.2, 0.5, 0.36, INK);
  d.box(42, 0.25, 32.4, 6.8, 0.5, 4.2, '#26303a');
  d.stop(39, 30, 45, 34, 5);
  const roller = (r: number) => {
    const ridges = Array.from({ length: 10 }, (_, i) => new CylinderGeometry(0.09, 0.09, 2.7, 5).translate(r, 0, 0).rotateY((i / 10) * Math.PI * 2));
    return mergeGeometries([new CylinderGeometry(r, r, 3, 18), ...ridges]).rotateX(Math.PI / 2);
  };
  for (const [x, up, r, c, way] of [[40.5, 1.6, 0.95, '#55616f', 1], [43.4, 1.6, 0.95, '#55616f', -1], [41.95, 3.3, 0.95, '#d0714f', -1]] as const) {
    const m = new Mesh(roller(r), new MeshLambertMaterial({ color: c }));
    m.position.set(x, floor + up, 32.4);
    d.add(m);
    d.moves((_, time) => (m.rotation.z = way * time * 0.9));
  }
  for (let i = 0; i < 9; i++) d.box(46.6, 0.06 + i * 0.07, 32.4, 1.5, 0.06, 2, i % 3 ? PAPER : '#e6dcc4');
  d.stop(46, 31, 47, 33, 1);

  // A case with big wooden letters, and two giants next to the entrance.
  const faces: { c: string; x: number; up: number; z: number; high: number; turn: (typeof TURN)[keyof typeof TURN] }[] = [];
  const names = 'ABCDEFGHIKLMNOPRSTUW';
  for (let i = 0; i < 15; i++) {
    const [x, up] = [49.3 + (i % 5) * 1.5, 0.95 + Math.floor(i / 5) * 1.6];
    d.box(x, up, 30.9, 1.05, 1.05, 0.9, ['#e6d3a8', '#d8b684', '#e6d3a8', '#cf9f6a'][i % 4]!);
    faces.push({ c: names[(i * 7) % names.length]!, x, up, z: 31.37, high: 0.95, turn: TURN.left });
  }
  for (let r = 0; r < 4; r++) d.box(52.3, 0.3 + r * 1.6, 30.9, 8, 0.16, 1.1, '#7c543b');
  for (const x of [48.4, 56.2]) d.box(x, 2.6, 30.9, 0.2, 5.2, 1.2, '#7c543b');
  d.box(52.3, 2.6, 30.3, 7.8, 5.2, 0.12, '#8d6247');
  d.stop(48, 30, 56, 31, 6);
  ladder(d.boxes, 54.5, 32.2, -1, floor, 4.8);
  for (const [z, c, color] of [[39, 'A', '#d0714f'], [58.5, 'Z', '#4a9c95']] as const) {
    d.box(33.6, 1.2, z, 2.4, 2.4, 2.4, color);
    d.box(33.6, 1.2, z, 2.46, 0.3, 2.46, '#edc35a', [0, 0, 0]);
    faces.push({ c, x: 32.36, up: 1.25, z, high: 2, turn: TURN.toEntrance }, { c, x: 33.6, up: 1.25, z: z + (z < 48 ? 1.24 : -1.24), high: 2, turn: z < 48 ? TURN.left : TURN.right });
    d.stop(32.5, z - 1, 34.5, z + 1, 4);
  }

  // Printed sheets that hang up to dry, and barrels full of ink.
  const printed = ['cat', 'sun', 'door', 'bird', 'song', 'dog', 'tree', 'moon'];
  for (const x of [36.5, 46, 55.5]) {
    d.box(x, 2, 62.4, 0.16, 4, 0.16, '#8a5f34');
    d.stop(x, 62.4, x, 62.4);
  }
  d.box(46, 3.9, 62.4, 19, 0.05, 0.05, '#26303a');
  printed.forEach((c, i) => {
    const x = 38.2 + i * 2.25;
    d.box(x, 2.85, 62.4, 1.6, 2, 0.04, PAPER);
    d.box(x, 3.9, 62.4, 0.14, 0.24, 0.12, '#d0714f');
    faces.push({ c, x, up: 2.95, z: 62.36, high: 0.85, turn: TURN.right });
  });
  (['#3d5a80', '#d0714f', '#edc35a', '#26303a', '#4a9c95'] as const).forEach((c, i) => {
    const [x, z] = [[49.5, 65.4], [51.2, 65.6], [52.9, 65.3], [51.9, 64.2], [38, 65.5]][i] as [number, number];
    d.round(x, 0.65, z, 1.3, 1.3, '#7d8fa3');
    d.round(x, 1.28, z, 1.1, 0.06, c);
    d.round(x, 0.7, z, 1.36, 0.14, c);
    d.stop(x - 0.4, z - 0.4, x + 0.4, z + 0.4, 2);
  });
  const letters = new Letters(faces.map((f) => f.c));
  faces.forEach((f, i) => letters.put(i, f.x, floor + f.up, f.z, f.high, f.turn, 1.5));
  d.add(letters.mesh);

  return d.finish([
    // Brings letters from the case to the press.
    { color: '#edc35a', way: [{ x: 51.5, z: 33.4, wait: 3, face: [51.5, 30], doing: 'sort', load: null }, { x: 51, z: 34.6, load: 'letter' }, { x: 45.9, z: 35.4, wait: 1.5, face: [44, 33] }, { x: 46.2, z: 36, load: null }] },
    { color: '#4a9c95', way: [{ x: 41.2, z: 35.4, face: [41.2, 32], wait: Infinity, doing: 'sort' }] },
    // Looks after the drying sheets.
    { color: '#d0714f', way: [{ x: 38.4, z: 60.9, wait: 2.5, face: [38.4, 64], load: 'paper' }, { x: 47, z: 60.9, wait: 3, face: [47, 64], load: null, doing: 'sort' }, { x: 53.8, z: 60.7, wait: 2, face: [53.8, 64] }] },
    { color: '#8aa95c', speed: 0.8, way: [{ x: 35.4, z: 35.4, load: 'broom', wait: 1 }, { x: 37.8, z: 35.8 }, { x: 36.8, z: 37.4, wait: 1 }] },
  ]);
}
