/** Pip, the little robot that travels with the player, and other robots who have something to say. */
import { Group, type Mesh, type MeshLambertMaterial, Vector3 } from 'three';
import type { Speaker } from '../text/speakers.ts';
import type { Game } from '../world/game.ts';
import { floatingSign } from '../world/signs.ts';
import { box } from './parts.ts';

/** What Pip gets on the journey, one part per chapter: to speak, to understand, to do things, to see, and to know what is right. */
export type Part = 'voice' | 'ears' | 'hands' | 'eyes' | 'compass';

export interface FigureLook {
  color?: string;
  size?: number;
  name?: string;
  parts?: readonly Part[];
  /** Somebody made of flesh and blood has no lamp on the head. */
  person?: boolean;
  /** Moves when this voice is heard. */
  speaks?: Speaker;
}

export class Figure {
  readonly group = new Group();
  private readonly body = new Group();
  private readonly lamp: Mesh;
  private readonly mouth: Mesh;
  private readonly feet: Mesh[] = [];
  private readonly game: Game;
  private readonly speaks: Speaker | null;
  private readonly seed = Math.random() * 9;
  private walking = false;
  private want = 0;
  private stride = 0;

  /** Looks along +z at first. */
  constructor(game: Game, look: FigureLook = {}) {
    const { color = '#cf9455', size = 1, name, parts = ['voice'], speaks, person = false } = look;
    this.game = game;
    this.speaks = speaks ?? null;
    const { body, group } = this;
    const add = (w: number, h: number, d: number, c: string, x: number, y: number, z: number, glow = 0) => {
      const m = box(w, h, d, c, glow);
      m.position.set(x, y, z);
      body.add(m);
      return m;
    };
    add(0.9, 0.9, 1, color, 0, 0.75, 0);
    for (const x of [-0.22, 0.22]) {
      add(0.2, 0.24, 0.08, '#fbf4e6', x, 0.9, 0.52, 0.6);
      add(0.08, 0.1, 0.04, '#26303a', x, 0.9, 0.57);
      const foot = box(0.3, 0.3, 0.4, '#55616f');
      foot.position.set(x * 1.2, 0.15, 0);
      this.feet.push(foot);
      group.add(foot);
    }
    this.mouth = add(0.36, 0.1, 0.06, '#26303a', 0, 0.56, 0.52);
    this.mouth.visible = false;
    const pole = add(0.08, 0.5, 0.08, '#55616f', 0, 1.4, 0);
    this.lamp = add(0.22, 0.22, 0.22, '#edc35a', 0, 1.7, 0, 0.6);
    pole.visible = this.lamp.visible = !person;
    for (const p of parts) this.give(p);
    group.add(body);
    group.scale.setScalar(size);
    if (name) {
      const sign = floatingSign(name, 0.46, { back: '#fbf4e6', weight: 700 });
      sign.position.y = 2.35;
      group.add(sign);
      game.everyFrame.add(() => (sign.visible = game.asking === 0));
    }
    game.stage.scene.add(group);
    game.everyFrame.add((dt) => this.update(dt));
  }

  /** Something to wear, on the head or in front of the face. */
  wear(...o: Mesh[]): this {
    this.body.add(...o);
    return this;
  }
  /** A new part for the body. */
  give(part: Part): void {
    if (this.has.has(part)) return;
    this.has.add(part);
    const add = (w: number, h: number, d: number, c: string, x: number, y: number, z: number) => {
      const m = box(w, h, d, c);
      m.position.set(x, y, z);
      this.body.add(m);
    };
    if (part === 'voice') this.mouth.visible = true;
    if (part === 'compass') {
      add(0.44, 0.44, 0.06, '#edc35a', 0, 0.44, 0.52);
      add(0.32, 0.32, 0.04, '#fbf4e6', 0, 0.44, 0.55);
      add(0.06, 0.26, 0.03, '#c9443a', 0, 0.44, 0.58);
    }
    for (const s of [-1, 1]) {
      if (part === 'ears') {
        add(0.1, 0.42, 0.42, '#4a9c95', s * 0.52, 0.95, 0);
        add(0.1, 0.2, 0.2, '#edc35a', s * 0.6, 0.95, 0);
      } else if (part === 'eyes') {
        // Two lenses in front of the lamps that were there before.
        add(0.36, 0.36, 0.1, '#4a9c95', s * 0.22, 0.9, 0.55);
        add(0.26, 0.26, 0.06, '#cfefff', s * 0.22, 0.9, 0.6);
        add(0.12, 0.14, 0.04, '#26303a', s * 0.22, 0.9, 0.64);
      } else if (part === 'hands') add(0.16, 0.5, 0.16, '#55616f', s * 0.56, 0.55, 0.12);
    }
  }
  private readonly has = new Set<Part>();

  get at(): Vector3 {
    return this.group.position;
  }
  put(x: number, y: number, z: number, yaw = this.want): this {
    this.turn++;
    this.walking = false;
    this.at.set(x, y, z);
    this.want = this.group.rotation.y = yaw;
    return this;
  }
  /** Turns its face to a point. */
  face(x: number, z: number): void {
    this.want = Math.atan2(x - this.at.x, z - this.at.z);
  }

  /** Counts walks: a new one ends the one before. */
  private turn = 0;
  /** Walks from place to place. `wait` can hold it back, for example until the player follows. */
  async walk(points: readonly (readonly [number, number])[], speed = 5, wait: () => boolean = () => false): Promise<void> {
    const mine = ++this.turn;
    this.walking = true;
    for (const [x, z] of points) {
      if (mine !== this.turn) return;
      const from = this.at.clone();
      const far = Math.hypot(x - from.x, z - from.z);
      if (far < 0.05) continue;
      this.face(x, z);
      let done = 0;
      await new Promise<void>((ok) => {
        const go = (dt: number) => {
          if (mine !== this.turn) {
            this.game.everyFrame.delete(go);
            ok();
            return;
          }
          this.walking = !wait();
          if (!this.walking) return;
          done = Math.min(far, done + dt * speed * this.game.hurry);
          this.at.x = from.x + ((x - from.x) * done) / far;
          this.at.z = from.z + ((z - from.z) * done) / far;
          this.game.stage.shadowsChanged();
          if (done < far) return;
          this.game.everyFrame.delete(go);
          ok();
        };
        this.game.everyFrame.add(go);
      });
      if (mine === this.turn) this.face(x + (x - from.x), z + (z - from.z));
    }
    if (mine === this.turn) this.walking = false;
  }

  async hop(times = 1, high = 0.5): Promise<void> {
    const y = this.at.y;
    for (let i = 0; i < times; i++) {
      this.game.sound.hop(0.2);
      await this.game.tween(0.34, (k) => (this.at.y = y + Math.sin(k * Math.PI) * high), (k) => k);
    }
    this.at.y = y;
  }

  private update(dt: number): void {
    const { game, group, body } = this;
    const turn = Math.atan2(Math.sin(this.want - group.rotation.y), Math.cos(this.want - group.rotation.y));
    group.rotation.y += turn * Math.min(1, dt * 7);
    const talks = this.speaks !== null && game.guide.speaker === this.speaks;
    (this.lamp.material as MeshLambertMaterial).emissiveIntensity = talks ? 0.7 + Math.sin(game.time * 11) * 0.3 : 0.4;
    if (talks) this.mouth.scale.y = 1 + Math.abs(Math.sin(game.time * 13 + this.seed)) * 1.6;
    else this.mouth.scale.y = 1;
    if (this.walking) this.stride += dt * 11 * game.hurry;
    this.feet.forEach((f, i) => (f.position.z = this.walking ? Math.sin(this.stride + i * Math.PI) * 0.24 : 0));
    body.position.y = this.walking ? Math.abs(Math.cos(this.stride)) * 0.07 : talks && !game.lessMovement ? Math.abs(Math.sin(game.time * 5)) * 0.05 : 0;
  }
}

export const makePip = (game: Game, parts: readonly Part[], size = 1, name = true): Figure =>
  new Figure(game, { size, parts, speaks: 'pip', ...(name ? { name: 'Pip' } : {}) });
