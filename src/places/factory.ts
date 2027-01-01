/** The chopper cuts words into pieces with numbers. Around it is a factory that sends these pieces on. */
import { Mesh, MeshLambertMaterial, BoxGeometry, Group } from 'three';
import { pack } from '../text/lang.ts';
import { Swarm } from '../world/boxes.ts';
import type { Decor } from '../world/decor.ts';
import { Letters, TURN } from '../world/letters.ts';
import type { Crew } from '../world/workers.ts';

const W = 163;
const WOOD = ['#c9a06a', '#d8b684', '#c08f58'];
/** Gap between two crates on a belt. */
const GAP = 3.1;

export function factory(d: Decor): Crew {
  const { floor } = d;
  // Warning stripes in front of the table with the blade.
  for (let z = 37; z <= 59; z++) d.fill(W + 20, -1, z, W + 20, -1, z, Math.floor(z / 2) % 2 ? 'gold' : 'ink');

  // A belt on each side. Crates come out of one tunnel and disappear in the other.
  const [x0, x1] = [W + 3, W + 34];
  const n = Math.ceil((x1 - x0) / GAP);
  const loop = n * GAP;
  const crates = new Swarm(Array.from({ length: n * 2 }, (_, i) => WOOD[i % 3]!));
  const bands = new Swarm(Array.from({ length: n * 2 }, () => '#8a6236'));
  const { parcels } = pack.props;
  const labels = new Letters(Array.from({ length: n * 2 }, (_, i) => parcels[i % parcels.length]!).flatMap(([text, id]) => [text, String(id)]));
  const slats = new Swarm(Array.from({ length: 62 }, () => '#566372'));
  d.add(crates.mesh, bands.mesh, labels.mesh, slats.mesh);
  for (const [z, face] of [[29.5, 1], [67.5, -1]] as const) {
    d.box((x0 + x1) / 2, 0.5, z, x1 - x0, 0.5, 1.9, '#3b4653');
    for (const s of [-1, 1]) d.box((x0 + x1) / 2, 0.82, z + s * 1, x1 - x0, 0.34, 0.16, '#edc35a');
    for (let x = x0 + 1; x < x1; x += 3) d.box(x, 0.15, z, 0.3, 0.5, 1.7, '#55616f');
    d.stop(x0, z - 0.8, x1, z + 0.8, 4);
    for (const x of [x0 - 0.3, x1 + 0.3]) {
      for (const s of [-1, 1]) d.box(x, 1.5, z + s * 1.35, 2, 3, 0.5, '#4a9c95');
      d.box(x, 3.1, z, 2, 0.6, 3.2, '#4a9c95');
      d.box(x, 1.7, z, 0.4, 2.4, 2.3, '#1d252d');
      d.light(x + (x < 180 ? 1.02 : -1.02), 3.1, z + face * 0.9, 0.08, 0.26, 0.26, '#a9d67a');
      d.stop(x - 1, z - 1.3, x + 0.9, z + 1.3, 5);
    }
  }
  d.moves((_, time) => {
    for (let side = 0; side < 2; side++) {
      const [z, way, turn] = side ? ([67.5, -1, TURN.right] as const) : ([29.5, 1, TURN.left] as const);
      for (let i = 0; i < n; i++) {
        const far = (time * 1.15 + i * GAP) % loop;
        const x = way > 0 ? x0 + far : x1 - far;
        const k = side * n + i;
        // Inside the tunnels they are out of sight.
        const shown = x > x0 - 0.2 && x < x1 + 0.2 ? 1 : 0.001;
        crates.put(k, x, floor + 1.46, z, 1.25 * shown, 1.15 * shown, 1.1 * shown);
        bands.put(k, x, floor + 1.46, z, 1.3 * shown, 0.12 * shown, 1.15 * shown);
        const front = z + (side ? -1 : 1) * 0.565;
        labels.put(k * 2, x, floor + 1.77, front, 0.42 * shown, turn, 1.15);
        labels.put(k * 2 + 1, x, floor + 1.17, front, 0.46 * shown, turn, 1.15);
      }
      for (let i = 0; i < 31; i++) {
        const far = (time * 1.15 + i) % 31;
        slats.put(side * 31 + i, way > 0 ? x0 + far : x1 - far, floor + 0.78, z, 0.12, 0.06, 1.84);
      }
    }
  });

  // Two big arms that look after the crates.
  const metal = new MeshLambertMaterial({ color: '#d0714f' });
  const grey = new MeshLambertMaterial({ color: '#47525f' });
  for (const [x, z, phase] of [[W + 11, 32.9, 0], [W + 26, 64.1, 2.4]] as const) {
    const side = z < 48 ? -1 : 1;
    const base = new Group();
    const lower = new Group();
    const upper = new Group();
    const part = (g: Group, m: MeshLambertMaterial, w: number, h: number, dd: number, y: number) => {
      const o = new Mesh(new BoxGeometry(w, h, dd), m);
      o.position.y = y;
      o.castShadow = true;
      g.add(o);
    };
    part(base, grey, 1.2, 0.5, 1.2, 0.5);
    part(lower, metal, 0.55, 2.6, 0.6, 1.2);
    part(lower, grey, 0.7, 0.7, 0.8, 0);
    part(upper, metal, 0.45, 2, 0.45, 0.9);
    part(upper, grey, 0.62, 0.62, 0.7, 0);
    part(upper, grey, 0.9, 0.2, 0.9, 2);
    lower.position.y = 1;
    upper.position.y = 2.5;
    lower.add(upper);
    base.add(lower);
    base.position.set(x, floor, z);
    d.add(base);
    d.round(x, 0.15, z, 1.9, 0.3, '#edc35a');
    d.stop(x - 0.6, z - 0.6, x + 0.6, z + 0.6, 4);
    d.moves((_, time) => {
      const k = time * 0.55 + phase;
      base.rotation.y = (side > 0 ? 0 : Math.PI) + Math.sin(k) * 0.9;
      lower.rotation.x = 0.28 + Math.sin(k * 2) * 0.16;
      upper.rotation.x = 1.45 + Math.cos(k * 2) * 0.25;
    });
  }

  // Pipes behind the belts, a tank at each end, and crates that wait.
  for (const z of [27.4, 69.6]) {
    (['#4a9c95', '#c98a4b', '#edc35a'] as const).forEach((c, i) => d.round(W + 18.5, 4.6 + i * 0.95, z, 0.6, 31, c, [0, 0, Math.PI / 2]));
    for (const x of [W + 6, W + 18.5, W + 31]) d.box(x, 3.6, z, 0.4, 7, 0.9, '#55616f');
  }
  for (const [x, z] of [[W + 33.4, 34], [W + 33.4, 63]] as const) {
    d.round(x, 3, z, 3.2, 6, '#7d8fa3');
    d.round(x, 6.1, z, 2.6, 0.5, '#55616f');
    for (const up of [1, 5]) d.round(x, up, z, 3.34, 0.3, '#edc35a');
    d.box(x - 1.7, 3, z, 0.1, 2.6, 0.5, '#26303a');
    d.light(x - 1.76, 2.6, z, 0.06, 1.6, 0.3, '#8fd0c4');
    d.stop(x - 1.6, z - 1.6, x + 1.5, z + 1.6, 6);
  }
  [[W + 3.4, 34.4, 0], [W + 4.9, 34.1, 0], [W + 4, 34.3, 1], [W + 3.6, 62.8, 0], [W + 5.1, 63.2, 0], [W + 4.4, 62.9, 1], [W + 4.2, 61.4, 0]].forEach(([x, z, h], i) => {
    d.box(x!, 0.62 + h! * 1.22, z!, 1.3, 1.2, 1.3, WOOD[i % 3]!, [0, (i % 5) * 0.09 - 0.18, 0]);
    d.box(x!, 0.62 + h! * 1.22, z!, 1.34, 0.16, 1.34, '#8a6236', [0, (i % 5) * 0.09 - 0.18, 0]);
  });
  d.stop(W + 3, 33.6, W + 5.4, 34.9, 4);
  d.stop(W + 3, 60.9, W + 5.6, 63.7, 4);

  return d.finish([
    { color: '#edc35a', speed: 0.9, way: [{ x: W + 8, z: 35.6, wait: 3, face: [W + 8, 30], load: 'crates' }, { x: W + 15.5, z: 35.6, wait: 4, face: [W + 15.5, 30] }] },
    { color: '#4a9c95', way: [{ x: W + 20.5, z: 32, wait: 3, face: [W + 20.5, 29], load: 'crate' }, { x: W + 28, z: 32.4, wait: 2, face: [W + 28, 29], load: null, doing: 'sort' }] },
    { color: '#6c86b8', way: [{ x: W + 9, z: 65, face: [W + 9, 68], wait: Infinity, doing: 'sort' }] },
    { color: '#8aa95c', speed: 0.8, way: [{ x: W + 12, z: 64.4, wait: 1, load: 'broom' }, { x: W + 19, z: 64.8 }, { x: W + 17, z: 63.4, wait: 1 }] },
    { color: '#d0714f', way: [{ x: W + 31, z: 58, wait: 2, face: [W + 33, 62], load: 'crate' }, { x: W + 30.5, z: 41, wait: 2, face: [W + 33, 36], load: null }] },
  ]);
}
