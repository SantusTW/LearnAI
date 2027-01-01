/** "Trust or check?" is about testing, so it is a laboratory. */
import { BoxGeometry, CylinderGeometry, Group, Mesh, MeshLambertMaterial, TorusGeometry } from 'three';
import { Swarm } from '../world/boxes.ts';
import type { Decor } from '../world/decor.ts';
import type { Crew } from '../world/workers.ts';

const W = 401;
const WHITE = '#f4f1e8';
const GLASS = '#dff1ee';
const STEEL = '#55616f';

function flask(d: Decor, x: number, up: number, z: number, size: number, color: string): void {
  d.round(x, up + size * 0.22, z, size, size * 0.44, color);
  d.round(x, up + size * 0.55, z, size * 0.66, size * 0.24, color);
  d.round(x, up + size * 0.9, z, size * 0.3, size * 0.5, GLASS);
  d.round(x, up + size * 1.17, z, size * 0.42, size * 0.07, GLASS);
}

export function laboratory(d: Decor): Crew {
  const { floor } = d;
  d.checker(W, 24, W + 39, 73, 'mint', 'cream', 2);

  // Long white tables with glasses on both sides.
  const COLORS = ['#57b7a8', '#e4805a', '#edc35a', '#a583b5', '#6c9bc9'];
  for (const [z, x0, x1] of [[27, W + 5, W + 15], [70.5, W + 5, W + 13]] as const) {
    d.box((x0 + x1) / 2, 1, z, x1 - x0, 0.16, 1.8, WHITE);
    for (let x = x0 + 1; x < x1; x += 2.6) d.box(x, 0.5, z, 1.7, 0.9, 1.5, '#a9c8bd');
    for (let i = 0; i < 7; i++) {
      const x = x0 + 0.8 + (i * (x1 - x0 - 1.6)) / 6;
      if (i % 3 === 1) {
        d.box(x, 1.5, z, 1, 0.1, 0.5, '#b48450');
        for (const k of [-0.32, 0, 0.32]) {
          d.round(x + k, 1.42, z, 0.17, 0.66, GLASS);
          d.round(x + k, 1.28, z, 0.18, 0.36, COLORS[(i + Math.round(k * 3) + 5) % 5]!);
        }
      } else flask(d, x, 1.08, z + (i % 2 ? 0.3 : -0.3), 0.62 + (i % 3) * 0.16, COLORS[i % 5]!);
    }
    d.stop(x0, z - 0.8, x1 - 0.1, z + 0.8, 4);
  }

  // Three tall glass tubes in which bubbles rise.
  const tubes = [[W + 19, 26.6, '#57b7a8'], [W + 22.4, 26.6, '#e4805a'], [W + 25.8, 26.6, '#edc35a']] as const;
  const glass = new MeshLambertMaterial({ color: '#e8f7f4', transparent: true, opacity: 0.24, depthWrite: false });
  for (const [x, z, color] of tubes) {
    const liquid = new Mesh(new CylinderGeometry(1.05, 1.05, 4.6, 18), new MeshLambertMaterial({ color, transparent: true, opacity: 0.72, emissive: color, emissiveIntensity: 0.16 }));
    liquid.position.set(x, floor + 3.1, z);
    const tube = new Mesh(new CylinderGeometry(1.25, 1.25, 6, 18), glass);
    tube.position.set(x, floor + 3.6, z);
    tube.renderOrder = 2;
    d.add(liquid, tube);
    d.round(x, 0.4, z, 3, 0.8, STEEL);
    d.round(x, 6.8, z, 2.8, 0.5, STEEL);
    d.round(x, 7.3, z, 0.5, 0.7, '#edc35a');
    d.stop(x - 1.2, z - 1.2, x + 1.2, z + 1.2, 7);
  }
  const bubbles = new Swarm(Array.from({ length: 30 }, () => '#ffffff'), d.game.scenery.glowing('#ffffff'));
  d.add(bubbles.mesh);
  d.moves((_, time) => {
    for (let i = 0; i < 30; i++) {
      const [x, z] = tubes[i % 3]!;
      const k = (time * (0.16 + (i % 7) * 0.02) + i * 0.137) % 1;
      const s = 0.12 + (i % 4) * 0.05;
      bubbles.put(i, x + Math.sin(i * 2.4 + time) * 0.45, floor + 1 + k * 4.3, z + 0.75 + Math.cos(i * 1.7) * 0.25, s, s, s);
    }
  });

  // Big scales that go up and down, and a magnifying glass as tall as a house.
  const scales = new Group();
  const lambert = (color: string) => new MeshLambertMaterial({ color });
  const arm = new Mesh(new BoxGeometry(7, 0.28, 0.4), lambert('#edc35a'));
  scales.add(arm);
  scales.position.set(W + 31.5, floor + 5.6, 69);
  const pans = [-3.2, 3.2].map((x, i) => {
    const pan = new Group();
    for (const s of [-0.9, 0.9]) {
      const rope = new Mesh(new BoxGeometry(0.06, 2.5, 0.06), lambert(STEEL));
      rope.position.set(s * 0.5, -1.25, 0);
      rope.rotation.z = s * 0.36;
      pan.add(rope);
    }
    const dish = new Mesh(new CylinderGeometry(1.15, 0.8, 0.3, 16), lambert('#cf9455'));
    dish.position.y = -2.6;
    const load = new Mesh(i ? new BoxGeometry(0.9, 0.9, 0.9) : new BoxGeometry(1.1, 0.5, 0.8), lambert(i ? '#4a9c95' : '#a94d3c'));
    load.position.y = i ? -2 : -2.2;
    pan.add(dish, load);
    pan.userData.x = x;
    d.add(pan);
    return pan;
  });
  d.add(scales);
  d.round(W + 31.5, 2.8, 69, 0.5, 5.6, STEEL);
  d.round(W + 31.5, 0.25, 69, 2.6, 0.5, STEEL);
  d.round(W + 31.5, 5.9, 69, 0.7, 0.7, '#edc35a');
  d.stop(W + 27, 68, W + 35.9, 70, 7);
  d.moves((_, time) => {
    const tilt = Math.sin(time * 0.5) * 0.16;
    scales.rotation.z = tilt;
    for (const pan of pans) pan.position.set(W + 31.5 + Math.cos(tilt) * pan.userData.x, floor + 5.6 + Math.sin(tilt) * pan.userData.x, 69);
  });
  const lens = new Group();
  const rim = new Mesh(new TorusGeometry(2, 0.24, 8, 28), lambert('#cf9455'));
  const pane = new Mesh(new CylinderGeometry(1.95, 1.95, 0.08, 28).rotateX(Math.PI / 2), new MeshLambertMaterial({ color: '#bfe6ea', transparent: true, opacity: 0.35, depthWrite: false }));
  const grip = new Mesh(new CylinderGeometry(0.24, 0.3, 3.4, 10), lambert('#7c543b'));
  grip.position.y = -3.8;
  lens.add(rim, pane, grip);
  lens.position.set(W + 18.5, floor + 5.4, 70.4);
  lens.rotation.set(-0.08, Math.PI, 0.16);
  d.add(lens);
  d.round(W + 18.5, 0.3, 70.4, 2, 0.6, STEEL);
  d.stop(W + 17.5, 69.4, W + 19.5, 71, 6);

  // A cupboard with samples next to the way out.
  d.box(W + 32, 2, 26.4, 7, 4, 0.3, '#a9c8bd');
  for (let r = 0; r < 4; r++) {
    d.box(W + 32, 0.12 + r * 1.2, 27, 7, 0.12, 1.2, WHITE);
    if (r < 3) for (let i = 0; i < 7; i++) flask(d, W + 29.2 + i * 0.94, 0.18 + r * 1.2, 27.1, 0.56, COLORS[(i * 2 + r) % 5]!);
  }
  for (const x of [W + 28.5, W + 35.5]) d.box(x, 1.95, 26.9, 0.14, 3.9, 1.4, WHITE);
  d.stop(W + 28.5, 26, W + 35.4, 27.5, 6);

  return d.finish([
    { color: '#f4f1e8', way: [{ x: W + 7.5, z: 28.7, wait: 4, face: [W + 7.5, 26], doing: 'stamp' }, { x: W + 12, z: 28.7, wait: 4, face: [W + 12, 26], doing: 'sort' }] },
    { color: '#f4f1e8', way: [{ x: W + 27, z: 29.6, wait: 2, face: [W + 31, 27], load: 'flask' }, { x: W + 16.8, z: 29.8, wait: 3, face: [W + 15, 27], load: null }] },
    // Looks through the glass.
    { color: '#4a9c95', way: [{ x: W + 18.5, z: 67.4, face: [W + 18.5, 71], wait: Infinity, doing: 'sort' }] },
    { color: '#f4f1e8', way: [{ x: W + 25.4, z: 67, wait: 7, face: [W + 31, 69], doing: 'read' }, { x: W + 23.6, z: 68.6, wait: 3, face: [W + 19, 70] }] },
  ]);
}
