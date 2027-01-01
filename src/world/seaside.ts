/** The sea and the coast around the harbour of chapter 3: waves, ships, islands, gulls and a town on the hills. Nothing here can be touched. */
import { BoxGeometry, BufferAttribute, BufferGeometry, Color, ConeGeometry, Mesh, MeshLambertMaterial, type Object3D } from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { makeRng } from '../ai/rng.ts';
import { Boxes, Swarm } from './boxes.ts';
import { TRACK } from './countryside.ts';
import { painted } from './hall.ts';
import { LOW } from './land.ts';
import { Outdoors } from './outdoors.ts';

/** Height of the water. */
export const SEA = LOW - 1.75;
/** Where the land begins behind the harbour, and how high it is there. */
const COAST_Z = 85;
const MEADOW = LOW - 0.06;

/** Finer near the harbour, where the waves can be seen. */
function lines(from: number, to: number, near: readonly [number, number], fine: number, coarse: number): number[] {
  const out: number[] = [];
  for (let v = from; v < near[0]; v += coarse) out.push(v);
  for (let v = near[0]; v < near[1]; v += fine) out.push(v);
  for (let v = near[1]; v <= to; v += coarse) out.push(v);
  return out;
}

export class Seaside extends Outdoors {
  constructor(scene: Object3D, still: boolean) {
    super(scene, still);
    this.sea();
    this.land();
    this.islands();
    this.ships();
    this.gulls();
    this.railway();
  }

  private sea(): void {
    const [xs, zs] = [lines(-380, 560, [-60, 232], 4, 40), lines(-420, 128, [-92, 92], 4, 36)];
    const points: number[] = [];
    const colors: number[] = [];
    const [near, far] = [new Color('#7fc9c4'), new Color('#4793b5')];
    const c = new Color();
    for (const z of zs) for (const x of xs) {
      points.push(x, 0, z);
      // Shallow and green at the quay, deep and blue outside.
      const out = Math.max(0, 28 - z, x < 9 ? (9 - x) * 0.5 : 0, x > 154 ? (x - 154) * 0.5 : 0);
      c.copy(near).lerp(far, Math.min(1, out / 70) ** 0.7);
      colors.push(c.r, c.g, c.b);
    }
    const index: number[] = [];
    for (let j = 0; j + 1 < zs.length; j++) for (let i = 0; i + 1 < xs.length; i++) {
      const a = j * xs.length + i;
      const b = a + xs.length;
      index.push(a, b, a + 1, b, b + 1, a + 1);
    }
    const g = new BufferGeometry();
    g.setAttribute('position', new BufferAttribute(new Float32Array(points), 3));
    g.setAttribute('color', new BufferAttribute(new Float32Array(colors), 3));
    g.setIndex(index);
    g.computeVertexNormals();
    // Every wave has flat sides, like everything else here.
    const material = new MeshLambertMaterial({ vertexColors: true, flatShading: true });
    const time = { value: 0 };
    material.onBeforeCompile = (s) => {
      s.uniforms['time'] = time;
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float time;')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed.y += 0.13 * sin(position.x * 0.31 + time * 0.9) + 0.12 * sin(position.z * 0.37 - time * 0.7) + 0.09 * sin((position.x + position.z) * 0.53 + time * 1.3);');
    };
    const sea = new Mesh(g, material);
    sea.position.y = SEA;
    sea.frustumCulled = false;
    this.scene.add(sea);
    this.moving.push((t) => (time.value = t));

    // White lines that come and go.
    const rng = makeRng(61);
    const foam = Array.from({ length: 70 }, () => ({ x: rng() * 300 - 70, z: 20 - rng() ** 1.6 * 130, long: 2 + rng() * 5, at: rng() * 9 }));
    const white = new Swarm(foam.map(() => '#f4fbf8'), new MeshLambertMaterial({ emissive: '#8fb9bb', emissiveIntensity: 0.4 }));
    this.moving.push((t) => foam.forEach((f, i) => {
      const k = Math.sin(((t * 0.13 + f.at) % 1) * Math.PI);
      const x = f.x + ((t * 0.13 + f.at) % 1) * 3;
      // None below the quay.
      const wet = f.z < 15 || x < 5 || x > 158;
      white.put(i, x, SEA + 0.24, f.z, f.long * k * (wet ? 1 : 0), 0.05, 0.16);
    }));
    this.scene.add(white.mesh);
  }

  /** Meadows, hills and the houses of the town, behind the harbour. */
  private land(): void {
    const b = new Boxes();
    b.add(80, MEADOW - 4, COAST_Z + 200, 940, 8, 400, '#a9c187');
    b.add(80, SEA - 0.4, COAST_Z - 2, 940, 1.6, 5, '#e3d0ab');
    b.add(80, SEA + 0.1, COAST_Z - 0.6, 940, 2, 2, '#d6bf96');
    // The land goes round in the west, so that the train has somewhere to come from.
    b.add(TRACK - 1, SEA, 40, 9, 2.6, 92, '#b3a898');
    const rng = makeRng(23);
    const greens = ['#a9c68f', '#9dbd8c', '#b6cd98', '#94b68c'];
    for (let i = 0; i < 20; i++) {
      const [x, z] = [-160 + i * 25 + rng() * 14, 190 + rng() * 60];
      const wide = 52 + rng() * 44;
      const steps = 3 + Math.floor(rng() * 4);
      for (let s = 0; s < steps; s++) b.add(x + rng() * 4, MEADOW + 3 + s * 6, z + rng() * 4, wide * (1 - s / (steps + 0.6)), 6.2, wide * 0.8 * (1 - s / (steps + 0.6)), greens[(i + s) % 4]!);
    }
    // The town climbs up the hill.
    const walls = ['#f6efe0', '#f3d9b8', '#e9c9bb', '#cfe2d8', '#f1e4a9', '#dfe6ea'];
    for (let i = 0; i < 84; i++) {
      const row = Math.floor(i / 21);
      const x = -6 + (i % 21) * 8.2 + (row % 2) * 4 + rng() * 2;
      const [w, h, up] = [4.6 + rng() * 2, 4 + rng() * 3.4, row * 4.2];
      const z = 97 + row * 11 + rng() * 2;
      b.add(x, MEADOW + up / 2, z + 1, 9, up + 0.2, 12, greens[(i + row) % 4]!);
      b.add(x, MEADOW + up + h / 2, z, w, h, 5, walls[i % walls.length]!);
      b.add(x, MEADOW + up + h + 0.5, z, w + 0.7, 1, 5.7, i % 3 ? '#c9684a' : '#55616f');
      b.add(x, MEADOW + up + h + 1.35, z, w - 1, 0.9, 3.4, i % 3 ? '#c9684a' : '#55616f');
      for (const s of [-1, 1]) b.add(x + s * w * 0.24, MEADOW + up + h * 0.62, z - 2.53, 0.9, 1.1, 0.1, '#6f8fa1');
    }
    this.scene.add(b.build());
    const firs = new Boxes();
    for (let i = 0; i < 90; i++) {
      const tall = 5 + rng() * 5;
      firs.add(-90 + rng() * 340, MEADOW + 12 + tall / 2, 142 + rng() * 26, tall * 0.34, tall, tall * 0.34, ['#5f8a68', '#6d9159', '#7ba067'][i % 3]!);
    }
    this.scene.add(firs.build(undefined, new ConeGeometry(1, 1, 7)));
    const ridge = new Boxes();
    ridge.add(80, MEADOW + 6, 156, 420, 12, 32, '#9dbd8c');
    this.scene.add(ridge.build());
  }

  private islands(): void {
    const b = new Boxes();
    const rng = makeRng(5);
    const island = (x: number, z: number, wide: number, steps: number, colors: readonly string[]) => {
      for (let s = 0; s < steps; s++) b.add(x + rng() * 3, SEA + 1 + s * 5, z + rng() * 3, wide * (1 - s / (steps + 0.4)), 5.4, wide * 0.6 * (1 - s / (steps + 0.4)), colors[s % colors.length]!);
    };
    const green = ['#d6c6a2', '#a9c68f', '#94b68c'];
    island(-96, -128, 64, 4, green);
    island(246, -152, 78, 5, green);
    island(312, -20, 54, 3, green);
    island(-150, 6, 60, 4, green);
    // The Seal Rocks, on the way out.
    for (const [x, z, h] of [[150, -74, 9], [157, -79, 13], [165, -73, 7], [159, -68, 5]] as const) b.add(x, SEA + h / 2 - 1, z, 6 + h * 0.3, h, 6, '#8d8f92', [0, h, 0.05]);
    for (const [x, z] of [[152, -66], [163, -65], [167, -68]] as const) b.add(x, SEA + 0.7, z, 2.4, 0.8, 0.9, '#5d5a5e', [0, x, 0]);
    this.scene.add(b.build());
  }

  private ships(): void {
    const part = (w: number, h: number, d: number, x: number, y: number, z: number, c: string) => painted(new BoxGeometry(w, h, d).translate(x, y, z), c);
    const sail = (w: number, h: number, x: number, c: string) => painted(new ConeGeometry(w, h, 3).rotateY(Math.PI / 2).scale(1, 1, 0.12).translate(x, 2 + h / 2, 0), c);
    const boat = mergeGeometries([part(6, 1.2, 2, 0, 0.5, 0, '#b9532f'), part(6.4, 0.3, 2.2, 0, 1.2, 0, '#fbf4e6'), part(0.2, 8, 0.2, 0, 5, 0, '#7c543b'), sail(2.4, 6.6, -0.2, '#fffaf0')].map((g) => g.toNonIndexed()));
    const freighter = mergeGeometries([part(26, 3.4, 6, 0, 1.2, 0, '#3d6f86'), part(26.4, 0.5, 6.3, 0, 3, 0, '#fbf4e6'), part(5, 5, 5, -9, 5.6, 0, '#fbf4e6'), part(1.6, 3, 1.6, -9, 9.4, 0, '#d0714f'),
      ...[0, 1, 2, 3].flatMap((i) => [part(3.6, 2.2, 4.8, -3.6 + i * 4, 4.3, 0, ['#d0714f', '#edc35a', '#4a9c95', '#a583b5'][i]!), ...(i % 2 ? [part(3.6, 2.2, 4.8, -3.6 + i * 4, 6.6, 0, ['#6c86b8', '#e09aa0'][i >> 1]!)] : [])])].map((g) => g.toNonIndexed()));
    const material = new MeshLambertMaterial({ vertexColors: true });
    const routes = [
      { shape: boat, z: -46, speed: 1.9, from: 20, size: 1 }, { shape: boat, z: -70, speed: -1.5, from: 130, size: 1.1 }, { shape: boat, z: -104, speed: 1.2, from: 90, size: 1.3 },
      { shape: freighter, z: -132, speed: 2.4, from: 60, size: 1.2 }, { shape: freighter, z: -176, speed: -2, from: 200, size: 1.2 },
    ];
    for (const r of routes) {
      const m = new Mesh(r.shape, material);
      m.scale.setScalar(r.size);
      m.rotation.y = r.speed > 0 ? 0 : Math.PI;
      this.scene.add(m);
      this.moving.push((t) => {
        const x = ((((r.from + t * r.speed + 120) % 420) + 420) % 420) - 120;
        m.position.set(x, SEA - 0.1 + Math.sin(t * 0.8 + r.from) * 0.16, r.z);
        m.rotation.x = Math.sin(t * 0.7 + r.from) * 0.03;
      });
    }
  }

  private gulls(): void {
    const count = 9;
    const body = new Swarm(Array.from({ length: count }, () => '#fffaf0'), new MeshLambertMaterial({ emissive: '#8f9aa0', emissiveIntensity: 0.35 }));
    const wings = new Swarm(Array.from({ length: count * 2 }, (_, i) => (i % 4 < 2 ? '#dfe6ea' : '#eef2f3')), new MeshLambertMaterial({ emissive: '#8f9aa0', emissiveIntensity: 0.35 }));
    this.moving.push((t) => {
      for (let i = 0; i < count; i++) {
        const a = t * (0.16 + (i % 3) * 0.05) * (i % 2 ? 1 : -1) + i * 2.3;
        const far = 12 + (i % 4) * 6;
        const x = 30 + (i % 5) * 26 + Math.cos(a) * far;
        const z = 14 + (i % 3) * 8 + Math.sin(a) * far * 0.8;
        const y = LOW + 13 + (i % 4) * 3 + Math.sin(t * 0.5 + i) * 1.6;
        const yaw = -a + (i % 2 ? Math.PI : 0);
        body.put(i, x, y, z, 0.26, 0.24, 0.9, 0, yaw, 0);
        // They glide most of the time.
        const beat = Math.sin(t * 0.4 + i) > 0.1 ? 0.14 : Math.sin(t * 9 + i) * 0.55;
        for (const s of [0, 1]) {
          const side = s ? 1 : -1;
          const reach = 0.62;
          wings.put(i * 2 + s, x + Math.cos(yaw) * side * reach, y + 0.08 + Math.sin(beat) * reach, z - Math.sin(yaw) * side * reach, 1.15, 0.06, 0.36, 0, yaw, side * beat);
        }
      }
    });
    this.scene.add(body.mesh, wings.mesh);
  }

  /** It comes along the coast, and ends at the platform. */
  private railway(): void {
    const b = new Boxes();
    b.add(TRACK, LOW - 0.1, 148, 4, 0.14, 250, '#cbb48d');
    for (const dx of [-0.8, 0.8]) b.add(TRACK + dx, LOW + 0.1, 148, 0.16, 0.16, 250, '#55616f');
    for (let z = 24; z < 272; z += 1.5) b.add(TRACK, LOW - 0.02, z, 2.8, 0.1, 0.5, '#8d6247');
    b.add(TRACK, LOW + 0.7, 22.6, 3, 0.5, 0.5, '#b9532f');
    for (const dx of [-1.1, 1.1]) b.add(TRACK + dx, LOW + 0.2, 22.4, 0.3, 1.2, 0.5, '#47525f');
    this.scene.add(b.build());
  }
}
