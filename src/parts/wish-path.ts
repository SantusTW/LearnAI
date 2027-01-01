/**
 * A path over water. Every row has three stones, and one of them carries: then the whole row turns
 * into a bridge, and the next row comes up. The others sink, and the player gets wet.
 */
import { Group, Mesh, MeshLambertMaterial, PlaneGeometry, type Sprite, Vector3 } from 'three';
import { shuffle } from '../data/claims.ts';
import type { Frame } from '../places/frame.ts';
import type { Game } from '../world/game.ts';
import { floatingSign } from '../world/signs.ts';
import { burst } from './giant.ts';
import { box } from './parts.ts';
import { discard } from './tools.ts';

/** Left corner of each stone. All of them are two blocks wide and deep, with one block between them. */
const LEFT = [-4, -1, 2] as const;
const ROW = 3;
/** The water, seen from where the player stands at the beginning. Both ends belong to it. */
const WATER = { x0: -12, x1: 11, near: -3 } as const;
/** Front corner of a row, counted in blocks. */
const front = (row: number) => -5 - row * ROW;
/** How high the water stands, seen from the floor. It shines a little, or the evening light would turn it into a lawn. */
const SURFACE = -0.84;
const STONE = '#b9bdb8';
const RIGHT = '#8ab866';

export interface Stone {
  /** 0 is the right answer. */
  answer: number;
  /** Middle of its top, in the world. */
  top: Vector3;
  body: Mesh;
  sign: Sprite;
  sunk: boolean;
  /** Which of the three places. */
  place: number;
}

export class WishPath {
  stones: Stone[] = [];
  /** As long as the player can decide. */
  landed: ((s: Stone) => void) | null = null;
  /** How many rows are bridges already. */
  row = 0;
  /** The player fell in without having stood on a stone. */
  onFall: () => void = () => {};
  private readonly game: Game;
  private readonly frame: Frame;
  private readonly far: number;
  private readonly glints: Mesh[] = [];
  private readonly parts = new Group();
  private open = false;
  /** Somebody is being put back on dry land. */
  private wet = false;
  private chose = false;

  constructor(game: Game, frame: Frame, rows: number) {
    this.game = game;
    this.frame = frame;
    this.far = front(rows - 1) - 1;
    frame.group.add(this.parts);
  }

  /** Where the last row ends and the other side begins. */
  get end(): number {
    return this.far;
  }
  private isOver(x: number, z: number): boolean {
    const [a, b] = this.frame.inside(x, z);
    return a >= WATER.x0 && a <= WATER.x1 + 1 && b <= WATER.near + 1 && b >= this.far;
  }

  /** The floor goes down, and water comes in. */
  async flood(): Promise<void> {
    const { game, frame, far } = this;
    const { at } = game.player;
    // Nobody falls in before the game has begun.
    if (this.isOver(at.x, at.z)) this.putBack();
    game.sound.rumble(1.8);
    const long = WATER.near + 1 - far;
    const water = new Mesh(
      new PlaneGeometry(WATER.x1 + 1 - WATER.x0, long).rotateX(-Math.PI / 2).translate(0, 0, -long / 2),
      new MeshLambertMaterial({ color: '#3f9cc4', emissive: '#1f6f96', emissiveIntensity: 0.75 }),
    );
    water.position.set((WATER.x0 + WATER.x1 + 1) / 2, SURFACE, WATER.near + 1);
    this.parts.add(water);
    for (let z = WATER.near; z >= far; z--) {
      water.scale.z = (WATER.near + 1 - z) / long;
      frame.fill(WATER.x0, -1, z, WATER.x1, -1, z, null);
      frame.fill(WATER.x0, -2, z, WATER.x1, -2, z, 'h1');
      if (z % 2) game.sound.splash(0.25);
      await game.wait(0.07);
    }
    for (let i = 0; i < 22; i++) {
      const g = box(0.9 + (i % 3) * 0.5, 0.02, 0.09, '#c9eef8', 0.6);
      g.castShadow = false;
      this.glints.push(g);
      this.parts.add(g);
    }
    this.open = true;
  }
  /** And back again: the floor is a floor. */
  async dry(): Promise<void> {
    const { game, frame, far } = this;
    this.open = false;
    this.landed = null;
    game.sound.rumble(1.4);
    for (const s of this.stones.splice(0)) discard(s.sign);
    for (let z = far; z <= WATER.near; z++) {
      frame.fill(WATER.x0, -2, z, WATER.x1, -2, z, 'soil');
      frame.fill(WATER.x0, -1, z, WATER.x1, -1, z, 'parquet');
      const { at } = game.player;
      if (this.isOver(at.x, at.z) && at.y < frame.floor) at.y = frame.floor;
      await game.wait(0.04);
    }
    discard(this.parts);
  }

  /** The next row comes up, with the answers mixed. Resolves with the stone the player lands on. */
  async offer(answers: readonly string[]): Promise<Stone> {
    const { game, frame, row } = this;
    const z = front(row);
    this.stones = shuffle(answers.map((_, i) => i), Math.random).map((answer, place): Stone => {
      const x = LEFT[place]! + 1;
      const body = box(1.96, 0.9, 1.96, STONE);
      body.position.set(x, -2, z + 1);
      this.parts.add(body);
      // Below the eyes, so that he and his wish can still be seen over it.
      const sign = floatingSign(answers[answer]!, 1.1, { back: '#fbf4e6', max: 0.32, weight: 700 }, 130, 2.85);
      sign.position.copy(frame.point(x, 0.78, z - 0.1));
      sign.visible = false;
      game.stage.scene.add(sign);
      return { answer, body, sign, place, sunk: false, top: frame.point(x, 0, z + 1) };
    });
    for (const s of this.stones) {
      game.sound.splash(0.3);
      await game.tween(0.34, (k) => (s.body.position.y = -2 + 1.55 * k));
      game.sound.pillar(0.35, 0);
      frame.fill(LEFT[s.place]!, -1, z, LEFT[s.place]! + 1, -1, z + 1, 'barrier');
      s.sign.visible = true;
    }
    return this.choose();
  }
  /** Waits for the next landing, for instance after a wrong one. */
  choose(): Promise<Stone> {
    return new Promise((ok) => (this.landed = ok));
  }
  /** Every answer is read, and lights up while it is. Stops when the player has decided. */
  async readOut(first: () => Promise<void>, say: (answer: number) => Promise<void>): Promise<void> {
    const mine = this.stones;
    const free = () => this.stones === mine && this.landed !== null;
    await first();
    for (const s of mine) {
      if (!free()) return;
      if (s.sunk) continue;
      const [w, h] = [s.sign.scale.x, s.sign.scale.y];
      const grow = (k: number) => s.sign.scale.set(w * (1 + 0.1 * k), h * (1 + 0.1 * k), 1);
      void this.game.tween(0.2, grow);
      await say(s.answer);
      grow(0);
    }
  }

  /** It carries: the stones of this row become a bridge. */
  async bridge(s: Stone): Promise<void> {
    const { game, frame } = this;
    const z = front(this.row);
    for (const o of this.stones) discard(o.sign);
    (s.body.material as { color?: { set: (c: string) => void } }).color?.set(RIGHT);
    for (const o of this.stones) if (o.sunk) void game.tween(0.4, (k) => (o.body.position.y = -2.4 + 1.95 * k));
    const planks = [-1.5, 1.5].map((x) => {
      const p = box(1.1, 0.16, 1.7, '#c99a63');
      p.position.set(x, -0.09, z + 1);
      this.parts.add(p);
      return p;
    });
    game.sound.plank(3);
    await game.tween(0.4, (k) => planks.forEach((p) => p.scale.set(Math.max(0.01, k), 1, 1)));
    game.sound.plank(6);
    frame.fill(LEFT[0], -1, z, LEFT[2] + 1, -1, z + 1, 'barrier');
    for (const x of [-2, 1]) frame.fill(x, -1, z, x, -1, z + 1, 'boards');
    this.row++;
  }
  /** It does not carry. Whoever stands on it goes down as well. */
  async sink(s: Stone): Promise<void> {
    const { game, frame } = this;
    const z = front(this.row);
    s.sunk = true;
    s.sign.visible = false;
    game.sound.clang();
    await game.tween(0.35, (k) => (s.body.rotation.z = Math.sin(k * Math.PI * 5) * 0.06));
    frame.fill(LEFT[s.place]!, -1, z, LEFT[s.place]! + 1, -1, z + 1, null);
    s.body.rotation.z = 0;
    await game.tween(0.5, (k) => (s.body.position.y = -0.45 - 1.95 * k), (k) => k * k);
  }

  /** Back to the last place that is dry. */
  private putBack(): void {
    const { game, frame, row } = this;
    const { player } = game;
    const [side] = frame.inside(player.at.x, player.at.z);
    const [x, z] = frame.at(Math.max(-3.5, Math.min(3.5, side)), row ? front(row - 1) + 1 : -0.6);
    player.put(x, frame.floor, z, player.yaw, player.pitch);
    game.ui.blink();
  }

  /** Runs with every frame. */
  update(time: number): void {
    const { game, frame } = this;
    const { player } = game;
    if (!this.open) return;
    this.glints.forEach((g, i) => {
      const k = (time * 0.07 * (1 + (i % 4) * 0.2) + i * 0.137) % 1;
      g.position.set(WATER.x0 + 1 + ((i * 7.3) % 22), SURFACE + 0.02, WATER.near - k * (WATER.near - this.far));
      g.scale.x = Math.sin(k * Math.PI) + 0.01;
    });
    for (const s of this.stones) if (!s.sunk && this.landed) s.body.position.y = -0.45 + Math.sin(time * 2 + s.place * 2) * 0.02;
    if (!this.isOver(player.at.x, player.at.z)) return;
    if (player.at.y < frame.floor - 0.55) {
      if (this.wet) return;
      this.wet = true;
      game.sound.splash(1);
      void burst(game, player.at.clone().setY(frame.floor - 0.8), '#bfe6ee', 18, 0.28, frame.floor - 1);
      const alone = !this.chose;
      void game.wait(0.28).then(() => {
        this.putBack();
        this.wet = false;
        this.chose = false;
        if (alone) this.onFall();
      });
      return;
    }
    if (!this.landed || !player.onGround || player.at.y > frame.floor + 0.1) return;
    const [a, b] = frame.inside(player.at.x, player.at.z);
    const z = front(this.row);
    // The edge of a shoe is enough to stand on a stone.
    const s = b < z + 2.3 && b > z - 0.3 ? this.stones.find((o) => !o.sunk && Math.abs(a - LEFT[o.place]! - 1) < 1.35) : undefined;
    if (!s) return;
    const { landed } = this;
    this.landed = null;
    this.chose = s.answer !== 0;
    game.sound.thump();
    landed(s);
  }
}
