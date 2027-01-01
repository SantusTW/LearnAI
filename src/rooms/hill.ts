/** Where you stand is how the knobs are set, how high you stand is how many mistakes there are. Two of the three holes are traps. */
import { Group, Mesh, MeshBasicMaterial, PlaneGeometry, type Sprite, Vector3 } from 'three';
import { box } from '../parts/parts.ts';
import { askQuestion } from '../parts/quiz.ts';
import { Buttons } from '../parts/tools.ts';
import { text } from '../text/en.ts';
import type { VoiceId } from '../text/voice-en.ts';
import type { Game } from '../world/game.ts';
import { BOTTOM, E, heightAt, mistakesAt, type Size, SIZES, type Spot, START, stepDown, VALLEY, W, WRONG, Z0, Z1 } from '../data/valley.ts';
import { FLOOR, makeIsland, MID, tree } from '../world/land.ts';
import { hillSide } from '../places/hill.ts';
import { Decor } from '../world/decor.ts';
import { floatingSign } from '../world/signs.ts';
import { AHEAD, Room } from './room.ts';

const t = text.hill;
/** Close enough to the lowest point of a hole. */
const NEAR = 2.6;
/** Help in the fog, after so many seconds of searching. */
const HINT_AFTER = 30;
const WHERE_AFTER = 75;
const THINNER_AFTER = 60;
/** The wooden tower next to the bridge. From up there, all three holes lie in front of the player. */
const TOWER = { x: 148, z: 43, top: 32 };
/** A place on the tower: `out` towards the holes, `side` along the row of buttons. */
const onTower = (out: number, side: number) => ({ x: TOWER.x + (side - out) / 2, z: TOWER.z + (side + out) / 2 });
/** How far the two knobs are turned at a place. Straight up is the best hole. */
const turned = (x: number, z: number) => [x - VALLEY.x, z - VALLEY.z].map((d) => Math.max(-150, Math.min(150, d * 5.6))) as [number, number];

export class Hill extends Room {
  readonly id = 'hill';
  readonly name = t.name;
  readonly card = text.cards.hill;
  override readonly around = 'hill';
  readonly from = W - 4;
  readonly to = W + 52;
  readonly spawn = { x: W + 4.5, y: FLOOR, z: MID + 0.5, yaw: AHEAD, pitch: -0.1 };
  readonly bridge = [E - 1, E + 8] as const;
  protected readonly lines = ['hill.', 'quiz.hill.'];
  protected readonly after = t.done;
  private readonly robot = new Group();
  private readonly buttons: Buttons<Size>;
  private readonly trail = new Group();
  private readonly prints = new Group();
  private foggy = true;
  private searching = false;
  private searched = 0;
  private readonly told = new Set<VoiceId>();
  /** Number of mistakes above every hole. */
  private readonly labels: [Spot, Sprite][] = [];
  /** Shows the way from below. */
  private readonly pointer = floatingSign(t.tower, 1.6, { back: '#edc35a' });
  /** Wrong holes the player has been in. */
  private readonly traps = new Set<Spot>();
  private found: (() => void) | null = null;
  private lastPrint = new Vector3();
  private robotNumber: number | null = null;
  /** The knobs of the robot before its last step. */
  private knobsWere: [number, number] = [0, 0];

  constructor(game: Game) {
    super(game);
    this.steps = 3;
    this.say = t.find;
    const { grid } = game;
    const inside = makeIsland(grid, { x0: W, x1: E, z0: Z0, z1: Z1, floor: FLOOR, ground: 'grass', corner: 3.4, depth: 19, seed: 57, wall: TOWER.top - FLOOR + 4 });
    // Dig the holes. Every second level is darker, so the slope can be seen in the fog.
    for (let x = W + 1; x < E; x++) for (let z = Z0 + 1; z < Z1; z++) {
      if (![[1, 0], [-1, 0], [0, 1], [0, -1]].every(([a, b]) => inside(x + a!, z + b!))) continue;
      const top = this.ground(x + 0.5, z + 0.5);
      if (top < FLOOR) grid.fill(x, top, z, x, FLOOR - 1, z, null);
      const trap = WRONG.some((w) => top === this.ground(w.x, w.z) && Math.hypot(x + 0.5 - w.x, z + 0.5 - w.z) < 5);
      grid.set(x, top - 1, z, top === BOTTOM ? 'cream' : trap ? 'bloom' : top % 2 ? 'grass' : 'hedge');
      grid.set(x, top - 2, z, 'soil');
    }
    grid.fill(W + 1, FLOOR - 1, MID - 1, W + 4, FLOOR - 1, MID + 1, 'path');
    for (const [x, z] of [[W + 15, 77], [W + 4, 62], [E - 15, 29]] as const) tree(grid, x, this.ground(x + 0.5, z + 0.5), z, (x + z) % 2 ? 'bloom' : 'hedge', 4);
    this.buildRobot();
    this.buildLid();
    for (const hole of [VALLEY, ...WRONG]) {
      const label = floatingSign(t.holeLabel(mistakesAt(hole.x, hole.z)), 1.3, hole === VALLEY ? { back: '#3d8a84', color: '#fbf4e6' } : { back: '#fbf4e6' });
      label.position.set(hole.x, this.ground(hole.x, hole.z) + 5, hole.z);
      // From the other rooms, nothing gives the holes away.
      label.visible = false;
      this.labels.push([hole, label]);
      game.stage.scene.add(label);
    }
    game.stage.scene.add(this.trail, this.prints);
    this.buildTower();
    this.crew = hillSide(new Decor(game, this, FLOOR), (x, z) => this.ground(x, z));
    const button = (side: number, label: string, color: string) => ({ ...onTower(3.5, side), label, color });
    this.buttons = new Buttons(game, TOWER.top - 1, {
      tiny: button(-10.2, t.tiny, '#4a9c95'), good: button(-6.3, t.good, '#edc35a'), giant: button(-2.6, t.giant, '#d0714f'), fading: button(2.8, t.fading, '#eab7ae'),
    });
  }

  private buildTower(): void {
    const { grid } = this.game;
    const { top } = TOWER;
    const [stairsX, stairsZ] = [150, 47];
    for (let x = 138; x < E; x++) for (let z = 32; z < 54; z++) {
      const [dx, dz] = [x + 0.5 - TOWER.x, z + 0.5 - TOWER.z];
      const [out, side] = [dz - dx, dz + dx];
      if (out > 5 || out < -4.5 || side < -12 || side > 8.5 || (x >= stairsX && z >= stairsZ)) continue;
      // The buttons stand a little lower in front, so that nothing is in the way of looking down.
      grid.set(x, out > 2 ? top - 2 : top - 1, z, 'plank');
    }
    for (const [x, z] of [[140, 40], [145, 36], [153, 44], [147, 47]] as const) grid.fill(x, this.ground(x + 0.5, z + 0.5), z, x, top - 3, z, 'plank');
    this.pointer.visible = false;
    this.pointer.position.set(TOWER.x, top + 4.5, TOWER.z);
    this.game.stage.scene.add(this.pointer);
    // Stairs down to where the player comes from, and to the bridge.
    for (let i = 1; this.ground(stairsX + 1.5, stairsZ + i - 0.5) < top - i; i++) grid.fill(stairsX, top - 1 - i, stairsZ + i - 1, stairsX + 2, top - 1 - i, stairsZ + i - 1, 'plank');
  }

  /** Mist lies on the holes, so that nobody can look in from the bridge. Inside, the fog takes over. */
  private buildLid(): void {
    const { game } = this;
    const material = new MeshBasicMaterial({ color: '#dfe3dd', transparent: true, depthWrite: false, fog: false });
    const lid = new Group();
    for (const [y, inset] of [[-0.15, 6], [-0.8, 7], [-1.5, 8.5]] as const) {
      const plane = new Mesh(new PlaneGeometry(E - W - inset - 4, Z1 - Z0 - inset), material);
      plane.rotation.x = -Math.PI / 2;
      plane.position.set((W + E) / 2 - 1, FLOOR + y, (Z0 + Z1) / 2);
      lid.add(plane);
    }
    game.stage.scene.add(lid);
    game.everyFrame.add(() => {
      const { x } = game.player.at;
      const outside = Math.max(0, Math.min(1, Math.max(W + 2 - x, x - E) / 4));
      material.opacity = this.foggy && !this.done ? 0.8 * outside * Math.min(1, (1 - game.stage.misty) / 0.35) : 0;
      lid.visible = material.opacity > 0.01;
    });
  }

  /** Height a player stands on. */
  private ground(x: number, z: number): number {
    return Math.max(BOTTOM, Math.round(heightAt(Math.floor(x) + 0.5, Math.floor(z) + 0.5)));
  }

  private buildRobot(): void {
    const { robot } = this;
    const body = box(1, 0.9, 0.9, '#cf9455');
    body.position.y = 0.75;
    robot.add(body);
    // Big enough to be seen from the tower.
    robot.scale.setScalar(1.5);
    for (const z of [-0.22, 0.22]) {
      const eye = box(0.08, 0.24, 0.2, '#fbf4e6', 0.6);
      eye.position.set(-0.52, 0.85, z);
      const foot = box(0.4, 0.3, 0.3, '#55616f');
      foot.position.set(0, 0.15, z * 1.2);
      robot.add(eye, foot);
    }
    const stick = box(0.08, 0.5, 0.08, '#55616f');
    stick.position.y = 1.4;
    const lamp = box(0.22, 0.22, 0.22, '#edc35a', 0.6);
    lamp.position.y = 1.7;
    const name = floatingSign(t.robot, 0.7, { back: '#fbf4e6' });
    name.position.y = 2.6;
    robot.add(stick, lamp, name);
    this.standAt(START.x, START.z);
    this.game.stage.scene.add(robot);
  }
  private standAt(x: number, z: number, up = 0): void {
    this.robot.position.set(x, this.ground(x, z) + up, z);
  }

  protected override async lesson(): Promise<void> {
    const { game } = this;
    if (this.done) {
      this.foggy = false;
      return this.play();
    }
    // 1. Down into the fog.
    void this.tellNow('hill.intro', 'hill.task');
    this.searching = true;
    this.lastPrint.copy(game.player.at);
    await new Promise<void>((ok) => (this.found = ok));
    this.searching = false;
    game.sound.good();
    this.foggy = false;
    this.say = t.found;
    await this.tellNow('hill.found');

    // 2. The machine does the same. How far should it turn its knobs?
    this.next(2, t.choose);
    void this.tellNow('hill.walker');
    let stuck = false;
    for (;;) {
      const size: Size = await (stuck ? this.buttons.press('tiny', 'good', 'giant', 'fading') : this.buttons.press('tiny', 'good', 'giant'));
      game.guide.hush();
      await this.walkDown(size);
      stuck ||= size === 'good';
      await this.tellNow(`hill.${size}`);
      this.robotNumber = null;
      if (size === 'fading') break;
      this.say = stuck ? t.chooseNew : t.choose;
    }
    await this.tell('hill.real');

    // 3. One question.
    this.next(3, t.question);
    await askQuestion(game, this.id, text.quiz.hill);
    game.finish(this);
    void this.tell('hill.end');
    return this.play();
  }

  private async play(): Promise<void> {
    this.step = this.steps;
    for (;;) {
      await this.walkDown(await this.buttons.press('tiny', 'good', 'giant', 'fading'));
      await this.game.wait(1.6);
      this.robotNumber = null;
    }
  }

  /** A little flag at the bottom of a wrong hole: here we have been. */
  private flag({ x, z }: Spot): void {
    const flag = new Group();
    const pole = box(0.14, 2.4, 0.14, '#55616f');
    pole.position.y = 1.2;
    const cloth = box(0.9, 0.6, 0.06, '#d0714f', 0.3);
    cloth.position.set(0.5, 2.05, 0);
    flag.add(pole, cloth);
    flag.position.set(x, this.ground(x, z), z);
    this.game.stage.scene.add(flag);
    this.game.stage.shadowsChanged();
  }

  /** The robot follows the slope, always from the same place. */
  private async walkDown(size: Size): Promise<void> {
    const { game } = this;
    const { rate, fade, steps, seconds } = SIZES[size];
    this.say = t.walking;
    this.trail.clear();
    let { x, z } = START;
    this.standAt(x, z);
    this.robotNumber = mistakesAt(x, z);
    this.knobsWere = turned(x, z);
    await game.wait(0.8);
    for (let i = 0; i < steps; i++) {
      const [nx, nz] = stepDown(x, z, rate * fade ** i);
      const far = Math.hypot(nx - x, nz - z);
      const [y0, y1] = [this.ground(x, z), this.ground(nx, nz)];
      this.robot.rotation.y = Math.atan2(nz - z, -(nx - x));
      this.knobsWere = turned(x, z);
      game.sound.hop(Math.min(1, far / 12));
      await game.tween(seconds, (k) => this.robot.position.set(x + (nx - x) * k, y0 + (y1 - y0) * k + Math.sin(k * Math.PI) * (0.25 + far * 0.22), z + (nz - z) * k), (k) => k);
      [x, z] = [nx, nz];
      this.robotNumber = mistakesAt(x, z);
      this.mark(this.trail, x, z, '#d0714f', 1.1);
    }
    if (size === 'fading') game.sound.good();
    await game.wait(0.6);
  }

  private mark(where: Group, x: number, z: number, color: string, wide = 0.7): void {
    const m = box(wide, 0.14, wide, color, 0.35);
    m.castShadow = false;
    m.position.set(x, this.ground(x, z) + 0.07, z);
    where.add(m);
  }

  override update(dt: number): void {
    const { stage, ui, player } = this.game;
    const { at } = player;
    // The signs would fill the view of somebody who stands in a hole.
    for (const [hole, label] of this.labels) label.visible = !this.foggy && Math.hypot(at.x - hole.x, at.z - hole.z) > 9;
    // Whoever searches for long gets to see a little further.
    if (this.foggy && !this.done) stage.mood(1 - 0.3 * Math.max(0, Math.min(1, (this.searched - THINNER_AFTER) / 60)), 0);
    this.pointer.visible = this.step === 2 && at.y < TOWER.top - 2;
    if (this.robotNumber !== null) {
      const { x, z } = this.robot.position;
      ui.meter(t.robotMistakes, this.robotNumber);
      ui.knobs(turned(x, z).map((at, i) => ({ at, from: this.knobsWere[i]! })), true);
    } else if (!this.done || this.step < 3) {
      ui.meter(t.mistakes, mistakesAt(at.x, at.z));
      // In the fog, nobody knows where the best place is.
      ui.knobs(turned(at.x, at.z).map((at) => ({ at })), !this.foggy);
    }
    if (!this.searching) return;
    if (at.distanceTo(this.lastPrint) > 2.2) {
      this.lastPrint.copy(at);
      this.mark(this.prints, at.x, at.z, '#edc35a');
    }
    this.searched += dt;
    if (this.searched > HINT_AFTER && !this.traps.size) this.help('hill.hint');
    if (this.searched > WHERE_AFTER) this.help('hill.where');
    const hole = [VALLEY, ...WRONG].find(({ x, z }) => Math.hypot(at.x - x, at.z - z) < NEAR);
    if (hole === VALLEY) {
      this.searching = false;
      this.found?.();
    } else if (hole && !this.traps.has(hole)) {
      // A trap: nothing but uphill from here, and still many mistakes.
      this.traps.add(hole);
      this.flag(hole);
      this.say = t.trapped;
      this.game.sound.no();
      void this.tellNow(this.traps.size > 1 ? 'hill.hole2' : 'hill.hole');
    }
  }
  /** Says something once, but never into another sentence. */
  private help(id: VoiceId): void {
    if (this.told.has(id) || this.game.guide.speaker !== null) return;
    this.told.add(id);
    void this.tellNow(id);
  }
}
