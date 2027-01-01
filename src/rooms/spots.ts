/** The words around a word decide what it means. The strength of each light is set by hand. */
import { Group, type Mesh, Vector3 } from 'three';
import { box, boxAt } from '../parts/parts.ts';
import { askQuestion } from '../parts/quiz.ts';
import { discard, lightCone, Tile, tileWidth } from '../parts/tools.ts';
import { pack, text } from '../text/lang.ts';
import type { Game, Thing } from '../world/game.ts';
import { LOW, makeIsland, MID } from '../world/land.ts';
import { theatre } from '../places/theatre.ts';
import { Decor } from '../world/decor.ts';
import { floatingSign } from '../world/signs.ts';
import { AHEAD, Room } from './room.ts';

const t = text.spots;
const FLOOR = LOW;
const W = 315;
const Z = MID + 0.5;
/** The wall with the text. */
const WALL = W + 23;
const PAPER = '#fbf4e6';
const DIM = '#cfc6b4';
const LIT = '#ffd766';
const HIGH = 1.25;
const GAP = 0.28;
/** How far the light of each word pulls. Two good words are enough. */
const { first: FIRST, second: SECOND, word: TWICE, pull: PULL } = pack.props.spots;
/** Half the length of the rail on which the word with two meanings moves. */
const RAIL = 6.5;

interface Word {
  words: string;
  tile: Tile;
  thing: Thing;
}

export class Spots extends Room {
  readonly id = 'spots';
  readonly name = t.name;
  readonly card = text.cards.spots;
  override readonly around = 'theatre';
  readonly from = W - 5;
  readonly to = W + 39;
  readonly spawn = { x: W + 7, y: FLOOR, z: Z, yaw: AHEAD, pitch: 0.12 };
  readonly bridge = [W + 34, W + 43] as const;
  override readonly bridgeFloor = FLOOR;
  protected readonly lines = ['spot.', 'quiz.spot.'];
  protected readonly after = t.done;
  private words: Word[] = [];
  private readonly beams = new Group();
  private readonly rail = new Group();
  private readonly bat = new Group();
  private clicked: ((i: number) => void) | null = null;
  /** One sentence on the wall instead of two. */
  private single = false;
  private pull = 0;
  private want = 0;

  constructor(game: Game) {
    super(game);
    this.steps = 4;
    this.say = t.first;
    const { grid } = game;
    makeIsland(grid, { x0: W, x1: W + 35, z0: 27, z1: 69, floor: FLOOR, ground: 'walnut', corner: 6, depth: 11, seed: 41, rim: 'velvet', under: ['copper', 'slate'] });
    grid.fill(W + 1, FLOOR - 1, MID - 1, W + 34, FLOOR - 1, MID + 1, 'velvet');
    for (let x = W + 4; x <= W + 26; x++) for (let z = 34; z <= 62; z++) if (Math.hypot((x - W - 16) * 1.15, z - MID) < 13) grid.set(x, FLOOR - 1, z, 'slate');
    // The wall, with a gate in the middle to walk through.
    grid.fill(WALL + 1, FLOOR, 37, WALL + 1, FLOOR + 8, 59, 'ink');
    grid.fill(WALL + 1, FLOOR, MID - 1, WALL + 1, FLOOR + 2, MID + 1, null);
    for (const z of [36, 60]) {
      grid.fill(WALL, FLOOR, z, WALL + 1, FLOOR + 9, z, 'copper');
      game.stage.scene.add(this.lampPost(z + 0.5));
    }
    this.crew = theatre(new Decor(game, this, FLOOR));
    this.buildRail();
    game.stage.scene.add(this.beams, this.rail);
    this.rail.visible = false;
  }
  private lampPost(z: number): Mesh {
    const lamp = box(1.2, 0.8, 1.2, '#ffd766', 0.9);
    lamp.position.set(WALL + 0.8, FLOOR + 10.4, z);
    return lamp;
  }

  private buildRail(): void {
    const { rail, bat } = this;
    const line = box(0.5, 0.3, RAIL * 2 + 1, '#cf9455');
    line.position.y = 0.9;
    rail.add(line);
    const ends = [[-1, '#b9532f', t.sport, t.sportWords], [1, '#4e7fb0', t.animal, t.animalWords]] as const;
    for (const [side, color, name, words] of ends) {
      const house = box(1.8, 1.5, 2.4, color, 0.25);
      house.position.set(0, 0.75, side * (RAIL + 1.8));
      const sign = floatingSign(name, 0.75, { back: PAPER, weight: 700 }, 100, 3.6);
      sign.position.set(-0.4, 2.7, side * (RAIL + 1.8));
      const more = floatingSign(words, 0.55, { back: '#26303a', color: PAPER }, 100, 4.4);
      more.position.set(-0.4, 2, side * (RAIL + 1.8));
      rail.add(house, sign, more);
    }
    const name = new Tile(TWICE, 1.2, LIT, 1.9);
    name.paint(LIT, 0.5);
    bat.add(name.group);
    bat.position.y = 1.75;
    rail.add(bat);
    rail.position.set(W + 17.5, FLOOR, Z);
  }

  // --- the lesson ------------------------------------------------------------

  protected override async lesson(): Promise<void> {
    const { game } = this;
    const { top, bottom, swap } = t.story;
    this.write([top, bottom]);
    if (this.done) return this.play();

    // 1. What comes next?
    void this.tellNow('spot.intro');
    const last = top.length + bottom.length - 1;
    await this.find(last, FIRST, () => t.other.second);
    this.say = t.first;
    await this.fill(last, FIRST);
    await this.tellNow('spot.first');

    // One word changes.
    this.next(2, t.again);
    void this.tellNow('spot.flip');
    this.beams.clear();
    await this.fill(last, '?');
    await this.fill(top.length, swap);
    await this.find(last, SECOND, () => t.other.first);
    await this.fill(last, SECOND);
    await this.tellNow('spot.second');

    // 2. The same word in two sentences.
    this.next(3, t.bat);
    this.rail.visible = true;
    this.write([t.sportSentence]);
    void this.tellNow('spot.bat');
    await this.meaning();
    await this.tellNow('spot.sport');
    this.write([t.animalSentence]);
    this.say = t.bat;
    await this.meaning();
    await this.tellNow('spot.animal');

    // 3. Has it arrived?
    this.next(4, t.question);
    this.rail.visible = false;
    await askQuestion(game, this.id, text.quiz.spots);
    game.finish(this);
    void this.tell('spot.end');
    return this.play();
  }
  private async play(): Promise<void> {
    this.step = this.steps;
    this.rail.visible = true;
    for (let i = 0; ; i++) {
      this.write([i % 2 ? t.sportSentence : t.animalSentence]);
      await this.meaning();
      await this.game.wait(3);
    }
  }

  /** Lets the player shine on words until the right one is found. */
  private async find(from: number, right: string, close: () => string): Promise<void> {
    for (;;) {
      const i = await this.click();
      const w = this.words[i]!.words;
      this.beams.clear();
      this.dim();
      this.shine(from, i, w === right ? 1 : 0.35);
      if (w === right) {
        this.game.sound.good();
        return;
      }
      this.game.sound.no();
      this.game.ui.toast(w === FIRST || w === SECOND ? close() : t.weak(w));
    }
  }

  /** The lights pull the word to one side, until it has arrived. */
  private async meaning(): Promise<void> {
    this.want = 0;
    this.beams.clear();
    const bat = this.words.length - 1;
    const used = new Set<number>();
    while (Math.abs(this.want) < 1) {
      const i = await this.click();
      const w = this.words[i]!.words;
      const pull = PULL[w] ?? 0;
      this.shine(bat, i, pull ? 1 : 0.25);
      if (!pull) {
        this.game.ui.toast(t.weak(w));
        this.game.sound.no();
        continue;
      }
      if (used.has(i)) continue;
      used.add(i);
      this.want = Math.max(-1, Math.min(1, this.want + pull));
      if (Math.abs(this.want) < 1) this.game.ui.toast(t.more);
    }
    await this.game.wait(1);
    this.game.sound.good();
  }

  // --- the wall ----------------------------------------------------------------

  private write(rows: readonly (readonly string[])[]): void {
    const { game } = this;
    for (const w of this.words) {
      game.things.delete(w.thing);
      discard(w.tile.group);
    }
    this.beams.clear();
    this.words = [];
    this.single = rows.length === 1;
    rows.forEach((row, r) => {
      const widths = row.map((w) => tileWidth(w, HIGH));
      let z = Z - (widths.reduce((a, b) => a + b, 0) + GAP * (row.length - 1)) / 2;
      row.forEach((words, k) => {
        const i = this.words.length;
        const w = widths[k]!;
        const tile = new Tile(words, HIGH, PAPER, w);
        const y = FLOOR + (rows.length === 1 ? 5.6 : r === 0 ? 6.9 : 4.6);
        tile.group.position.set(WALL + 0.7, y, z + w / 2);
        z += w + GAP;
        game.stage.scene.add(tile.group);
        const thing: Thing = {
          name: `${words} ${i}`,
          box: boxAt(WALL + 0.7, y - HIGH / 2, tile.group.position.z, 0.5, HIGH, w),
          reach: 24,
          hint: () => (this.clicked && this.canShine(i) ? t.shine(this.words[i]!.words) : null),
          use: () => this.clicked?.(i),
        };
        game.things.add(thing);
        this.words.push({ words, tile, thing });
      });
    });
    this.dim();
    game.stage.shadowsChanged();
  }
  /** The last word is the lamp itself, and full stops say nothing. */
  private canShine(i: number): boolean {
    return i < this.words.length - 1 && this.words[i]!.words !== '.';
  }
  private dim(): void {
    this.words.forEach((w, i) => w.tile.paint(i === this.words.length - 1 ? LIT : DIM, i === this.words.length - 1 ? 0.45 : 0.18));
  }
  private click(): Promise<number> {
    return new Promise((ok) => (this.clicked = (i) => {
      if (!this.canShine(i)) return;
      this.clicked = null;
      ok(i);
    }));
  }

  /** Turns a tile around, with a new word on it. */
  private async fill(i: number, words: string): Promise<void> {
    const w = this.words[i]!;
    const { group } = w.tile;
    await this.game.tween(0.2, (k) => (group.scale.y = 1 - 0.96 * k));
    w.words = words;
    w.tile.face.say(words);
    this.game.sound.tap();
    w.tile.paint(LIT, 0.45);
    await this.game.tween(0.2, (k) => (group.scale.y = 0.04 + 0.96 * k));
  }

  /** A cone of light from a lamp above one tile to the edge of another, so that it covers no words. */
  private shine(from: number, to: number, strong: number): void {
    const [a, b] = [from, to].map((i) => this.words[i]!.tile.group.position.clone().add(new Vector3(-0.5, 0, 0))) as [Vector3, Vector3];
    a.y += this.single ? 2.3 : 1.12;
    b.y += b.y < a.y ? HIGH / 2 : -HIGH / 2;
    const lamp = box(0.42, 0.42, 0.42, LIT, 0.9);
    lamp.position.copy(a);
    lamp.castShadow = false;
    this.beams.add(lamp);
    const target = this.words[to]!.tile;
    this.beams.add(lightCone(a, b, Math.min(1.1, target.w * 0.42) * (0.5 + strong / 2), strong, LIT));
    if (strong === 1) target.paint(LIT, 0.55);
    this.game.sound.lamp();
  }

  override update(dt: number): void {
    this.game.stage.mood(0, 0.8);
    this.pull += (this.want - this.pull) * Math.min(1, dt * 2.2);
    this.bat.position.z = this.pull * RAIL;
    this.bat.position.y = 1.75 + Math.sin(this.game.time * 2) * 0.06;
  }
}
