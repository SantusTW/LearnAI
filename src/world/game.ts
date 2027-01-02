/** Ties world, player, interface and rooms together. */
import type { Scenery, World } from '../worlds/world.ts';
import { Box3, BoxGeometry, EdgesGeometry, Group, LineBasicMaterial, LineSegments, type Object3D, Sprite, Vector3, type WebGLRenderer } from 'three';
import { BrainClient } from '../ai/client.ts';
import { loadSave, store } from '../save.ts';
import { addressIn, type Lang, text, voice, type VoiceId } from '../text/lang.ts';
import { reasonsKnown, wordsKnown } from '../data/expert-words.ts';
import { addressOf, CHAPTERS, type Chapter, throughWith } from '../chapters.ts';
import { testing } from '../testing.ts';
import { Guide } from '../ui/guide.ts';
import { type Ground, type Place, Sound } from '../ui/sound.ts';
import { type Card, Ui } from '../ui/ui.ts';
import { blockId } from './blocks.ts';
import { Grid } from './grid.ts';
import { BlockMeshes } from './mesher.ts';
import { Player } from './player.ts';
import { Stage } from './stage.ts';

/** Something the player can look at and click. */
export interface Thing {
  name: string;
  box: Box3;
  /** What a click would do right now, or null if nothing. */
  hint: () => string | null;
  use: () => void;
  solid?: boolean;
  reach?: number;
  /** Floats in front of everything: no frame, and nothing can hide it. */
  floating?: boolean;
  /** Own way to check whether the crosshair is on it. Returns the distance or Infinity. */
  hit?: () => number;
  /** The crosshair moved onto it or away from it. */
  over?: (on: boolean) => void;
}
export interface Item {
  kind: string;
  id: string;
  name: string;
  object: Object3D;
  /** Size in the hand. Small enough not to hide the world. */
  size: number;
  read?: () => { name: string; lines: string[] };
  putBack: () => void;
}
export interface RoomLike {
  readonly id: string;
  readonly name: string;
  readonly card: Card | null;
  /** x range that belongs to this room. */
  readonly from: number;
  readonly to: number;
  /** For rooms that lie in all directions: whether this place belongs to it. */
  holds?(x: number, z: number): boolean;
  /** Only the way between the rooms: nothing to finish, and not in the menu. */
  readonly passage?: boolean;
  /** Nobody gets in here yet, so the menu does not show it. */
  readonly closed?: boolean;
  readonly spawn: { x: number; y: number; z: number; yaw: number; pitch?: number };
  readonly goal: { text: string; step: number; steps: number };
  /** Decides what can be heard in the background. */
  readonly around: Place;
  /** The bridge to the next room, and the height of its floor. */
  readonly bridge: readonly [number, number] | null;
  readonly bridgeFloor: number;
  done: boolean;
  update(dt: number): void;
  /** The player walked in. */
  enter(): void;
  /** The player is somewhere else now. */
  leave?(): void;
  /** Build the way to the next room. */
  openWay(instantly: boolean): void;
}

/** How the player comes into the next world: after the whole ride with the experts, or after a short one. */
export type Arrival = 'whole' | 'short';
/** Whether the player still sits in the train, has gone for a walk, or has given up the ride. */
export type Wanted = 'yes' | 'later' | 'no';

type Mode = 'title' | 'play' | 'layer';
interface Tween {
  t: number;
  length: number;
  run: (k: number) => void;
  end: () => void;
}
export const smooth = (k: number) => k * k * (3 - 2 * k);
export const bounce = (k: number) => 1 + 2.2 * (k - 1) ** 3 + 1.2 * (k - 1) ** 2;

const REACH = 7;
/** Meters per footstep. */
const STRIDE = 2.05;
const GRASSY = new Set([blockId('grass'), blockId('soil'), blockId('hedge'), blockId('leafy')]);
const WOODEN = new Set([blockId('plank'), blockId('parquet'), blockId('walnut'), blockId('carpet'), blockId('velvet'), blockId('boards')]);
const SANDY = new Set((['path', 'snow'] as const).map(blockId));
const SOFT = new Set((['carpet', 'velvet'] as const).map(blockId));

export class Game {
  readonly grid: Grid;
  readonly chapter: Chapter;
  private readonly world: World;
  readonly stage: Stage;
  readonly ui: Ui;
  readonly sound: Sound;
  readonly brains = new BrainClient();
  readonly guide: Guide;
  /** The train goes to another world. Tells whether it got there: if so, this one is over. Set by begin.ts. */
  onward: (chapter: number, ride: Arrival, wanted: () => Wanted) => Promise<boolean> = () => Promise.resolve(false);
  /** What else has to stop when this world ends. */
  readonly atEnd = new Set<() => void>();
  /** Small jobs that run with every frame. */
  readonly everyFrame = new Set<(dt: number) => void>();
  readonly player: Player;
  readonly things = new Set<Thing>();
  readonly rooms: RoomLike[] = [];
  readonly save = loadSave();
  held: Item | null = null;
  target: Thing | null = null;
  time = 0;
  mode: Mode = 'title';
  /** What surrounds all rooms, and how to hide it. */
  readonly scenery: Scenery;
  readonly land = new Group();
  /** A setting of the computer, for people who get dizzy or distracted. */
  readonly lessMovement = matchMedia('(prefers-reduced-motion: reduce)').matches;
  /** Tests let animations and pauses run faster. */
  hurry = 1;
  /** Through a telescope, the head has to turn more slowly. */
  steady = 1;
  /** Questions that are open. Name tags would stand in their way. */
  asking = 0;

  private readonly blocks: BlockMeshes;
  private readonly tweens = new Set<Tween>();
  private readonly keys = new Set<string>();
  private readonly frame: LineSegments;
  private readonly canvas: HTMLCanvasElement;
  private inRoom: RoomLike | null = null;
  private walked = 0;
  private dragging = false;
  private dragged = 0;
  private last = 0;
  private readonly over = new AbortController();
  private readonly eye = new Vector3();
  private readonly dir = new Vector3();

  /** `before` is what the train brings along from the world before. */
  constructor(canvas: HTMLCanvasElement, ui: HTMLElement, chapter: Chapter, world: World, before?: { renderer: WebGLRenderer; sound: Sound }) {
    this.canvas = canvas;
    this.chapter = chapter;
    this.world = world;
    this.grid = new Grid(...world.size);
    this.sound = before?.sound ?? new Sound();
    this.stage = new Stage(canvas, world.look, before?.renderer);
    this.scenery = world.scenery(this.land, this.lessMovement);
    this.stage.scene.add(this.land);
    this.ui = new Ui(ui);
    this.guide = new Guide(this.sound, (s, who) => this.ui.caption(s, who ? text.speakers[who] : ''));
    this.blocks = new BlockMeshes(this.grid);
    this.player = new Player(this.grid, () => this.solidBoxes());
    this.frame = new LineSegments(new EdgesGeometry(new BoxGeometry(1, 1, 1)), new LineBasicMaterial({ color: '#ffffff' }));
    this.frame.visible = false;
    this.stage.scene.add(this.blocks.group, this.frame, this.stage.camera);
    this.applySettings();
    this.listen();
  }

  private *solidBoxes(): Generator<Box3> {
    for (const t of this.things) if (t.solid) yield t.box;
  }

  // --- time ----------------------------------------------------------------

  /** Change something over time. Resolves at the end. */
  tween(length: number, run: (k: number) => void, ease = smooth): Promise<void> {
    return new Promise((end) => this.tweens.add({ t: 0, length, run: (k) => run(ease(k)), end }));
  }
  wait(seconds: number): Promise<void> {
    return this.tween(seconds, () => {});
  }

  start(): void {
    this.last = performance.now();
    const loop = (now: number) => {
      if (this.over.signal.aborted) return;
      requestAnimationFrame(loop);
      const dt = Math.min(0.1, (now - this.last) / 1000);
      this.last = now;
      this.update(dt);
    };
    requestAnimationFrame(loop);
  }

  /**
   * The train has left. Nothing of this world may go on: no drawing, no keys, and no lesson that still
   * waits for something. It would write its old progress over the new one.
   */
  end(): void {
    this.over.abort();
    this.guide.end();
    this.brains.end();
    for (const stop of this.atEnd) stop();
    for (const all of [this.tweens, this.everyFrame, this.things]) all.clear();
    this.stage.end();
  }

  private update(dt: number): void {
    this.time += dt;
    for (const t of this.tweens) {
      t.t += dt * this.hurry;
      t.run(Math.min(1, t.t / t.length));
      if (t.t >= t.length) {
        this.tweens.delete(t);
        t.end();
      }
    }
    if (this.tweens.size) this.stage.shadowsChanged();
    if (this.mode === 'play') {
      this.walk(dt);
      this.guide.update(dt);
      this.sound.live(dt, this.room.around, this.guide.busy);
    }
    const room = this.room;
    if (this.mode === 'play' && room !== this.inRoom) {
      this.inRoom?.leave?.();
      this.inRoom = room;
      // On the way between two places, everybody may finish their sentence.
      if (!room.passage) this.guide.hush();
      room.enter();
    }
    this.stage.mood(0, 0);
    this.ui.meterWanted = false;
    room.update(dt);
    if (!this.ui.meterWanted) this.ui.meter(null);
    const { goal } = room;
    this.ui.goal({ room: room.name, ...goal, done: room.done || goal.step > goal.steps });

    const cam = this.stage.camera;
    if (this.mode === 'title') {
      const a = this.time * 0.03;
      const { at, to } = this.world.view;
      cam.position.set(at[0] - Math.sin(a) * 3, at[1], at[2]);
      cam.lookAt(...to);
    } else {
      this.player.eye(cam.position);
      cam.rotation.set(this.player.pitch, this.player.yaw, 0, 'YXZ');
    }
    for (const f of this.everyFrame) f(dt);
    this.scenery.update(dt, this.stage.dim);
    cam.updateMatrixWorld();
    this.aim();
    if (this.blocks.update()) this.stage.shadowsChanged();
    this.stage.draw(dt);
  }

  private walk(dt: number): void {
    const k = this.keys;
    const has = (...c: string[]) => c.some((x) => k.has(x));
    // The arrow keys can do everything the mouse and WASD do together.
    this.player.look((Number(has('ArrowRight')) - Number(has('ArrowLeft'))) * dt * 2, 0);
    const { at, speed } = this.player;
    const flying = !this.player.onGround;
    const fall = speed.y;
    const [x, z] = [at.x, at.z];
    const jump = has('Space') && this.player.onGround;
    this.player.update(dt, {
      forward: Number(has('KeyW', 'ArrowUp')) - Number(has('KeyS', 'ArrowDown')),
      right: Number(has('KeyD')) - Number(has('KeyA')),
      jump: has('Space'),
      run: has('ShiftLeft', 'ShiftRight'),
    });
    this.footsteps(Math.hypot(at.x - x, at.z - z), jump, flying && this.player.onGround && fall < -5);
    if (at.y < 2) this.goTo(this.room);
  }

  private footsteps(moved: number, jumped: boolean, landed: boolean): void {
    if (jumped) this.sound.jump(this.ground());
    else if (landed) this.sound.land(this.ground());
    if (!this.player.onGround) return;
    this.walked += moved;
    const run = this.keys.has('ShiftLeft') || this.keys.has('ShiftRight');
    if (this.walked > STRIDE * (run ? 1.35 : 1)) {
      this.walked %= STRIDE;
      this.sound.step(this.ground(), (run ? 1.25 : 1) * (this.soft ? 0.45 : 1), 0, this.soft ? 0.85 : 1);
    }
  }
  /** What the player walks on. At an edge, half a foot in the air, it stays what it was. */
  ground(): Ground {
    const { x, y, z } = this.player.at;
    const id = this.grid.get(Math.floor(x), Math.floor(y - 0.5), Math.floor(z));
    if (id) this.soft = SOFT.has(id);
    if (id) this.under = WOODEN.has(id) ? 'wood' : SANDY.has(id) ? 'path' : GRASSY.has(id) ? 'grass' : 'stone';
    return this.under;
  }
  private under: Ground = 'grass';
  /** On a carpet, steps are quieter and deeper. */
  private soft = false;

  // --- looking and clicking ------------------------------------------------

  private aim(): void {
    let found: Thing | null = null;
    let hint: string | null = null;
    if (this.mode === 'play') {
      this.player.eye(this.eye);
      this.player.direction(this.dir);
      const { x, y, z } = this.eye;
      let best = Infinity;
      for (const t of this.things) {
        if (!t.hit && t.box.containsPoint(this.eye)) continue;
        // Floating answers come first, whatever is behind or in front of them.
        const d = t.hit ? t.hit() * 0.001 : rayBox(this.eye, this.dir, t.box);
        if (d < best && d <= (t.reach ?? REACH)) {
          best = d;
          found = t;
        }
      }
      if (found && !found.floating && this.grid.raycast(x, y, z, this.dir.x, this.dir.y, this.dir.z, best) < best - 0.05) found = null;
      hint = found?.hint() ?? null;
    }
    const target = hint === null ? null : found;
    if (target !== this.target) {
      this.target?.over?.(false);
      target?.over?.(true);
    }
    this.target = target;
    this.ui.hint(hint);
    this.frame.visible = this.target !== null && !this.target.floating;
    if (this.target && this.frame.visible) {
      this.target.box.getCenter(this.frame.position);
      this.target.box.getSize(this.frame.scale).addScalar(0.04);
    }
  }

  private useTarget(): void {
    if (!this.target) return;
    this.target.use();
  }

  take(item: Item): void {
    this.dropHeld();
    this.held = item;
    item.object.position.set(0.66, -0.4, -0.95);
    item.object.rotation.set(0.1, -0.35, 0);
    item.object.scale.setScalar(item.size);
    // Its name is on the screen already.
    for (const c of item.object.children) if (c instanceof Sprite) c.visible = false;
    this.stage.camera.add(item.object);
    this.sound.lift();
    this.ui.held(item.name, item.read !== undefined);
  }

  /** Let go without putting it back: the caller uses the item up. */
  release(): Item | null {
    const item = this.held;
    if (item) {
      this.stage.camera.remove(item.object);
      item.object.scale.setScalar(1);
      for (const c of item.object.children) if (c instanceof Sprite) c.visible = true;
    }
    this.held = null;
    this.ui.held(null, false);
    return item;
  }

  dropHeld(): void {
    const item = this.release();
    if (!item) return;
    item.putBack();
    this.sound.putBack();
  }

  /** Let the guide speak, and keep it for reading later. */
  tell(room: string, how: 'say' | 'now', ...ids: VoiceId[]): Promise<void> {
    this.guide.remember(room, ids);
    return this.guide[how](...ids);
  }

  /** Resolves when the player is not in the train. */
  outside(): Promise<void> {
    return new Promise((ok) => {
      const look = () => {
        if (this.room.around === 'train') return;
        this.everyFrame.delete(look);
        ok();
      };
      this.everyFrame.add(look);
    });
  }

  // --- rooms ---------------------------------------------------------------

  get room(): RoomLike {
    if (this.mode === 'title') return this.rooms[0]!;
    const { x, z } = this.player.at;
    return this.rooms.find((r) => (r.holds ? r.holds(x, z) : x < r.to)) ?? this.rooms[this.rooms.length - 1]!;
  }

  goTo(room: Pick<RoomLike, 'spawn'>): void {
    this.dropHeld();
    const s = room.spawn;
    this.player.put(s.x, s.y, s.z, s.yaw, s.pitch ?? 0);
    this.ui.blink();
  }

  /** A room has been solved. */
  finish(room: RoomLike): void {
    if (room.done || this.over.signal.aborted) return;
    room.done = true;
    if (!this.save.done.includes(room.id)) this.save.done.push(room.id);
    store(this.save);
    this.sound.win();
    if (room.card) this.ui.toast(text.ui.noted, 6);
    room.openWay(false);
  }

  /** Rooms solved on an earlier visit. */
  restore(): void {
    for (const r of this.rooms) {
      if (!this.save.done.includes(r.id)) continue;
      r.done = true;
      r.openWay(true);
    }
  }

  // --- screens -------------------------------------------------------------

  title(): void {
    const mine = this.rooms.filter((r) => !r.passage);
    // Everything done: the train at the end is the best place to be.
    const next = mine.find((r) => !r.done) ?? mine[mine.length - 1]!;
    const begun = mine.some((r) => r.done);
    this.save.chapter = this.chapter.id;
    store(this.save);
    this.ui.title({
      begun,
      chapter: this.chapter.id,
      stops: CHAPTERS.map((c) => ({ id: c.id, address: testing ? addressOf(c.id) : null, done: throughWith(c.id, this.save.done) })),
      words: wordsKnown(this.save.done),
      onStart: () => {
        this.goTo(begun ? next : this.rooms[0]!);
        this.play();
      },
      onLang: (l) => this.speak(l),
    });
  }
  /** Another language is another set of words, voices and books, so the page starts again. */
  private speak(l: Lang): void {
    this.save.lang = l;
    store(this.save);
    location.replace(addressIn(l, location.search));
  }
  /** The game goes on in the train, without a start screen. */
  arrive(): void {
    this.mode = 'play';
    this.ui.playing(true);
    this.sound.wake();
  }

  /** Pause and show something on top of the world. */
  layer(show: () => void): void {
    this.mode = 'layer';
    this.keys.clear();
    this.sound.pause(true);
    this.ui.playing(false);
    if (document.pointerLockElement) document.exitPointerLock();
    show();
  }

  play(): void {
    this.ui.close();
    this.mode = 'play';
    this.ui.playing(true);
    this.sound.wake();
    this.canvas.focus({ preventScroll: true });
    this.lock();
  }

  private lock(): void {
    // May be refused right after Esc or inside some frames. Dragging the mouse works then.
    try {
      const r = this.canvas.requestPointerLock() as unknown as Promise<void> | undefined;
      r?.catch(() => this.ui.toast(text.ui.clickToPlay, 3));
    } catch {
      this.ui.toast(text.ui.clickToPlay, 3);
    }
  }

  menu(): void {
    this.layer(() => this.ui.menu({
      rooms: this.rooms.filter((r) => !r.passage && !r.closed).map((r) => ({ name: r.name, done: r.done, go: () => { this.goTo(r); this.play(); } })),
      cards: this.rooms.filter((r) => r.done && r.card).map((r) => r.card!),
      words: wordsKnown(this.save.done),
      why: reasonsKnown(this.save.done),
      onMap: () => location.assign(addressOf(this.chapter.id)),
      save: this.save,
      onSettings: (s) => {
        this.save.settings = s;
        store(this.save);
        this.applySettings();
      },
      onLang: (l) => this.speak(l),
      onReset: () => {
        this.save.done = [];
        this.save.chapter = 1;
        store(this.save);
        location.assign(addressOf(1));
      },
      onClose: () => this.play(),
    }));
  }

  /** What the guide said in this room, to read in peace. */
  readAgain(): void {
    const lines = (this.guide.said.get(this.room.id) ?? []).map((id) => voice[id].join(' '));
    this.layer(() => this.ui.note(this.room.name, lines.length ? lines : [text.ui.nothingSaid], () => this.play()));
  }

  private applySettings(): void {
    this.stage.setViewAngle(this.save.settings.angle);
    this.sound.setLevels(this.save.settings.volume, this.save.settings.voice);
    this.ui.captionsOn = this.save.settings.captions;
  }

  // --- input ---------------------------------------------------------------

  private listen(): void {
    const { signal } = this.over;
    const turn = (e: MouseEvent) => {
      // Browsers sometimes report one huge jump when they capture the mouse.
      if (Math.abs(e.movementX) > 350 || Math.abs(e.movementY) > 350) return;
      const s = 0.0022 * this.save.settings.mouse * this.steady;
      this.player.look(e.movementX * s, e.movementY * s);
    };
    this.canvas.addEventListener('mousedown', (e) => {
      if (this.mode !== 'play' || e.button !== 0) return;
      // Otherwise the browser takes the cursor out of a text field that this click opens.
      e.preventDefault();
      if (document.pointerLockElement) this.useTarget();
      else {
        this.dragging = true;
        this.dragged = 0;
      }
    }, { signal });
    window.addEventListener('mousemove', (e) => {
      if (this.mode !== 'play') return;
      if (document.pointerLockElement) turn(e);
      else if (this.dragging) {
        this.dragged += Math.abs(e.movementX) + Math.abs(e.movementY);
        turn(e);
      }
    }, { signal });
    window.addEventListener('mouseup', () => {
      if (!this.dragging) return;
      this.dragging = false;
      if (this.mode === 'play' && this.dragged < 6) {
        this.useTarget();
        if (this.mode === 'play') this.lock();
      }
    }, { signal });
    document.addEventListener('pointerlockchange', () => {
      if (!document.pointerLockElement && this.mode === 'play') this.menu();
    }, { signal });
    window.addEventListener('keydown', (e) => {
      if (this.mode === 'layer' && e.code === 'Escape') return;
      if (this.mode !== 'play') return;
      if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) e.preventDefault();
      this.keys.add(e.code);
      if (e.repeat) return;
      if (e.code === 'KeyE' || e.code === 'Enter') this.useTarget();
      else if (e.code === 'KeyQ') this.dropHeld();
      else if (e.code === 'KeyX') this.guide.skip();
      else if (e.code === 'KeyT') this.guide.repeat();
      else if (e.code === 'KeyH') this.readAgain();
      else if (e.code === 'KeyR' && this.held?.read) {
        const { name, lines } = this.held.read();
        this.layer(() => this.ui.note(name, lines, () => this.play()));
      } else if (e.code === 'Escape' || e.code === 'KeyM') this.menu();
    }, { signal });
    window.addEventListener('keyup', (e) => this.keys.delete(e.code), { signal });
    window.addEventListener('blur', () => this.keys.clear(), { signal });
    document.addEventListener('visibilitychange', () => this.sound.pause(document.hidden || this.mode !== 'play'), { signal });
  }
}

/** Distance along a line of sight to a box, or Infinity. */
export function rayBox(o: Vector3, d: Vector3, b: Box3): number {
  let near = 0;
  let far = Infinity;
  for (const a of ['x', 'y', 'z'] as const) {
    if (Math.abs(d[a]) < 1e-9) {
      if (o[a] < b.min[a] || o[a] > b.max[a]) return Infinity;
      continue;
    }
    const t1 = (b.min[a] - o[a]) / d[a];
    const t2 = (b.max[a] - o[a]) / d[a];
    near = Math.max(near, Math.min(t1, t2));
    far = Math.min(far, Math.max(t1, t2));
  }
  return near <= far ? near : Infinity;
}
