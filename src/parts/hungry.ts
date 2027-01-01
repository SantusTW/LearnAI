/** The Nonstop: a steam machine on rails, with a furnace for a mouth. It carries sacks, and cannot stop by itself. */
import { CylinderGeometry, Group, Mesh, MeshLambertMaterial } from 'three';
import { Swarm } from '../world/boxes.ts';
import type { Game } from '../world/game.ts';
import { Sign } from '../world/signs.ts';
import { box } from './parts.ts';

const WHEEL = 0.72;
/** Where the sack lies, on top of the machine. */
export const HOPPER = { x: -1.3, up: 6.1 } as const;
const PUFFS = 16;

export class Hungry {
  readonly group = new Group();
  readonly plate: Sign;
  /** From 1, wild, to 0, quiet. */
  greed = 1;
  private readonly game: Game;
  private readonly body = new Group();
  private readonly wheels: Group[] = [];
  private readonly arms: Group[] = [];
  private readonly pupils: Mesh[] = [];
  private readonly lids: Mesh[] = [];
  private readonly jaw: Mesh;
  private readonly fire: Mesh<CylinderGeometry, MeshLambertMaterial>;
  private readonly smoke: Swarm;
  private time = 0;
  private last = 0;

  constructor(game: Game) {
    this.game = game;
    const { body, group } = this;
    const put = (w: number, h: number, d: number, color: string, x: number, y: number, z: number, glow = 0) => {
      const m = box(w, h, d, color, glow);
      m.position.set(x, y, z);
      body.add(m);
      return m;
    };
    const round = (wide: number, high: number, color: string, x: number, y: number, z: number, flat = false, glow = 0) => {
      const m = new Mesh(new CylinderGeometry(wide / 2, wide / 2, high, 20), new MeshLambertMaterial({ color, emissive: color, emissiveIntensity: glow }));
      m.position.set(x, y, z);
      if (flat) m.rotation.x = Math.PI / 2;
      m.castShadow = true;
      body.add(m);
      return m;
    };
    put(6, 0.7, 3.4, '#26303a', 0, 1.3, 0);
    put(6.3, 0.16, 3.6, '#edc35a', 0, 1.68, 0);
    round(4.6, 3.6, '#a8502f', 0, 3.5, 0);
    for (const y of [1.95, 3.55, 5.2]) round(4.74, 0.22, '#edc35a', 0, y, 0);
    round(3.6, 0.6, '#8d4028', 0, 5.55, 0);
    // The mouth is a furnace, with a lid that flaps while it talks.
    round(2.7, 0.5, '#26303a', 0, 2.75, 2.15, true);
    this.fire = round(2.2, 0.52, '#f08a3c', 0, 2.75, 2.2, true, 1);
    for (const x of [-0.66, 0, 0.66]) put(0.36, 0.3, 0.16, '#fbf4e6', x, 3.5, 2.5);
    this.jaw = put(2.3, 0.56, 0.22, '#55616f', 0, 1.95, 2.52);
    for (const s of [-1, 1]) {
      round(1.36, 0.5, '#edc35a', s * 0.95, 4.55, 1.95, true);
      round(1.08, 0.54, '#fff6da', s * 0.95, 4.55, 1.98, true, 0.5);
      this.pupils.push(round(0.44, 0.56, '#26303a', s * 0.95, 4.55, 2, true));
      const lid = put(1.3, 0.72, 0.2, '#8d4028', s * 0.95, 5.2, 2.22);
      this.lids.push(lid);
    }
    // Chimney, hopper, and a whistle.
    round(1.1, 2.2, '#26303a', 1.2, 6.7, -0.4);
    round(1.5, 0.4, '#3b4552', 1.2, 7.8, -0.4);
    round(0.34, 0.9, '#edc35a', 0.1, 6.2, 0.6);
    put(2.3, 0.2, 1.9, '#47525f', HOPPER.x, 5.75, 0);
    for (const s of [-1, 1]) put(0.16, 0.6, 1.9, '#47525f', HOPPER.x + s * 1.1, 6, 0);
    for (const s of [-1, 1]) {
      const arm = new Group();
      const part = (w: number, h: number, d: number, color: string, y: number, z = 0, x = 0) => {
        const m = box(w, h, d, color);
        m.position.set(x, y, z);
        arm.add(m);
      };
      part(0.7, 0.7, 0.7, '#edc35a', 0);
      part(0.4, 1.7, 0.4, '#55616f', -1);
      part(0.9, 0.3, 0.9, '#3b4552', -1.9);
      for (const k of [-1, 1]) part(0.2, 0.7, 0.6, '#3b4552', -2.3, 0, k * 0.36);
      arm.position.set(s * 2.7, 4.1, 0.5);
      this.arms.push(arm);
      body.add(arm);
    }
    for (const x of [-2, 0, 2]) for (const z of [-1.5, 1.6]) {
      const w = new Group();
      const rim = new Mesh(new CylinderGeometry(WHEEL, WHEEL, 0.3, 18), new MeshLambertMaterial({ color: '#47525f' }));
      rim.rotation.x = Math.PI / 2;
      rim.castShadow = true;
      w.add(rim);
      for (const turn of [0, Math.PI / 2]) {
        const spoke = box(WHEEL * 1.8, 0.16, 0.36, '#edc35a');
        spoke.rotation.z = turn;
        w.add(spoke);
      }
      w.position.set(x, WHEEL + 0.1, z);
      this.wheels.push(w);
      group.add(w);
    }
    this.plate = new Sign(3, 0.62, '', { back: '#26303a', color: '#edc35a', max: 0.72, weight: 700 }, 100);
    this.plate.position.set(0, 1.3, 2);
    body.add(this.plate);
    this.smoke = new Swarm(Array.from({ length: PUFFS }, (_, i) => (i % 2 ? '#55606c' : '#6c7682')), new MeshLambertMaterial({ transparent: true, opacity: 0.85 }));
    group.add(body, this.smoke.mesh);
  }

  /** Along its rails. `along` runs with every frame, for what it carries. */
  async roll(x: number, seconds: number, along: () => void = () => {}): Promise<void> {
    const from = this.group.position.x;
    if (Math.abs(x - from) < 0.05) return;
    await this.game.tween(seconds, (k) => {
      this.group.position.x = from + (x - from) * k;
      along();
    });
  }
  /** Hits something that does not give way. */
  async knock(times: number): Promise<void> {
    const x = this.group.position.x;
    for (let i = 0; i < times; i++) {
      await this.game.tween(0.3, (k) => (this.group.position.x = x - Math.sin(k * Math.PI) * 0.9), (k) => k);
      this.game.sound.thump();
    }
    this.group.position.x = x;
  }

  /** `px` and `pz`: where the player is, counted from the same point as the machine. */
  update(dt: number, talks: boolean, px: number, pz: number): void {
    const { game, group, greed, body } = this;
    if (!game.lessMovement) this.time += dt * (0.35 + greed * 0.65);
    const { time } = this;
    const moved = group.position.x - this.last;
    this.last = group.position.x;
    for (const w of this.wheels) w.rotation.z -= moved / WHEEL;
    const busy = Math.min(1, Math.abs(moved) / Math.max(dt, 0.001) / 8);
    body.position.y = Math.abs(Math.sin(time * 9)) * 0.07 * greed;
    body.rotation.z = Math.sin(time * 4.6) * 0.012 * greed;
    this.arms.forEach((a, i) => (a.rotation.x = -0.35 * greed + Math.sin(time * 7 + i * Math.PI) * (0.16 * greed + 0.5 * busy)));
    this.jaw.position.y = 1.95 - (talks ? Math.abs(Math.sin(game.time * 12)) * 0.34 : 0);
    this.fire.material.emissiveIntensity = (0.35 + greed * 0.65) * (0.85 + Math.sin(time * 13) * 0.15);
    const [dx, dz] = [px - group.position.x, pz - group.position.z];
    const far = Math.hypot(dx, dz) || 1;
    this.pupils.forEach((p) => (p.position.y = 4.55 - 0.14 * greed - 0.1));
    this.pupils.forEach((p, i) => (p.position.x = (i ? 0.95 : -0.95) + (dx / far) * 0.24));
    // Wild eyes are narrow, quiet ones are wide open.
    this.lids.forEach((l, i) => {
      l.position.y = 5.34 - greed * 0.14;
      l.rotation.z = (i ? 1 : -1) * 0.34 * greed;
    });
    for (let i = 0; i < PUFFS; i++) {
      const k = (time * 0.3 + i / PUFFS) % 1;
      const size = (0.5 + k * 1.7) * Math.sin(k * Math.PI) * (0.25 + greed * 0.75);
      this.smoke.put(i, 1.2 + Math.sin(i * 2.1) * k * 0.9 + k * k * 2, 8 + k * 6.5, -0.4 - k * 1.6, size, size * 0.85, size, 0, i, 0);
    }
  }
}
