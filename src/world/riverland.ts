/**
 * The land around the town of chapter 5: a river, houses on both sides of it, fields, woods and hills.
 * It goes through the four seasons, and takes the trees and roofs inside the town along.
 */
import { BoxGeometry, Color, ConeGeometry, type InstancedMesh, Mesh, MeshLambertMaterial, type Object3D, PlaneGeometry } from 'three';
import { makeRng } from '../ai/rng.ts';
import { Boxes, Swarm } from './boxes.ts';
import { TRACK } from './countryside.ts';
import { LOW } from './land.ts';
import { Outdoors } from './outdoors.ts';

/** Height of the meadow: a little below the blocks, so that they never flicker. */
const MEADOW = LOW - 0.06;
export const WATER = LOW - 0.62;
/** The part in the middle, where everybody can walk. */
export const LAND: Readonly<Record<'x0' | 'x1' | 'z0' | 'z1', number>> = { x0: 9, x1: 158, z0: 14, z1: 83 };
/** The first and the last row of water. */
export const RIVER: Readonly<Record<'x0' | 'x1', number>> = { x0: 70, x1: 75 };

/** Spring, summer, autumn and winter. In between, the colours are mixed. */
const LAWN = ['#a9cf80', '#93ba69', '#c7ac62', '#eef3f8'];
const GREEN = ['#a4cf7c', '#6f9f5c', '#d9923f', '#e6edf5'];
const BLOOM = ['#f4bccb', '#84b066', '#c65f3c', '#dfe8f2'];
const FIRS = ['#6a9a72', '#5f8a68', '#64886a', '#a9c2bd'];
/** What falls from the sky: petals, nothing, leaves, snow. */
const FALLS = ['#f7c6d4', '#f7c6d4', '#d9803a', '#ffffff'];
const MANY = [0.45, 0, 0.55, 1];
const DROPS = 260;
const ROOFS = ['#b9532f', '#9c4a38', '#7a5a4c', '#c0693f', '#5f6f86'];
const WALLS = ['#f3e3c3', '#e7c79c', '#d9a08a', '#c8d3c0', '#a9c0cf', '#eed9b0', '#d8b7c0', '#f3ece0'];

const mixed = (list: readonly string[], k: number): Color => {
  const i = Math.min(list.length - 2, Math.floor(k));
  return new Color(list[i]!).lerp(new Color(list[i + 1]!), k - i);
};

export class Riverland extends Outdoors {
  /** 0 is spring, 3 is winter. */
  private now = 0;
  private wanted = 0;
  private readonly lawn = new MeshLambertMaterial();
  private readonly green = new MeshLambertMaterial();
  private readonly bloom = new MeshLambertMaterial();
  private readonly firs = new MeshLambertMaterial();
  private readonly flakes = new MeshLambertMaterial({ emissive: '#ffffff', emissiveIntensity: 0.25 });
  private readonly falling = new Swarm(Array.from({ length: DROPS }, () => '#ffffff'), this.flakes);
  private readonly crowns = { green: new Boxes(), bloom: new Boxes(), trunks: new Boxes(), snow: new Boxes() };
  private snow: InstancedMesh | null = null;
  private readonly calm: boolean;
  private clock = 0;
  /** Where the player is: things fall around them. */
  eye: { x: number; z: number } = { x: 20, z: 48 };

  constructor(scene: Object3D, still: boolean) {
    super(scene, still);
    this.calm = still;
    this.meadow();
    this.river();
    this.suburbs();
    this.woods();
    this.railway();
    scene.add(this.falling.mesh);
    this.paint();
  }

  // --- trees and snow, also for the town inside ------------------------------------------

  /** A round tree made of a few boxes. Inside the town, somebody else has to stop the player at its trunk. */
  tree(x: number, floor: number, z: number, tall: number, kind: 'green' | 'bloom'): void {
    const { trunks, snow } = this.crowns;
    const list = this.crowns[kind];
    const rng = makeRng(Math.round(x * 31 + z * 17));
    const wide = tall * 0.56;
    trunks.add(x, floor + tall * 0.3, z, 0.24 + tall * 0.05, tall * 0.6, 0.24 + tall * 0.05, '#8d6247');
    const middle = floor + tall * 0.78;
    const part = (dx: number, dy: number, dz: number, w: number, h: number) => {
      const c = 0.84 + rng() * 0.16;
      list.add(x + dx * wide, middle + dy * wide, z + dz * wide, w * wide, h * wide, w * wide, `rgb(${Math.round(c * 255)},${Math.round(c * 255)},${Math.round(c * 250)})`);
    };
    part(0, 0, 0, 1.25, 0.95);
    for (const [dx, dz] of [[0.55, 0], [-0.55, 0.1], [0.05, 0.55], [-0.05, -0.55]] as const) part(dx, -0.1 + rng() * 0.16, dz, 0.72, 0.66);
    part((rng() - 0.5) * 0.2, 0.55, (rng() - 0.5) * 0.2, 0.8, 0.5);
    snow.add(x, middle + wide * 0.83, z, wide * 0.74, 0.14, wide * 0.74, '#ffffff');
  }
  /** Snow on something flat, for the winter. */
  cap(x: number, y: number, z: number, w: number, d: number, high = 0.16): void {
    this.crowns.snow.add(x, y + high / 2, z, w, high, d, '#ffffff');
  }
  /** Draws everything that was planted. Call it once, when the town is built. */
  plant(): void {
    const { green, bloom, trunks, snow } = this.crowns;
    for (const [list, material] of [[green, this.green], [bloom, this.bloom], [trunks, undefined]] as const) {
      const mesh = list.build(material);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      this.scene.add(mesh);
    }
    this.snow = snow.build(new MeshLambertMaterial({ color: '#f6f9fc', emissive: '#dfe8f4', emissiveIntensity: 0.18 }));
    this.scene.add(this.snow);
    this.paint();
  }

  // --- seasons ------------------------------------------------------------------------

  get season(): number {
    return Math.round(this.wanted);
  }
  /** 0 to 3. Takes a few seconds, unless `instantly`. */
  turn(to: number, instantly: boolean): void {
    this.wanted = to;
    if (!instantly) return;
    this.now = to;
    this.paint();
  }
  private paint(): void {
    const k = this.now;
    this.lawn.color.copy(mixed(LAWN, k));
    this.green.color.copy(mixed(GREEN, k));
    this.bloom.color.copy(mixed(BLOOM, k));
    this.firs.color.copy(mixed(FIRS, k));
    this.flakes.color.copy(mixed(FALLS, k));
    if (this.snow) {
      this.snow.visible = k > 2.05;
      (this.snow.material as MeshLambertMaterial).opacity = Math.min(1, (k - 2) * 1.2);
      (this.snow.material as MeshLambertMaterial).transparent = k < 2.9;
    }
  }
  override update(dt: number, dusk: number): void {
    super.update(dt, dusk);
    if (this.now !== this.wanted) {
      const step = dt * 0.45;
      this.now = Math.abs(this.wanted - this.now) < step ? this.wanted : this.now + Math.sign(this.wanted - this.now) * step;
      this.paint();
    }
    if (!this.calm) this.clock += dt;
    this.fall();
  }
  /** Everything falls around the player, and comes back at the top. */
  private fall(): void {
    const k = this.now;
    const i = Math.min(2, Math.floor(k));
    const share = MANY[i]! + (MANY[i + 1]! - MANY[i]!) * (k - i);
    const count = this.calm ? 0 : Math.round(share * DROPS);
    this.falling.mesh.count = count;
    const winter = Math.max(0, k - 2);
    const speed = 1.1 + winter * 0.6;
    const size = 0.16 - winter * 0.06;
    for (let n = 0; n < count; n++) {
      const [a, b, c] = [(n * 0.618034) % 1, (n * 0.754878) % 1, (n * 0.569840) % 1];
      const wrap = (v: number, by: number, mid: number) => mid + ((((v - mid) % by) + by * 1.5) % by) - by / 2;
      const y = 15 - ((c * 15 + this.clock * speed * (0.7 + a * 0.6)) % 15);
      const x = wrap(a * 60 + this.clock * 0.5 + Math.sin(this.clock * 0.9 + n) * 0.7, 60, this.eye.x);
      const z = wrap(b * 60 + Math.cos(this.clock * 0.7 + n * 2) * 0.7, 60, this.eye.z);
      this.falling.put(n, x, LOW + y, z, size, 0.03 + winter * 0.06, size, this.clock * (1 + a) * (1 - winter), n, this.clock * b * (1 - winter));
    }
  }

  // --- the land -----------------------------------------------------------------------

  private meadow(): void {
    const b = new Boxes();
    const { x0, x1, z0, z1 } = LAND;
    const { x0: r0, x1: r1 } = RIVER;
    const field = (ax: number, bx: number, az: number, bz: number) => b.add((ax + bx) / 2, MEADOW - 1, (az + bz) / 2, bx - ax, 2, bz - az, '#ffffff');
    field(-380, x0 + 1, -400, 500);
    field(x1, 540, -400, 500);
    for (const [ax, bx] of [[x0 + 1, r0], [r1 + 1, x1]] as const) {
      field(ax, bx, -400, z0 + 1);
      field(ax, bx, z1, 500);
    }
    // Strips of corn and cabbage, in the colours of the season.
    const rng = makeRng(37);
    for (let i = 0; i < 40; i++) {
      const [x, z] = [rng() * 380 - 110, rng() * 340 - 120];
      const [w, d] = [18 + rng() * 22, 12 + rng() * 18];
      if (x + w / 2 > x0 - 26 && x - w / 2 < x1 + 26 && z + d / 2 > z0 - 34 && z - d / 2 < z1 + 34) continue;
      if (Math.abs(x - TRACK) < w / 2 + 6 || (x + w / 2 > r0 - 4 && x - w / 2 < r1 + 4)) continue;
      const c = 205 + Math.round(rng() * 50);
      b.add(x, MEADOW + 0.06, z, w, 0.12 + rng() * 0.25, d, `rgb(${c},${Math.min(255, c + 12)},${c - 40})`);
    }
    // Every hill is a stack of flat steps, like everything in this world.
    for (let i = 0; i < 28; i++) {
      const a = (i / 28) * Math.PI * 2 + rng() * 0.2;
      const far = 175 + rng() * 60;
      const [x, z] = [84 + Math.cos(a) * far * 1.15, 48 + Math.sin(a) * far];
      // The river needs a way out.
      if (Math.abs(x - 73) < 46) continue;
      const wide = 50 + rng() * 40;
      for (let s = 0, steps = 3 + Math.floor(rng() * 4); s < steps; s++) {
        const k = 1 - s / (steps + 0.6);
        const c = 212 + ((i + s) % 4) * 11;
        b.add(x + rng() * 4, MEADOW + 3 + s * 6, z + rng() * 4, wide * k, 6.2, wide * k * 0.8, `rgb(${c - 6},${c},${c - 4})`);
      }
    }
    this.scene.add(b.build(this.lawn));
  }

  private river(): void {
    const water = new Mesh(new PlaneGeometry(RIVER.x1 - RIVER.x0 + 3, 860).rotateX(-Math.PI / 2), new MeshLambertMaterial({ color: '#5aa7bd', emissive: '#2f7f99', emissiveIntensity: 0.18 }));
    water.position.set((RIVER.x0 + RIVER.x1 + 1) / 2, WATER, 48);
    this.scene.add(water);
    const glints = new Swarm(Array.from({ length: 70 }, (_, i) => (i % 3 ? '#a8dbe6' : '#dff4f6')), new MeshLambertMaterial({ emissive: '#9fd6e4', emissiveIntensity: 0.3 }), new BoxGeometry(1, 1, 1));
    this.scene.add(glints.mesh);
    this.moving.push((t) => {
      for (let i = 0; i < 70; i++) {
        const z = ((i * 7.31 + t * (1.1 + (i % 5) * 0.12)) % 170) - 38;
        const x = RIVER.x0 + 0.5 + ((i * 0.618) % 1) * 5 + Math.sin(t * 0.6 + i) * 0.16;
        glints.put(i, x, WATER + 0.02, z, 0.1 + (i % 3) * 0.06, 0.03, 0.7 + Math.sin(t + i * 2) * 0.4);
      }
    });
    // A little boat waits at the shore, north of the town.
    const b = new Boxes();
    b.add(71.2, WATER + 0.25, 24, 1.5, 0.6, 3.4, '#c06444');
    b.add(71.2, WATER + 0.5, 24, 1.1, 0.24, 2.9, '#8d6247');
    for (const dz of [-0.8, 0.6]) b.add(71.2, WATER + 0.62, 24 + dz, 1.3, 0.1, 0.4, '#d9a860');
    const boat = b.build();
    this.scene.add(boat);
    this.moving.push((t) => (boat.position.y = Math.sin(t * 1.3) * 0.05));
  }

  /** Streets of houses around the part where everybody can walk. */
  private suburbs(): void {
    const rng = makeRng(23);
    const b = new Boxes();
    const windows = new Boxes();
    const house = (x: number, z: number, side: 1 | -1, k: number) => {
      const [w, d, h] = [7 + rng() * 3, 7 + rng() * 2, 5.5 + Math.floor(rng() * 3) * 2.6];
      const wall = WALLS[Math.floor(rng() * WALLS.length)]!;
      const roof = ROOFS[(k + Math.floor(rng() * 2)) % ROOFS.length]!;
      b.add(x, MEADOW + h / 2, z, w, h, d, wall);
      const steps = 5;
      for (let s = 0; s < steps; s++) {
        const y = MEADOW + h + 0.35 + s * 0.7;
        const deep = (d + 1) * (1 - s / (steps + 0.3));
        b.add(x, y, z, w + 0.8, 0.72, deep, roof);
        this.cap(x, y + 0.34, z, w + 0.84, deep * 0.99, 0.14);
      }
      if (k % 2) b.add(x + w * 0.28, MEADOW + h + 3.2, z - side * d * 0.1, 0.9, 2.6, 0.9, '#a8654a');
      const front = z + side * (d / 2 + 0.04);
      for (let up = 1.9; up < h; up += 2.6) for (const dx of [-0.3, 0, 0.3]) {
        if (up < 2 && dx === 0) {
          b.add(x, MEADOW + 1.2, front, 1.3, 2.4, 0.14, '#7c543b');
          continue;
        }
        b.add(x + dx * w, MEADOW + up, front, 1.5, 1.6, 0.1, '#fbf4e6');
        windows.add(x + dx * w, MEADOW + up, front + side * 0.04, 1.2, 1.3, 0.1, '#fff0c9');
      }
    };
    let k = 0;
    for (const [z, side] of [[5, 1], [-12, 1], [92, -1], [109, -1]] as const) for (let x = 14; x < 170; x += 11.4) {
      const at = x + rng() * 1.6;
      if (at > RIVER.x0 - 7 && at < RIVER.x1 + 8) continue;
      // Behind the first row, some gardens stay free.
      if ((z < 0 || z > 100) && rng() < 0.25) this.tree(at, MEADOW, z, 6 + rng() * 2, 'bloom');
      else house(at, z + (rng() - 0.5) * 1.6, side, k++);
    }
    // To the east, behind the town hall, there are a few more.
    for (const z of [22, 36, 62, 76]) house(173 + rng() * 5, z, z < 48 ? 1 : -1, k++);
    // A church with a pointed tower, on the other side.
    const [cx, cz] = [122, -32];
    b.add(cx, MEADOW + 5, cz, 12, 10, 20, '#eadcc1');
    for (let s = 0; s < 6; s++) {
      b.add(cx, MEADOW + 10.5 + s, cz, 13 - s * 2.1, 1.02, 21, '#7a5a4c');
      this.cap(cx, MEADOW + 11 + s, cz, 13 - s * 2.1, 21.1, 0.12);
    }
    b.add(cx, MEADOW + 11, cz + 12, 6, 22, 6, '#f3ece0');
    for (let s = 0; s < 7; s++) b.add(cx, MEADOW + 22.8 + s * 1.5, cz + 12, 6.4 - s * 0.9, 1.52, 6.4 - s * 0.9, '#5f6f86');
    b.add(cx, MEADOW + 34.4, cz + 12, 0.3, 2.4, 0.3, '#edc35a');
    b.add(cx, MEADOW + 34.6, cz + 12, 1.3, 0.3, 0.3, '#edc35a');
    windows.add(cx, MEADOW + 17, cz + 15.05, 2.4, 2.4, 0.1, '#fff6dc');
    b.add(cx, MEADOW + 17.4, cz + 15.12, 0.2, 1, 0.1, '#26303a');
    b.add(cx + 0.4, MEADOW + 17, cz + 15.12, 0.8, 0.2, 0.1, '#26303a');
    this.scene.add(b.build(), windows.build(this.glowing()));
  }

  private woods(): void {
    const rng = makeRng(29);
    const firs = new Boxes();
    for (let i = 0; i < 210; i++) {
      const [x, z] = [rng() * 330 - 80, rng() * 300 - 100];
      const inTown = x > LAND.x0 - 4 && x < LAND.x1 + 26 && z > LAND.z0 - 36 && z < LAND.z1 + 36;
      if (inTown || Math.abs(x - TRACK) < 7 || Math.abs(x - 73) < 8) continue;
      const tall = 5 + rng() * 4;
      if (i % 3) this.tree(x, MEADOW, z, tall, i % 5 === 0 ? 'bloom' : 'green');
      else {
        this.crowns.trunks.add(x, MEADOW + 0.7, z, 0.6, 1.4, 0.6, '#7c543b');
        const c = 215 + Math.round(rng() * 40);
        firs.add(x, MEADOW + tall * 0.85, z, tall * 0.34, tall * 1.3, tall * 0.34, `rgb(${c},${c},${c})`);
      }
    }
    this.scene.add(firs.build(this.firs, new ConeGeometry(1, 1, 7)));
  }

  private railway(): void {
    const b = new Boxes();
    b.add(TRACK, MEADOW + 0.02, 48, 4, 0.14, 560, '#cbb48d');
    for (const dx of [-0.8, 0.8]) b.add(TRACK + dx, MEADOW + 0.24, 48, 0.16, 0.16, 560, '#55616f');
    for (let z = -200; z < 300; z += 1.5) b.add(TRACK, MEADOW + 0.12, z, 2.8, 0.1, 0.5, '#8d6247');
    this.scene.add(b.build());
  }
}
