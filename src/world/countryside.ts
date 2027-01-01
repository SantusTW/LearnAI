/** The country around the village of chapter 2: meadows, hills, woods and the railway. Nothing here can be touched. */
import { BoxGeometry, Color, ConeGeometry, CylinderGeometry, Mesh, MeshBasicMaterial, MeshLambertMaterial, type Object3D, Path, Shape, ShapeGeometry, Vector2 } from 'three';
import { makeRng } from '../ai/rng.ts';
import type { Lamp, Scenery } from '../worlds/world.ts';
import { LAND } from '../places/village.ts';
import { Boxes, Swarm } from './boxes.ts';

/** Height of the meadow: a little below the blocks, so that they never flicker. */
const MEADOW = 14.94;
/** The part in the middle belongs to the village. */
const VILLAGE = { x0: 2, x1: 158, z0: 0, z1: 96 };
/** The railway runs along z, past the station. */
export const TRACK = 6.5;

export class Countryside implements Scenery {
  /** Lamps and windows: pale by day, warm in the evening. */
  private readonly lights: Lamp[] = [];
  private readonly moving: ((time: number) => void)[] = [];
  private readonly scene: Object3D;
  private readonly still: boolean;
  private time = 0;

  constructor(scene: Object3D, still: boolean) {
    this.scene = scene;
    this.still = still;
    // Under the village it is missing: where the floor opens, there is water and no lawn.
    const { x0, x1, z0, z1 } = LAND;
    const corners = (a: number, b: number, c: number, d: number): [number, number][] => [[a, -c], [b, -c], [b, -d], [a, -d]];
    const plain = new Shape().setFromPoints(corners(-370, 530, -402, 498).map(([x, y]) => new Vector2(x, y)));
    plain.holes.push(new Path().setFromPoints(corners(x0 + 1, x1 - 1, z0 + 1, z1 - 1).map(([x, y]) => new Vector2(x, y))));
    const ground = new Mesh(new ShapeGeometry(plain).rotateX(-Math.PI / 2), new MeshLambertMaterial({ color: '#9dbb78' }));
    ground.position.y = MEADOW;
    ground.receiveShadow = false;
    scene.add(ground);
    this.fields();
    this.hills();
    this.woods();
    this.railway();
    this.windmill();
  }

  update(dt: number, dusk: number): void {
    const warm = new Color('#ffcf6b');
    for (const { material, day } of this.lights) material.color.copy(day).lerp(warm, Math.min(1, dusk * 2.2)).multiplyScalar(0.94 + dusk * 0.35);
    if (!this.still) this.time += dt;
    for (const m of this.moving) m(this.time);
  }
  glowing(color = '#ffffff'): MeshBasicMaterial {
    const material = new MeshBasicMaterial({ color });
    this.lights.push({ material, day: new Color(color) });
    return material;
  }

  private outside(x: number, z: number, room = 0): boolean {
    return x < VILLAGE.x0 - room || x > VILLAGE.x1 + room || z < VILLAGE.z0 - room || z > VILLAGE.z1 + room;
  }

  /** Strips of corn and cabbage. */
  private fields(): void {
    const b = new Boxes();
    const colors = ['#d9c071', '#b9c873', '#8fb06c', '#e3cf8d', '#a8bd6a'];
    const rng = makeRng(31);
    for (let i = 0; i < 34; i++) {
      const [x, z] = [rng() * 340 - 90, rng() * 320 - 110];
      const [w, d] = [16 + rng() * 22, 12 + rng() * 18];
      if (!this.outside(x, z, Math.max(w, d) / 2 + 4) || Math.abs(x - TRACK) < w / 2 + 6) continue;
      b.add(x, MEADOW + 0.06, z, w, 0.12 + rng() * 0.25, d, colors[i % colors.length]!);
    }
    this.scene.add(b.build());
  }

  private hills(): void {
    const rng = makeRng(8);
    const b = new Boxes();
    const colors = ['#a9c68f', '#9dbd8c', '#b6cd98', '#94b68c'];
    // Every hill is a stack of flat steps, like everything in this world.
    for (let i = 0; i < 26; i++) {
      const a = (i / 26) * Math.PI * 2 + rng() * 0.2;
      const far = 165 + rng() * 60;
      const [x, z] = [80 + Math.cos(a) * far * 1.15, 48 + Math.sin(a) * far];
      const wide = 50 + rng() * 40;
      const steps = 3 + Math.floor(rng() * 4);
      for (let s = 0; s < steps; s++) {
        const k = 1 - s / (steps + 0.6);
        b.add(x + rng() * 4, MEADOW + 3 + s * 6, z + rng() * 4, wide * k, 6.2, wide * k * 0.8, colors[(i + s) % colors.length]!);
      }
    }
    this.scene.add(b.build());
  }

  private woods(): void {
    const rng = makeRng(19);
    const trunks = new Boxes();
    const round = new Boxes();
    const firs = new Boxes();
    for (let i = 0; i < 260; i++) {
      const [x, z] = [rng() * 300 - 70, rng() * 270 - 88];
      if (!this.outside(x, z, 4) || Math.abs(x - TRACK) < 7) continue;
      const tall = 4 + rng() * 4;
      trunks.add(x, MEADOW + tall * 0.25, z, 0.7, tall * 0.5, 0.7, '#8d6247');
      if (i % 3) round.add(x, MEADOW + tall * 0.75, z, tall * 0.8, tall * 0.75, tall * 0.8, ['#7ba067', '#6d9159', '#8aa95c', '#e3b0a6'][i % 4]!, [0, rng() * 3, 0]);
      else firs.add(x, MEADOW + tall * 0.85, z, tall * 0.34, tall * 1.3, tall * 0.34, '#5f8a68');
    }
    this.scene.add(trunks.build(), round.build(), firs.build(undefined, new ConeGeometry(1, 1, 7)));
  }

  private railway(): void {
    const b = new Boxes();
    b.add(TRACK, MEADOW + 0.02, 48, 4, 0.14, 560, '#cbb48d');
    for (const dx of [-0.8, 0.8]) b.add(TRACK + dx, MEADOW + 0.24, 48, 0.16, 0.16, 560, '#55616f');
    for (let z = -200; z < 300; z += 1.5) b.add(TRACK, MEADOW + 0.12, z, 2.8, 0.1, 0.5, '#8d6247');
    this.scene.add(b.build());
  }

  private windmill(): void {
    const [x, z] = [112, -34];
    const b = new Boxes();
    b.add(x, MEADOW + 1, z, 11, 2, 11, '#c9ab7c');
    const tower = new Mesh(new CylinderGeometry(2.6, 4, 15, 8), new MeshLambertMaterial({ color: '#f3e8d2' }));
    tower.position.set(x, MEADOW + 9, z);
    const roof = new Mesh(new ConeGeometry(3.3, 4, 8), new MeshLambertMaterial({ color: '#b9532f' }));
    roof.position.set(x, MEADOW + 18.4, z);
    this.scene.add(b.build(), tower, roof);
    const wings = new Swarm(['#8d6247', '#8d6247', '#fbf4e6', '#fbf4e6', '#fbf4e6', '#fbf4e6'], new MeshLambertMaterial(), new BoxGeometry(1, 1, 1));
    const hub = MEADOW + 15;
    this.moving.push((time) => {
      const a = time * 0.35;
      for (const i of [0, 1]) wings.put(i, x, hub, z + 4.2, 15, 0.34, 0.2, 0, 0, a + (i * Math.PI) / 2);
      for (let i = 0; i < 4; i++) {
        const b = a + (i * Math.PI) / 2;
        wings.put(i + 2, x + Math.cos(b) * 4.6 - Math.sin(b) * 0.7, hub + Math.sin(b) * 4.6 + Math.cos(b) * 0.7, z + 4.3, 5, 1.3, 0.1, 0, 0, b);
      }
    });
    this.scene.add(wings.mesh);
  }
}
