/** The giant machines at the end of the chapters, with shields all around. They look along -x. */
import { type BoxGeometry, Group, Mesh, MeshLambertMaterial, type Object3D, Vector3 } from 'three';
import type { Game } from '../world/game.ts';
import { smooth } from '../world/game.ts';
import { box } from './parts.ts';

const RING = 5.8;
/** How far in front of the head the shields form a wall. */
const WALL = 5.4;
/** High enough to be seen over the answers. */
const FLOAT = 4;

/** Small pieces that fly off and fall. */
export function burst(game: Game, at: Vector3, color: string, many = 14, size = 0.45, floor = -Infinity): Promise<void> {
  const bits = Array.from({ length: many }, () => {
    const m = box(size, size, size, color, 0.25);
    m.position.copy(at);
    m.scale.setScalar(0.5 + Math.random() * 0.8);
    game.stage.scene.add(m);
    return { m, v: new Vector3(Math.random() - 0.5, Math.random() * 0.9, Math.random() - 0.5).multiplyScalar(13), spin: Math.random() * 9 };
  });
  const length = 1.3;
  return game.tween(length, (k) => {
    const t = k * length;
    for (const { m, v, spin } of bits) {
      m.position.set(at.x + v.x * t, Math.max(floor + size / 2, at.y + v.y * t - 11 * t * t), at.z + v.z * t);
      m.rotation.set(spin * t, spin * t * 0.7, 0);
      if (k > 0.75) m.scale.setScalar(Math.max(0.01, (1 - k) * 4 * 0.8));
    }
  }, (k) => k).then(() => {
    for (const { m } of bits) {
      game.stage.scene.remove(m);
      drop(m);
    }
  });
}
function drop(o: Object3D): void {
  o.traverse((m) => {
    if (!(m instanceof Mesh)) return;
    m.geometry.dispose();
    (m.material as MeshLambertMaterial).dispose();
  });
}

type Put = (to: Group, w: number, h: number, d: number, color: string, x: number, y: number, z: number, glow?: number) => Mesh<BoxGeometry, MeshLambertMaterial>;
export interface GiantLook {
  skull: string;
  /** Around the mouth, and the ears. */
  band: string;
  brow: string;
  shield: string;
  /** Nose, glasses and everything else that does not move. */
  face: (put: Put, head: Group) => void;
  hat: (put: Put, hat: Group) => void;
}
/** Chapter 1: sounds sure, and is always wrong. */
export const KNOW_IT_ALL: GiantLook = {
  skull: '#6b7a8b', band: '#cf9455', brow: '#b9532f', shield: '#4a9c95',
  face: (put, head) => {
    put(head, 0.8, 1.1, 0.9, '#cf9455', -2.8, 3.5, 0);
    // Square glasses.
    for (const z of [-1.75, 1.75]) {
      for (const y of [3.85, 5.85]) put(head, 0.3, 0.26, 2.6, '#26303a', -2.85, y, z);
      for (const dz of [-1.2, 1.2]) put(head, 0.3, 2.2, 0.26, '#26303a', -2.85, 4.85, z + dz);
    }
    put(head, 0.3, 0.26, 1.1, '#26303a', -2.85, 5.1, 0);
  },
  // The hat of a professor.
  hat: (put, hat) => {
    put(hat, 4.4, 0.8, 5.4, '#26303a', 0, 0.4, 0);
    put(hat, 6.6, 0.3, 8, '#26303a', 0, 0.95, 0);
    put(hat, 0.6, 0.25, 0.6, '#edc35a', 0, 1.2, 0, 0.3);
    put(hat, 3.2, 0.12, 0.18, '#edc35a', -1.7, 1.18, 1, 0.3);
    put(hat, 0.22, 1.5, 0.22, '#edc35a', -3.3, 0.5, 1, 0.3);
  },
};
/** Chapter 2: fulfils every wish, word for word. */
export const WISH_TWISTER: GiantLook = {
  skull: '#8a5f9d', band: '#edc35a', brow: '#3a2b45', shield: '#d0714f',
  face: (put, head) => {
    put(head, 1.5, 0.9, 0.9, '#d0714f', -3.1, 3.5, 0);
    // A moustache with curled ends.
    for (const s of [-1, 1]) {
      put(head, 0.4, 0.4, 1.9, '#3a2b45', -2.85, 2.72, s * 1.1);
      put(head, 0.4, 0.9, 0.4, '#3a2b45', -2.85, 3, s * 2.1);
      put(head, 0.4, 0.35, 0.5, '#3a2b45', -2.85, 3.4, s * 1.85);
    }
  },
  // A magician's hat, a little crooked, with a star.
  hat: (put, hat) => {
    put(hat, 6.4, 0.35, 7.4, '#3a2b45', 0, 0.2, 0);
    put(hat, 4, 2, 4.6, '#3a2b45', 0.1, 1.35, 0);
    put(hat, 4.1, 0.6, 4.7, '#edc35a', 0.1, 0.75, 0, 0.3);
    put(hat, 4.5, 0.3, 5.1, '#3a2b45', 0.1, 2.45, 0);
    put(hat, 0.16, 0.8, 0.28, '#edc35a', -2, 1.68, 0.9, 0.5);
    put(hat, 0.16, 0.28, 0.8, '#edc35a', -2, 1.68, 0.9, 0.5);
    hat.rotation.x = 0.1;
  },
};

export class Giant {
  readonly group = new Group();
  private readonly game: Game;
  private readonly base: Vector3;
  private readonly look: GiantLook;
  private readonly head = new Group();
  private readonly jaw = new Group();
  private readonly cap = new Group();
  private readonly ring = new Group();
  private readonly pupils: Mesh[] = [];
  private readonly lids: Mesh[] = [];
  private readonly brows: Mesh[] = [];
  private shields: Group[] = [];
  private awake = 0;
  private time = 0;
  /** Leans back after a hit, bounces when it laughs. */
  private lean = 0;
  private hop = 0;
  private open = 0;
  /** 0: the shields circle around it. 1: they stand side by side in front of it. */
  private wall = 0;
  private shine = 0;
  /** 1 is as big as a house. */
  private size = 1;

  constructor(game: Game, at: Vector3, shields: number, look: GiantLook, size = 1) {
    this.game = game;
    this.size = size;
    this.base = at.clone();
    const { head, jaw, cap, ring } = this;
    this.look = look;
    const put: Put = (to, w, h, d, color, x, y, z, glow = 0) => {
      const m = box(w, h, d, color, glow);
      m.position.set(x, y, z);
      to.add(m);
      return m;
    };
    // Skull, with the dark inside of the mouth below it.
    put(head, 5, 5, 7, look.skull, 0, 4.4, 0);
    put(head, 4.2, 2.2, 5.6, '#1d252d', 0.2, 1.5, 0);
    put(head, 5.2, 0.5, 7.2, look.band, 0, 2.05, 0);
    for (const z of [-3.75, 3.75]) {
      put(head, 1.6, 1.6, 0.5, look.band, 0.4, 4.4, z);
      put(head, 0.6, 0.6, 0.9, '#edc35a', 0.4, 4.4, z, 0.4);
    }
    for (let i = 0; i < 6; i++) put(head, 0.4, 0.42, 0.7, '#fbf4e6', -2.35, 1.6, -2.1 + i * 0.84);
    for (const side of [-1, 1]) {
      const z = side * 1.75;
      put(head, 0.16, 1.7, 2, '#fbf4e6', -2.55, 4.85, z, 0.5);
      this.pupils.push(put(head, 0.12, 0.8, 0.75, '#26303a', -2.68, 4.75, z));
      this.lids.push(put(head, 0.2, 1.72, 2.02, look.skull, -2.72, 4.85, z));
      this.brows.push(put(head, 0.5, 0.42, 2.3, look.brow, -2.95, 6.35, z));
    }
    look.face(put, head);
    // Lower jaw.
    put(jaw, 4.9, 0.95, 6.6, look.skull, 0, 0.5, 0);
    for (let i = 0; i < 5; i++) put(jaw, 0.4, 0.4, 0.7, '#fbf4e6', -2.2, 1.1, -1.7 + i * 0.84);
    look.hat(put, cap);
    cap.position.y = 6.9;
    head.add(jaw, cap);

    for (let i = 0; i < shields; i++) {
      const s = new Group();
      const plate = put(s, 0.35, 2.7, 2.4, look.shield, 0, 0, 0, 0.35);
      plate.material.transparent = true;
      plate.material.opacity = 0.72;
      plate.castShadow = false;
      for (const y of [-1.35, 1.35]) put(s, 0.5, 0.25, 2.6, '#edc35a', 0, y, 0, 0.2);
      s.userData.angle = (i / shields) * Math.PI * 2;
      s.userData.plate = plate;
      s.visible = false;
      ring.add(s);
      this.shields.push(s);
    }
    ring.position.y = 3.7;
    this.group.add(head, ring);
    this.group.position.copy(at);
    this.group.scale.setScalar(size);
    game.stage.scene.add(this.group);
  }

  /** Middle of the face, in the world. */
  center(out = new Vector3()): Vector3 {
    return out.copy(this.group.position).setY(this.group.position.y + 4 * this.size);
  }
  /** Where words come out. */
  mouth(): Vector3 {
    return this.group.localToWorld(new Vector3(-3, 1.4, 0));
  }

  async wake(): Promise<void> {
    this.game.sound.rumble();
    await this.game.tween(1.4, (k) => (this.awake = k));
    for (const s of this.shields) {
      s.visible = true;
      this.game.sound.plank(4);
      void this.game.tween(0.3, (k) => s.scale.setScalar(0.2 + 0.8 * k));
      await this.game.wait(0.12);
    }
  }

  /** All shields that are left close up between the player and the head. */
  async closeWall(): Promise<void> {
    this.game.sound.plank(0);
    await this.game.tween(0.42, (k) => (this.wall = k));
    this.game.sound.plank(1);
  }
  async openWall(): Promise<void> {
    await this.game.tween(0.9, (k) => (this.wall = 1 - k));
  }
  /** Where something that is thrown at the head hits the wall. */
  wallFront(): Vector3 {
    const at = this.center();
    return at.add(this.game.player.at.clone().setY(at.y).sub(at).normalize().multiplyScalar(WALL + 0.5));
  }
  flash(): void {
    void this.game.tween(0.7, (k) => (this.shine = 1 - k), (k) => k).then(() => (this.shine = 0));
  }
  /** Rows of up to four, with the lower row in front of the mouth. */
  private placeShields(): void {
    const { wall, time } = this;
    const many = this.shields.length;
    const wide = many > 4 ? Math.ceil(many / 2) : many;
    this.shields.forEach((s, i) => {
      const a = (s.userData.angle as number) + time * 0.45;
      const row = Math.floor(i / wide);
      const inRow = Math.min(wide, many - row * wide);
      const z = ((i % wide) - (inRow - 1) / 2) * 2.55;
      const y = many > wide ? 1.55 - row * 3.05 : 0;
      const [cx, cz] = [Math.cos(a) * RING, Math.sin(a) * RING];
      s.position.set(cx + (-WALL - cx) * wall, y * wall, cz + (z - cz) * wall);
      // A plate looks the same from both sides, so it takes the shorter turn.
      const flat = Math.round(-a / Math.PI) * Math.PI;
      s.rotation.y = -a + (flat + a) * wall;
      const { material } = s.userData.plate as Mesh<BoxGeometry, MeshLambertMaterial>;
      material.opacity = 0.72 + 0.2 * wall;
      material.emissiveIntensity = 0.35 + 1.1 * this.shine;
    });
  }

  /** Right answer: the shield that is closest to the player breaks. */
  async hurt(): Promise<void> {
    const eye = this.game.player.at;
    const at = new Vector3();
    const far = (s: Group) => s.getWorldPosition(at).distanceTo(eye);
    const s = [...this.shields].sort((a, b) => far(a) - far(b))[0];
    if (!s) return;
    this.shields = this.shields.filter((o) => o !== s);
    s.getWorldPosition(at);
    this.ring.remove(s);
    drop(s);
    this.game.sound.shatter();
    void burst(this.game, at, this.look.shield, 18, 0.5, this.base.y);
    await this.game.tween(0.9, (k) => (this.lean = Math.sin(Math.min(1, k * 3) * (Math.PI / 2)) * (1 - k)), (k) => k);
    this.lean = 0;
  }
  /** Loses air, and some of its blocks. */
  async shrink(to: number): Promise<void> {
    const from = this.size;
    this.game.sound.shatter();
    void burst(this.game, this.center(), this.look.skull, 16, 0.9 * from, this.base.y);
    await this.game.tween(0.9, (k) => {
      this.size = from + (to - from) * smooth(k);
      this.group.scale.setScalar(this.size);
      this.lean = Math.sin(Math.min(1, k * 3) * (Math.PI / 2)) * (1 - k);
    }, (k) => k);
    this.lean = 0;
  }
  /** As it is when somebody comes back later: small, and awake. */
  shrinkNow(to: number): void {
    this.size = to;
    this.group.scale.setScalar(to);
    this.awake = 1;
  }
  async laugh(): Promise<void> {
    await this.game.tween(1.2, (k) => (this.hop = Math.abs(Math.sin(k * Math.PI * 4)) * (1 - k * 0.5)), (k) => k);
    this.hop = 0;
  }

  /** All shields are gone. The head breaks into its blocks, only the hat stays. */
  async fallApart(land: Vector3): Promise<void> {
    const { game } = this;
    game.sound.rumble(2);
    await game.tween(1.1, (k) => this.group.rotation.set(0, this.group.rotation.y, Math.sin(k * 50) * 0.05 * k), (k) => k);
    game.sound.shatter();
    const c = this.center();
    void burst(game, c, this.look.skull, 40, 1.2, this.base.y);
    void burst(game, c, this.look.band, 14, 0.8, this.base.y);
    this.head.updateWorldMatrix(true, true);
    const from = this.cap.getWorldPosition(new Vector3());
    const yaw = this.group.rotation.y;
    game.stage.scene.add(this.cap);
    this.cap.rotation.set(0, yaw, 0);
    this.group.visible = false;
    await game.tween(1.2, (k) => {
      this.cap.position.lerpVectors(from, land, k).setY(from.y + (land.y - from.y) * k * k + Math.sin(k * Math.PI) * 2.5);
      this.cap.scale.setScalar(1 - 0.76 * k);
      this.cap.rotation.set(Math.sin(k * Math.PI) * 0.7, yaw + k * 1.4, 0);
    }, (k) => k);
    game.sound.thump();
  }

  remove(): void {
    const { scene } = this.game.stage;
    scene.remove(this.group, this.cap);
    drop(this.group);
    drop(this.cap);
  }

  /** Runs with every frame while the player is in the arena. */
  update(dt: number, talking: boolean): void {
    this.time += dt;
    const { group, awake, time } = this;
    const { at } = this.game.player;
    // Turns towards the player.
    const want = Math.atan2(at.z - group.position.z, -(at.x - group.position.x));
    const turn = Math.atan2(Math.sin(want - group.rotation.y), Math.cos(want - group.rotation.y));
    group.rotation.y += turn * Math.min(1, dt * 1.6) * awake;
    group.position.y = this.base.y + (awake * (FLOAT + Math.sin(time * 1.3) * 0.22) + this.hop * 0.7) * this.size;
    this.head.rotation.z = -this.lean * 0.42 + Math.sin(time * 0.9) * 0.02 * awake;
    this.head.position.x = this.lean * 1.6;
    this.placeShields();
    const loud = talking ? 0.35 + 0.65 * Math.abs(Math.sin(time * 9) * Math.cos(time * 3.7)) : this.hop;
    this.open += (loud - this.open) * Math.min(1, dt * 18);
    this.jaw.position.y = -this.open * 0.95;
    const blink = time % 4.3 < 0.14 ? 1 : 0;
    const shut = Math.max(1 - smooth(awake), blink, this.lean > 0.1 ? 0.75 : 0);
    this.lids.forEach((l) => {
      l.visible = shut > 0.02;
      l.scale.y = Math.max(0.02, shut);
      l.position.y = 4.85 + 0.86 * (1 - shut);
    });
    this.pupils.forEach((p, i) => (p.position.z = (i ? 1.75 : -1.75) + Math.max(-0.5, Math.min(0.5, -turn * 1.5))));
    // Eyebrows go up when it hurts, and down when it is angry.
    this.brows.forEach((b, i) => {
      b.rotation.x = (i ? 1 : -1) * (this.lean > 0.05 ? -0.35 : 0.22) * awake;
      b.position.y = 6.3 + (this.lean > 0.05 ? 0.35 : 0) + (talking ? Math.sin(time * 5) * 0.08 : 0);
    });
  }
}
