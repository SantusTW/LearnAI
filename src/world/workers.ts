/**
 * The little robots that keep a room alive. They follow fixed ways, wave when the player comes
 * close, and slow down while the guide speaks. Nobody can bump into them or click them.
 * Whoever stops next to one hears a small fact about the topic of the room, if nobody else speaks.
 */
import { BoxGeometry, type BufferGeometry, Group, type Material, Mesh, MeshBasicMaterial, MeshLambertMaterial, PlaneGeometry, type Vector3 } from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { voice, type VoiceId } from '../text/lang.ts';
import type { Game, RoomLike } from './game.ts';
import { painted } from './hall.ts';
import { speechBubble } from './signs.ts';

export type Load = 'book' | 'broom' | 'cart' | 'paper' | 'letter' | 'crate' | 'crates' | 'flask' | 'cog' | 'lantern';
/** Held in the right hand all the time. */
export type Tool = 'hammer';
export interface Stop {
  x: number;
  z: number;
  /** Height above the floor of the room, for ladders and chairs. */
  y?: number;
  /** Stays here for so many seconds. */
  wait?: number;
  /** Looks at this point while staying. Without it, the robot keeps its direction. */
  face?: readonly [number, number];
  doing?: 'read' | 'stamp' | 'sort';
  /** Carried from here on. Null puts it away. */
  load?: Load | null;
}
export interface Job {
  color: string;
  way: readonly Stop[];
  /** Meters per second. */
  speed?: number;
  sits?: boolean;
  tool?: Tool;
}

/** From here the robots see the player, and after a while they greet again. Who looks back hears a fact. */
const SEES = 5.5;
const AGAIN = 14;
const WAVING = 2;
/** Farther away it stops talking to somebody who walks on. */
const LEFT = 11;
/** So long nobody has to have spoken before, and so long it is quiet after a fact. */
const QUIET = 2.2;
const REST = 9;
/** From here the speech bubbles can be seen. */
const BUBBLE = 15;
/** The player can walk through a robot's way: it steps aside. */
const ASIDE = 0.95;
/** A bit smaller than the player, so that nobody hides behind them. */
export const SIZE = 1.22;
/** Robots farther away than this are not drawn. */
const FAR = 46;

const shape = (...boxes: (readonly [number, number, number, number, number, number, string])[]): BufferGeometry =>
  mergeGeometries(boxes.map(([x, y, z, w, h, d, color]) => painted(new BoxGeometry(w, h, d).translate(x, y, z), color)));

const COPPER = '#d99f5e';
const DARK = '#26303a';
const WHITE = '#fffaf0';
const STEEL = '#55616f';
let shapes: ReturnType<typeof makeShapes> | undefined;
function makeShapes() {
  return {
    // The face from the profile picture: two big eyes, and word pillars for a mouth.
    head: shape(
      [0, 0.24, 0, 0.66, 0.48, 0.5, COPPER],
      [-0.16, 0.31, 0.255, 0.2, 0.2, 0.02, WHITE], [0.16, 0.31, 0.255, 0.2, 0.2, 0.02, WHITE],
      [-0.145, 0.3, 0.268, 0.1, 0.13, 0.02, DARK], [0.175, 0.3, 0.268, 0.1, 0.13, 0.02, DARK],
      [0, 0.105, 0.255, 0.38, 0.1, 0.02, DARK],
      [-0.11, 0.09, 0.268, 0.06, 0.05, 0.02, '#f6cf62'], [0, 0.1, 0.268, 0.06, 0.075, 0.02, '#e4805a'], [0.11, 0.085, 0.268, 0.06, 0.04, 0.02, '#f6cf62'],
      [-0.36, 0.24, 0, 0.06, 0.16, 0.16, STEEL], [0.36, 0.24, 0, 0.06, 0.16, 0.16, STEEL],
      [0, 0.55, 0, 0.05, 0.14, 0.05, STEEL], [0, 0.68, 0, 0.15, 0.15, 0.15, '#f6cf62'],
    ),
    arm: shape([0, -0.13, 0, 0.12, 0.3, 0.14, STEEL], [0, -0.31, 0, 0.15, 0.1, 0.17, COPPER]),
    leg: shape([0, -0.11, 0, 0.15, 0.22, 0.18, STEEL], [0, -0.24, 0.04, 0.18, 0.08, 0.28, DARK]),
    book: shape([0, 0, 0, 0.42, 0.06, 0.32, '#b9532f'], [0, 0.05, 0, 0.38, 0.06, 0.28, WHITE], [0, 0.1, 0, 0.42, 0.04, 0.32, '#b9532f']),
    open: shape([-0.12, 0.02, 0, 0.24, 0.04, 0.3, '#3d8a84'], [0.12, 0.02, 0, 0.24, 0.04, 0.3, '#3d8a84'], [-0.115, 0.05, 0, 0.21, 0.03, 0.27, WHITE], [0.115, 0.05, 0, 0.21, 0.03, 0.27, WHITE]),
    broom: shape([0, 0.1, 0, 0.05, 1.05, 0.05, '#b48450'], [0, -0.48, 0, 0.46, 0.18, 0.16, '#edc35a']),
    cart: shape(
      [0, 0.34, 0, 0.66, 0.06, 1, '#b48450'], [0, 0.78, 0, 0.66, 0.06, 1, '#b48450'],
      ...[-0.3, 0.3].flatMap((x) => [-0.46, 0.46].map((z) => [x, 0.5, z, 0.06, 0.76, 0.06, STEEL] as const)),
      ...[-0.27, 0.27].flatMap((x) => [-0.38, 0.38].map((z) => [x, 0.07, z, 0.08, 0.14, 0.14, DARK] as const)),
      ...['#6d9159', '#b9532f', '#4a5f94', '#c99433', '#a583b5', '#3d8a84'].map((c, i) => [(i % 2) * 0.05 - 0.02, 0.97 - (i % 3) * 0.02, -0.38 + i * 0.145, 0.34, 0.34 - (i % 3) * 0.04, 0.11, c] as const),
      ...['#d0714f', '#4e9fb0', '#8aa95c', '#e6b657'].map((c, i) => [0.02, 0.51, -0.32 + i * 0.17, 0.34, 0.28, 0.13, c] as const),
    ),
    paper: shape([0, 0, 0, 0.52, 0.03, 0.68, WHITE], ...[-0.2, -0.08, 0.04, 0.16].map((z) => [0, 0.018, z, 0.38, 0.02, 0.05, '#8b95a1'] as const)),
    // A cube of type with an A on it.
    letter: shape([0, 0.1, 0, 0.5, 0.5, 0.44, '#f3e8d2'], ...[-1, 1].flatMap((s) => [[-0.11, 0.09, s * 0.225, 0.06, 0.3, 0.02, DARK], [0.11, 0.09, s * 0.225, 0.06, 0.3, 0.02, DARK], [0, 0.22, s * 0.225, 0.2, 0.06, 0.02, DARK], [0, 0.07, s * 0.225, 0.2, 0.05, 0.02, DARK]] as const)),
    crate: shape([0, 0.1, 0, 0.56, 0.44, 0.46, '#c9a06a'], [0, 0.1, 0, 0.1, 0.46, 0.48, '#a87e4b'], [0.17, 0.14, 0.232, 0.14, 0.12, 0.02, WHITE]),
    flask: shape([0, -0.02, 0, 0.3, 0.16, 0.3, '#57b7a8'], [0, 0.1, 0, 0.2, 0.1, 0.2, '#57b7a8'], [0, 0.24, 0, 0.1, 0.2, 0.1, '#dff1ee'], [0, 0.35, 0, 0.14, 0.03, 0.14, '#dff1ee']),
    cog: shape(...[0, 1, 2, 3].map((i) => [0, 0.16, 0, i % 2 ? 0.34 : 0.64, i % 2 ? 0.64 : 0.34, 0.1, '#edc35a'] as const).slice(0, 2), [0, 0.16, 0, 0.5, 0.5, 0.13, '#dfb248'], [0, 0.16, 0, 0.16, 0.16, 0.16, STEEL]),
    lantern: shape([0, 0.02, 0, 0.2, 0.26, 0.2, '#ffe9a8'], [0, 0.18, 0, 0.26, 0.06, 0.26, STEEL], [0, -0.13, 0, 0.26, 0.05, 0.26, STEEL], [0, 0.25, 0, 0.05, 0.1, 0.05, STEEL]),
    crates: shape(
      [0, 0.16, 0.1, 0.9, 0.1, 1.2, '#b48450'], [0, 0.55, -0.48, 0.8, 0.8, 0.07, STEEL],
      [-0.2, 0.43, 0.3, 0.46, 0.44, 0.5, '#c9a06a'], [0.24, 0.39, 0.34, 0.38, 0.36, 0.42, '#4a9c95'], [-0.16, 0.41, -0.18, 0.5, 0.4, 0.42, '#d8b684'], [0.25, 0.43, -0.16, 0.34, 0.44, 0.44, '#c9a06a'], [-0.02, 0.84, 0.1, 0.5, 0.38, 0.46, '#d0714f'],
      ...[-0.36, 0.36].flatMap((x) => [-0.36, 0.56].map((z) => [x, 0.06, z, 0.1, 0.13, 0.16, DARK] as const)),
    ),
    hammer: shape([0, -0.33, 0.16, 0.06, 0.06, 0.6, '#b48450'], [0, -0.33, 0.46, 0.14, 0.34, 0.16, STEEL]),
  };
}
const bodyShape = (color: string) => shape([0, 0.48, 0, 0.5, 0.42, 0.36, color], [0, 0.5, 0.185, 0.2, 0.14, 0.02, '#f6cf62'], [0, 0.7, 0, 0.24, 0.04, 0.24, STEEL]);
/** A whole robot without its arms in one piece, for crowds. */
export function fullShape(color: string, sits: boolean): BufferGeometry {
  shapes ??= makeShapes();
  const legs = [-0.13, 0.13].map((x) => (sits ? shapes!.leg.clone().rotateX(-1.45) : shapes!.leg.clone()).translate(x, 0.28, 0));
  return mergeGeometries([bodyShape(color), shapes.head.clone().translate(0, 0.72, 0), ...legs]);
}
export const armShape = (): BufferGeometry => (shapes ??= makeShapes()).arm;

class Worker {
  readonly group = new Group();
  /** Where it is without stepping aside. */
  private readonly at = { x: 0, y: 0, z: 0 };
  private readonly head: Mesh;
  private readonly arms: Mesh[];
  private readonly legs: Mesh[];
  private readonly loads: Record<Load | 'open', Mesh>;
  private readonly job: Job;
  private next = 1;
  private waiting = 0;
  private load: Load | null = null;
  private yaw = 0;
  private stride = 0;
  private walks = 0;
  private greeting = 0;
  private rested: number;
  private readonly seed: number;
  /** It stands still and talks to the player, for so many seconds already. */
  telling: number | null = null;
  readonly bubble = speechBubble(0.5);

  constructor(job: Job, seed: number, material: Material, shadow: Mesh) {
    shapes ??= makeShapes();
    this.group.scale.setScalar(SIZE);
    this.job = job;
    this.seed = seed;
    this.rested = seed % 3;
    const part = (g: BufferGeometry, x: number, y: number) => {
      const m = new Mesh(g, material);
      m.position.set(x, y, 0);
      this.group.add(m);
      return m;
    };
    part(bodyShape(job.color), 0, 0);
    this.head = part(shapes.head, 0, 0.72);
    this.arms = [-1, 1].map((s) => part(shapes!.arm, s * 0.33, 0.64));
    this.legs = [-1, 1].map((s) => part(shapes!.leg, s * 0.13, 0.28));
    const carried = (g: BufferGeometry, x: number, y: number, z: number) => {
      const m = part(g, x, y);
      m.position.z = z;
      m.visible = false;
      return m;
    };
    this.loads = {
      book: carried(shapes.book, 0, 0.5, 0.36), open: carried(shapes.open, 0, 0.52, 0.36), broom: carried(shapes.broom, 0.1, 0.57, 0.42), cart: carried(shapes.cart, 0, 0, 0.95), crates: carried(shapes.crates, 0, 0, 0.95),
      paper: carried(shapes.paper, 0, 0.5, 0.46), letter: carried(shapes.letter, 0, 0.5, 0.42), crate: carried(shapes.crate, 0, 0.5, 0.42), flask: carried(shapes.flask, 0, 0.56, 0.36), cog: carried(shapes.cog, 0, 0.5, 0.36), lantern: carried(shapes.lantern, 0.28, 0.45, 0.4),
    };
    if (job.tool) this.arms[1]!.add(new Mesh(shapes[job.tool], material));
    this.loads.open.rotation.x = 0.5;
    this.loads.broom.rotation.x = -0.28;
    if (!job.sits) this.group.add(shadow.clone());
    this.bubble.visible = false;
    this.group.add(this.bubble);
    const s = job.way[0]!;
    Object.assign(this.at, { x: s.x, y: s.y ?? 0, z: s.z });
    this.yaw = s.face ? Math.atan2(s.face[0] - s.x, s.face[1] - s.z) : 0;
    this.arrive(0);
  }

  private arrive(i: number): void {
    const s = this.job.way[i]!;
    this.waiting = s.wait ?? 0;
    if (s.load !== undefined) this.load = s.load;
    this.next = (i + 1) % this.job.way.length;
  }

  /** `pace` is 0 for a robot that stays where it is. Returns true in the moment it starts to wave. */
  update(dt: number, time: number, pace: number, me: { x: number; y: number; z: number }, floor: number): boolean {
    const { job, at } = this;
    const here = job.way[(this.next + job.way.length - 1) % job.way.length]!;
    const dx = me.x - at.x;
    const dz = me.z - at.z;
    const far = Math.hypot(dx, dz, (me.y - floor - at.y) * 0.5);
    this.rested += dt;
    let waves = false;
    if (this.telling !== null) {
      this.telling += dt;
      this.greeting = 0.4;
      this.rested = 0;
    } else if (this.greeting > 0) this.greeting -= dt;
    else if (far < SEES && this.rested > AGAIN) {
      this.greeting = WAVING;
      this.rested = 0;
      waves = true;
    }

    // Moving on, unless it waves or has something to do here.
    let want = this.yaw;
    let moved = 0;
    let climbs = false;
    if (this.greeting <= 0 && job.way.length > 1) {
      if (this.waiting > 0) {
        this.waiting -= dt * Math.max(pace, 0.3);
        if (here.face) want = Math.atan2(here.face[0] - at.x, here.face[1] - at.z);
      } else {
        const to = job.way[this.next]!;
        const [tx, ty, tz] = [to.x - at.x, (to.y ?? 0) - at.y, to.z - at.z];
        const left = Math.hypot(tx, ty, tz);
        climbs = Math.abs(ty) > 0.05 && Math.hypot(tx, tz) < 0.6;
        moved = Math.min(left, (job.speed ?? 1.1) * (climbs ? 0.7 : 1) * pace * dt);
        if (left < 0.02) this.arrive(this.next);
        else {
          at.x += (tx / left) * moved;
          at.y += (ty / left) * moved;
          at.z += (tz / left) * moved;
        }
        if (climbs) want = to.face ? Math.atan2(to.face[0] - at.x, to.face[1] - at.z) : here.face ? Math.atan2(here.face[0] - at.x, here.face[1] - at.z) : want;
        else if (Math.hypot(tx, tz) > 0.05) want = Math.atan2(tx, tz);
      }
    } else if (here.face) want = Math.atan2(here.face[0] - at.x, here.face[1] - at.z);
    const greets = this.greeting > 0;
    const high = at.y > 0.3;
    const pushes = this.load === 'cart' || this.load === 'crates';
    if (greets && !high && !pushes) want = Math.atan2(dx, dz);
    this.yaw += turnTo(this.yaw, want) * Math.min(1, dt * 7);
    this.walks += ((moved > 0 ? 1 : 0) - this.walks) * Math.min(1, dt * 9);
    this.stride += moved * (climbs ? 9 : 7.5);

    // Where it is drawn: a little aside if the player stands right there.
    let [px, pz] = [at.x, at.z];
    const close = Math.hypot(dx, dz);
    if (close < ASIDE && !job.sits && Math.abs(me.y - floor - at.y) < 1.8) {
      const push = (ASIDE - close) / Math.max(close, 0.05);
      px -= dx * push;
      pz -= dz * push;
    }
    const swing = Math.sin(this.stride) * this.walks;
    this.group.position.set(px, floor + at.y + Math.abs(Math.cos(this.stride)) * 0.03 * this.walks, pz);
    this.group.rotation.y = this.yaw;

    // Only the beginning of a fact is waved at.
    const arm = greets && (this.telling ?? 0) < WAVING;
    this.bubble.position.y = 1.86 + (this.telling !== null ? Math.abs(Math.sin(time * 5)) * 0.07 : pace && Math.sin(time * 2 + this.seed) * 0.02);

    // Legs, arms and head.
    const busy = greets ? null : this.waiting > 0 ? here.doing : null;
    const reads = here.doing === 'read' && this.waiting > 0;
    this.legs.forEach((l, i) => (l.rotation.x = job.sits ? -1.45 : (i ? 1 : -1) * swing * 0.75));
    const hold = pushes ? -1.25 : this.load === 'broom' ? -0.85 : this.load || reads ? -1.05 : 0;
    const breath = Math.sin(time * 1.7 + this.seed) * 0.03;
    this.arms.forEach((a, i) => {
      const s = i ? 1 : -1;
      a.rotation.z = 0;
      // A waving arm reaches past the big head, otherwise nobody sees it.
      a.scale.y = arm && i ? 1.55 : 1;
      a.rotation.x = hold || -s * swing * 0.7 + breath;
      if (climbs) a.rotation.x = -2.5 + s * Math.sin(this.stride) * 0.45;
      if (this.load === 'broom') a.rotation.x += Math.sin(time * 4.2 * Math.max(pace, 0.35)) * 0.16;
      if (busy === 'stamp' && i) a.rotation.x = -1.2 - Math.max(0, Math.sin(time * 3.1 + this.seed)) * 0.9;
      if (busy === 'sort') a.rotation.x = -1.7 + Math.sin(time * 3.4 + i * 2) * 0.35;
      if (this.telling !== null && !arm && !hold) a.rotation.x = -0.5 + Math.sin(time * 3.2 + i * 2.1) * 0.35;
      if (arm && i) {
        a.rotation.x = 0;
        a.rotation.z = 2.4 + Math.sin(time * 11) * 0.34;
      }
    });
    const look = greets || far < SEES * 0.8 ? clamp(turnTo(this.yaw, Math.atan2(dx, dz)), 1.1) : busy === 'sort' ? Math.sin(time * 0.9) * 0.25 : 0;
    this.head.rotation.y += (look - this.head.rotation.y) * Math.min(1, dt * 6);
    this.head.rotation.x += ((reads && !greets ? 0.32 + Math.sin(time * 0.8 + this.seed) * 0.05 : 0) - this.head.rotation.x) * Math.min(1, dt * 5);
    for (const [name, mesh] of Object.entries(this.loads)) mesh.visible = name === (reads ? 'open' : this.load);
    if (this.load === 'broom') this.loads.broom.rotation.z = Math.sin(time * 4.2 * Math.max(pace, 0.35)) * 0.16;
    return waves;
  }
}

const clamp = (v: number, most: number) => Math.min(most, Math.max(-most, v));
/** The short way around from one direction to another. */
const turnTo = (from: number, to: number) => Math.atan2(Math.sin(to - from), Math.cos(to - from));

/** All robots of one room. */
export class Crew {
  readonly workers: Worker[];
  readonly jobs: readonly Job[];
  /** What the heights of the jobs count from. */
  readonly floor: number;
  /** When the robots should keep their facts to themselves. */
  hushed: () => boolean = () => false;
  /** What they know and have not told yet. */
  readonly facts: VoiceId[];
  private readonly game: Game;
  private readonly room: RoomLike;
  private pace = 1;
  private teller: Worker | null = null;
  private rest = 0;

  constructor(game: Game, room: RoomLike, floor: number, jobs: readonly Job[]) {
    this.game = game;
    this.room = room;
    this.facts = jobs.length ? (Object.keys(voice) as VoiceId[]).filter((id) => id.startsWith(`${room.id}.bot.`)) : [];
    this.jobs = jobs;
    this.floor = floor;
    const material = new MeshLambertMaterial({ vertexColors: true });
    const shadow = new Mesh(new PlaneGeometry(0.85, 0.7).rotateX(-Math.PI / 2).translate(0, 0.012, 0), new MeshBasicMaterial({ color: '#1d1a22', transparent: true, opacity: 0.24, depthWrite: false }));
    this.workers = jobs.map((j, i) => new Worker(j, i * 1.7 + 0.4, material, shadow));
    for (const w of this.workers) game.stage.scene.add(w.group);
    game.everyFrame.add((dt) => {
      const eye = game.stage.camera.position;
      const visible = eye.x > room.from - FAR && eye.x < room.to + FAR;
      // Calmer while the guide explains something, and no walking for people who want less movement.
      const want = game.lessMovement ? 0 : game.guide.talking ? 0.35 : 1;
      this.pace += (want - this.pace) * Math.min(1, dt * 2);
      for (const w of this.workers) {
        w.group.visible = visible;
        if (!visible) continue;
        const me = game.mode === 'title' ? { x: -99, y: 0, z: 0 } : game.player.at;
        if (w.update(dt, game.time, game.lessMovement ? 0 : this.pace, me, floor) && !game.guide.busy && game.mode === 'play') game.sound.greet();
        w.bubble.visible = game.asking === 0 && !this.hushed() && (this.teller ? this.teller === w : this.facts.length > 0 && w.group.position.distanceTo(me as Vector3) < BUBBLE);
      }
      if (visible && game.mode === 'play') this.chat(dt);
    });
  }

  /** Somebody stands next to a robot and nobody speaks: a good moment for a fact. */
  private chat(dt: number): void {
    const { game, teller } = this;
    const { at, yaw } = game.player;
    const far = (w: Worker) => w.group.position.distanceTo(at);
    if (teller) {
      if (far(teller) > LEFT) game.guide.dismiss();
      return;
    }
    this.rest -= dt;
    if (this.rest > 0 || !this.facts.length || game.asking || game.target || game.guide.quietFor < QUIET || this.hushed() || game.room !== this.room) return;
    const [ahead, side] = [-Math.cos(yaw), -Math.sin(yaw)];
    const seen = (w: Worker) => (w.group.position.x - at.x) * side + (w.group.position.z - at.z) * ahead > 0.4 * far(w);
    const near = this.workers.filter((w) => far(w) < SEES && seen(w)).sort((a, b) => far(a) - far(b))[0];
    if (near) void this.tell(near, this.facts[0]!);
  }
  private async tell(w: Worker, id: VoiceId): Promise<void> {
    const { game } = this;
    this.teller = w;
    w.telling = 0;
    game.sound.greet();
    game.guide.remember(this.room.id, [id]);
    // Without having been heard, it can be told again later.
    if (await game.guide.aside(id)) this.facts.splice(this.facts.indexOf(id), 1);
    w.telling = null;
    this.teller = null;
    this.rest = REST;
  }
}
