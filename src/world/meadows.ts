/**
 * The open land of chapter 6: meadows full of flowers up to the hills, a lake, sheep, wind wheels and
 * balloons. The railway ends here. Nothing of it can be touched.
 */
import { ConeGeometry, CylinderGeometry, MeshLambertMaterial, type Object3D, SphereGeometry } from 'three';
import { makeRng } from '../ai/rng.ts';
import { Boxes, Swarm } from './boxes.ts';
import { TRACK } from './countryside.ts';
import { LOW } from './land.ts';
import { Outdoors } from './outdoors.ts';

/** Height of the meadow: a little below the blocks, so that they never flicker. */
const MEADOW = LOW - 0.06;
/** The part in the middle, where everybody can walk. */
export const LAND: Readonly<Record<'x0' | 'x1' | 'z0' | 'z1', number>> = { x0: 9, x1: 158, z0: 14, z1: 83 };
/** Behind the platform, the rails end. */
export const RAILS_END = 66;
const LAKE = { x: 196, z: -44, rx: 62, rz: 34 } as const;
export const PETALS = ['#f2c84b', '#fbf4e6', '#e58fa6', '#8f9fe0', '#e8743b'] as const;
const WOOL = '#fbf7ee';

const outside = (x: number, z: number, room = 0) => x < LAND.x0 - room || x > LAND.x1 + room || z < LAND.z0 - room || z > LAND.z1 + room;
const inLake = (x: number, z: number, room = 0) => ((x - LAKE.x) / (LAKE.rx + room)) ** 2 + ((z - LAKE.z) / (LAKE.rz + room)) ** 2 < 1;

export class Meadows extends Outdoors {
  constructor(scene: Object3D, still: boolean) {
    super(scene, still);
    this.meadow();
    this.lake();
    this.hills();
    this.flowers();
    this.trees();
    this.sheep();
    this.wheels();
    this.balloons();
    this.railway();
  }

  private meadow(): void {
    const b = new Boxes();
    const { x0, x1, z0, z1 } = LAND;
    const field = (ax: number, bx: number, az: number, bz: number) => b.add((ax + bx) / 2, MEADOW - 1, (az + bz) / 2, bx - ax, 2, bz - az, '#a6c97c');
    field(-420, x0 + 1, -420, 520);
    field(x1, 560, -420, 520);
    field(x0 + 1, x1, -420, z0 + 1);
    field(x0 + 1, x1, z1, 520);
    // Lighter and darker patches, as after rain.
    const rng = makeRng(41);
    for (let i = 0; i < 90; i++) {
      const [x, z] = [rng() * 420 - 130, rng() * 380 - 140];
      const [w, d] = [12 + rng() * 30, 10 + rng() * 24];
      if (!outside(x, z, Math.max(w, d) / 2 + 2) || Math.abs(x - TRACK) < w / 2 + 5) continue;
      b.add(x, MEADOW + 0.03 + (i % 9) * 0.006, z, w, 0.06, d, ['#b3d285', '#9cc173', '#aecd72', '#bcd790'][i % 4]!);
    }
    this.scene.add(b.build());
  }

  private lake(): void {
    const b = new Boxes();
    // A round shore made of strips.
    for (const [grow, up, color] of [[3, 0.09, '#dcc98f'], [0, 0.13, '#63b3cd']] as const) for (let i = -12; i <= 12; i++) {
      const k = i / 12.5;
      const long = Math.sqrt(1 - k * k) * (LAKE.rx + grow);
      b.add(LAKE.x, MEADOW + up, LAKE.z + k * (LAKE.rz + grow), long * 2, 0.06, (LAKE.rz + grow) / 12.4, color);
    }
    this.scene.add(b.build());
    const glints = new Swarm(Array.from({ length: 40 }, (_, i) => (i % 3 ? '#b6e4ee' : '#ffffff')), new MeshLambertMaterial({ emissive: '#a9dcea', emissiveIntensity: 0.35 }));
    this.scene.add(glints.mesh);
    this.moving.push((t) => {
      for (let i = 0; i < 40; i++) {
        const a = i * 2.4;
        const r = Math.sqrt((i + 0.5) / 40) * 0.86;
        glints.put(i, LAKE.x + Math.cos(a) * r * LAKE.rx + Math.sin(t * 0.3 + i) * 2, MEADOW + 0.18, LAKE.z + Math.sin(a) * r * LAKE.rz, 3 + Math.sin(t * 0.8 + i * 2) * 1.6, 0.04, 0.4);
      }
    });
  }

  /** Wide and gentle, in many steps. */
  private hills(): void {
    const rng = makeRng(12);
    const b = new Boxes();
    const colors = ['#b4d394', '#a8cb8b', '#bfdaa0', '#a0c68a', '#c6dca6'];
    for (let i = 0; i < 30; i++) {
      const a = (i / 30) * Math.PI * 2 + rng() * 0.15;
      const far = 200 + rng() * 80;
      const [x, z] = [84 + Math.cos(a) * far * 1.12, 48 + Math.sin(a) * far];
      if (inLake(x, z, 50)) continue;
      const wide = 80 + rng() * 60;
      const steps = 3 + Math.floor(rng() * 5);
      for (let s = 0; s < steps; s++) {
        const k = 1 - (s / (steps + 0.8)) ** 1.3;
        b.add(x + rng() * 5, MEADOW + 1.6 + s * 3.4, z + rng() * 5, wide * k, 3.5, wide * k * 0.7, colors[(i + s) % colors.length]!);
      }
    }
    this.scene.add(b.build());
  }

  /** Small heads in patches of one colour. Close to the player there are more of them. */
  private flowers(): void {
    const rng = makeRng(53);
    const heads = new Boxes();
    const grass = new Boxes();
    for (let i = 0; i < 150; i++) {
      const close = i < 90;
      const [cx, cz] = close ? [rng() * 190 - 12, rng() < 0.5 ? LAND.z0 - 3 - rng() * 22 : LAND.z1 + 3 + rng() * 22] : [rng() * 330 - 90, rng() * 260 - 80];
      const color = PETALS[i % PETALS.length]!;
      const wide = 2 + rng() * 4;
      for (let k = 0; k < (close ? 13 : 7); k++) {
        const [x, z] = [cx + (rng() - 0.5) * wide * 2, cz + (rng() - 0.5) * wide * 2];
        if (!outside(x, z, 0.6) || Math.abs(x - TRACK) < 3.4 || inLake(x, z, 4)) continue;
        const [size, up] = [(close ? 0.26 : 0.5) + rng() * 0.16, 0.3 + rng() * 0.35];
        heads.add(x, MEADOW + up, z, size, size * 0.7, size, color, [0, rng() * 3, 0]);
        if (close && k % 2) grass.add(x + 0.3, MEADOW + 0.2, z + 0.2, 0.1, 0.4, 0.1, '#7ba95c', [rng() * 0.3, 0, rng() * 0.3]);
      }
    }
    this.scene.add(heads.build(), grass.build());
  }

  /** A few old trees stand alone, and some small woods far away. */
  private trees(): void {
    const rng = makeRng(77);
    const trunks = new Boxes();
    const crowns = new Boxes();
    const firs = new Boxes();
    const tree = (x: number, z: number, tall: number, color: string) => {
      const wide = tall * 0.62;
      trunks.add(x, MEADOW + tall * 0.3, z, tall * 0.1, tall * 0.6, tall * 0.1, '#8d6247');
      crowns.add(x, MEADOW + tall * 0.8, z, wide * 1.2, wide * 0.8, wide * 1.2, color);
      for (const [dx, dz] of [[0.55, 0.1], [-0.5, 0.2], [0.1, -0.55], [0, 0.5]] as const) crowns.add(x + dx * wide, MEADOW + tall * (0.7 + rng() * 0.14), z + dz * wide, wide * 0.7, wide * 0.6, wide * 0.7, color, [0, rng(), 0]);
      crowns.add(x, MEADOW + tall * 1.06, z, wide * 0.7, wide * 0.4, wide * 0.7, color);
    };
    for (const [x, z, tall, bloom] of [[44, 4, 9, 0], [72, 93, 10, 1], [101, 5, 8, 1], [128, 94, 11, 0], [169, 30, 9, 1], [171, 66, 12, 0], [-9, 20, 9, 1], [-14, 74, 11, 0], [20, 96, 8, 1]] as const) tree(x, z, tall, bloom ? '#f3b9cb' : '#84b865');
    for (let i = 0; i < 26; i++) {
      const a = rng() * Math.PI * 2;
      const far = 105 + rng() * 80;
      const [cx, cz] = [84 + Math.cos(a) * far * 1.15, 48 + Math.sin(a) * far];
      if (inLake(cx, cz, 16) || Math.abs(cx - TRACK) < 14) continue;
      for (let k = 0; k < 7; k++) {
        const [x, z] = [cx + (rng() - 0.5) * 18, cz + (rng() - 0.5) * 14];
        if (!outside(x, z, 14)) continue;
        if (i % 3) tree(x, z, 6 + rng() * 4, ['#7fb060', '#8fbd6c', '#6fa25d'][k % 3]!);
        else {
          const tall = 6 + rng() * 5;
          firs.add(x, MEADOW + tall * 0.6, z, tall * 0.3, tall * 1.2, tall * 0.3, k % 2 ? '#5f9a6c' : '#6ba577');
        }
      }
    }
    this.scene.add(trunks.build(), crowns.build(), firs.build(undefined, new ConeGeometry(1, 1, 7)));
  }

  /** They eat, and now and then they take a step. */
  private sheep(): void {
    const rng = makeRng(15);
    const herd = Array.from({ length: 22 }, (_, i) => {
      const [cx, cz] = [[36, 2], [86, 97], [134, 2], [176, 50]][i % 4]! as [number, number];
      return { x: cx + (rng() - 0.5) * 16, z: cz + (rng() - 0.5) * 9, yaw: rng() * 6.28, own: rng() * 20, dark: i % 7 === 3 };
    });
    const bodies = new Swarm(herd.map((s) => (s.dark ? '#5b5048' : WOOL)));
    const heads = new Swarm(herd.map((s) => (s.dark ? '#3a332e' : '#4b443f')));
    const legs = new Swarm(herd.flatMap(() => ['#4b443f', '#4b443f']));
    this.scene.add(bodies.mesh, heads.mesh, legs.mesh);
    this.moving.push((t) => herd.forEach((s, i) => {
      const walk = Math.max(0, Math.sin(t * 0.13 + s.own)) ** 6;
      const yaw = s.yaw + Math.sin(t * 0.05 + s.own) * 1.2;
      const [dx, dz] = [Math.sin(yaw), Math.cos(yaw)];
      const go = Math.sin(t * 0.065 + s.own / 2) * 1.6;
      const [x, z] = [s.x + dx * go, s.z + dz * go];
      const y = MEADOW + 0.82 + walk * Math.abs(Math.sin(t * 7 + s.own)) * 0.06;
      bodies.put(i, x, y, z, 0.95, 0.8, 1.4, 0, yaw);
      const low = 0.5 + Math.sin(t * 0.3 + s.own) * 0.5;
      heads.put(i, x + dx * 0.92, y + 0.18 - low * 0.5, z + dz * 0.92, 0.42, 0.42, 0.55, low * 0.5, yaw);
      for (const [k, side] of [-1, 1].entries()) legs.put(i * 2 + k, x + dx * side * 0.45, MEADOW + 0.24, z + dz * side * 0.45, 0.62, 0.48, 0.16, 0, yaw);
    }));
  }

  /** Three white wind wheels on the hills. */
  private wheels(): void {
    const b = new Boxes();
    const spots = [[-34, -96, 30], [-6, -118, 34], [30, -104, 28]] as const;
    for (const [x, z, h] of spots) {
      b.add(x, MEADOW + h / 2, z, 1, h, 1, '#fbfbf8');
      b.add(x, MEADOW + h + 0.3, z, 1.4, 1.4, 3, '#eef0ee');
    }
    const wings = new Swarm(spots.flatMap(() => ['#ffffff', '#ffffff', '#f6f6f2']));
    this.scene.add(b.build(), wings.mesh);
    this.moving.push((t) => spots.forEach(([x, z, h], i) => {
      for (let k = 0; k < 3; k++) {
        const a = t * (0.5 + i * 0.07) + i + (k * Math.PI * 2) / 3;
        wings.put(i * 3 + k, x + Math.sin(a) * 6.5, MEADOW + h + 0.3 + Math.cos(a) * 6.5, z + 1.9, 0.9, 13, 0.24, 0, 0, -a);
      }
    }));
  }

  private balloons(): void {
    const all = [[30, 46, -58, '#e8743b', '#fbf4e6'], [92, 62, -92, '#4a9c95', '#edc35a'], [150, 40, 128, '#d9566b', '#fbf4e6'], [-30, 54, 110, '#6c86b8', '#edc35a'], [204, 70, 40, '#a583b5', '#fbf4e6']] as const;
    const round = new Swarm(all.flatMap(([, , , a, b]) => [a, b, a]), new MeshLambertMaterial(), new SphereGeometry(0.5, 12, 9));
    const baskets = new Swarm(all.flatMap(() => ['#a8743f', '#6b5138', '#6b5138']));
    this.scene.add(round.mesh, baskets.mesh);
    this.moving.push((t) => all.forEach(([x0, up, z0], i) => {
      const x = x0 + Math.sin(t * 0.021 + i * 2) * 26;
      const z = z0 + Math.cos(t * 0.017 + i) * 12;
      const y = LOW + up + Math.sin(t * 0.11 + i * 1.7) * 3;
      round.put(i * 3, x, y, z, 13, 14, 13);
      round.put(i * 3 + 1, x, y, z, 13.3, 5, 13.3);
      round.put(i * 3 + 2, x, y - 5.6, z, 5.4, 6, 5.4);
      baskets.put(i * 3, x, y - 11.4, z, 2.4, 1.8, 2.4);
      for (const s of [-1, 1]) baskets.put(i * 3 + (s < 0 ? 1 : 2), x + s * 1.3, y - 9.2, z, 0.12, 3.4, 0.12, 0, 0, s * -0.22);
    }));
  }

  private railway(): void {
    const b = new Boxes();
    const [from, to] = [-240, RAILS_END];
    const [middle, long] = [(from + to) / 2, to - from];
    b.add(TRACK, MEADOW + 0.03, middle, 4, 0.14, long, '#cbb48d');
    for (const dx of [-0.8, 0.8]) b.add(TRACK + dx, MEADOW + 0.24, middle, 0.16, 0.16, long, '#55616f');
    for (let z = from; z < to; z += 1.5) b.add(TRACK, MEADOW + 0.12, z, 2.8, 0.1, 0.5, '#8d6247');
    // The buffer stop at the end of the line.
    b.add(TRACK, MEADOW + 1.3, to + 0.2, 3, 0.7, 0.4, '#d0453a');
    for (const dx of [-0.9, 0, 0.9]) b.add(TRACK + dx, MEADOW + 1.3, to - 0.02, 0.5, 0.7, 0.05, '#fbf4e6');
    for (const dx of [-1.1, 1.1]) {
      b.add(TRACK + dx, MEADOW + 0.75, to + 0.3, 0.3, 1.5, 0.4, '#47525f');
      b.add(TRACK + dx, MEADOW + 0.6, to + 1.3, 0.3, 0.3, 2.2, '#47525f', [-0.5, 0, 0]);
    }
    const round = new Boxes();
    for (const dx of [-0.9, 0.9]) round.add(TRACK + dx, MEADOW + 0.95, to - 0.2, 0.5, 0.4, 0.5, '#26303a', [Math.PI / 2, 0, 0]);
    this.scene.add(b.build(), round.build(undefined, new CylinderGeometry(0.5, 0.5, 1, 12)));
  }
}
