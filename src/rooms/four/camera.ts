/** Pip's eyes: a picture is shrunk and cut into tiles before an AI sees it. What matters has to be cut out. */
import { Group } from 'three';
import { LARGE, photo, rescale } from '../../data/drawings.ts';
import { box } from '../../parts/parts.ts';
import { Photo } from '../../parts/photo.ts';
import type { StudioLife } from '../../parts/studio-life.ts';
import { PLOTS } from '../../places/studio.ts';
import { num, text } from '../../text/lang.ts';
import type { Game, Thing } from '../../world/game.ts';
import { Sign } from '../../world/signs.ts';
import { Place } from '../place.ts';

const t = text.four.camera;
const WALL = -10.2;
const SIZE = 5.4;
const LEFT = -5;
const RIGHT = 3.4;
const UP = 4;
/** So many dots in every row arrive at Pip, and so many tiles. */
const SEES = 24;
const TILES = 6;
/** The player cuts out one of 4 by 4 parts. */
const PARTS = 4;
/** In which part the clock and the sign are, also for the browser tests. */
export const CLOCK = 7;
export const SIGN = 12;

export class Camera extends Place<StudioLife> {
  override readonly pipAt = [8.6, -7] as const;
  /** What arrives at Pip. */
  readonly sees = new Photo(SIZE, SEES);
  private readonly full = new Photo(SIZE, LARGE);
  private readonly tiles = new Group();
  private readonly numbers: Sign;
  private readonly parts: Thing[] = [];
  private cut: ((i: number) => void) | null = null;
  private readonly ray;

  constructor(game: Game, life: StudioLife) {
    super(game, life, { id: 'camera', name: t.name, card: text.four.cards.camera, plot: PLOTS.camera, steps: 4, say: t.first });
    const f = this.frame;
    // A wall like the back of a huge camera.
    f.fill(-11, 0, -16, 10, 7, -14, 'slate');
    f.box(-0.8, 4, WALL - 0.4, 17, 7, 0.4, '#26303a');
    f.box(-0.8, 7.6, WALL - 0.4, 17.4, 0.3, 0.6, '#9a3038');
    f.round(-7, 8.4, WALL - 0.6, 3, 1, '#47525f', [Math.PI / 2, 0, 0]);
    f.light(6.4, 7.05, WALL - 0.1, 0.5, 0.3, 0.1, '#ff6a5a');
    f.stop(-9.4, WALL - 0.8, 7.8, WALL - 0.2, 9);
    for (const [x, name] of [[LEFT, t.full], [RIGHT, t.small]] as const) {
      f.box(x, UP, WALL - 0.14, SIZE + 0.4, SIZE + 0.4, 0.1, '#fbf4e6');
      const s = new Sign(SIZE, 0.56, name, { color: '#ffd98a', max: 0.72, weight: 700 }, 120);
      s.position.set(x, UP + 3.1, WALL);
      f.add(s);
    }
    this.full.position.set(LEFT, UP, WALL);
    this.full.show(photo('paper'));
    this.sees.position.set(RIGHT, UP, WALL);
    // The lines between the tiles.
    for (let i = 1; i < TILES; i++) for (const flat of [true, false]) {
      const m = box(flat ? SIZE : 0.05, flat ? 0.05 : SIZE, 0.03, '#26303a');
      m.castShadow = false;
      const at = (i / TILES - 0.5) * SIZE;
      m.position.set(RIGHT + (flat ? 0 : at), UP + (flat ? at : 0), WALL + 0.02);
      this.tiles.add(m);
    }
    this.tiles.visible = false;
    this.numbers = new Sign(SIZE, 0.5, '', { back: '#26203a', color: '#9fe0ff', max: 0.62, weight: 600 }, 130);
    this.numbers.position.set(RIGHT, UP - 3.06, WALL + 0.02);
    f.add(this.full, this.sees, this.tiles, this.numbers);
    const size = SIZE / PARTS;
    for (let i = 0; i < PARTS * PARTS; i++) {
      const [x, up] = [LEFT + ((i % PARTS) + 0.5 - PARTS / 2) * size, UP - (Math.floor(i / PARTS) + 0.5 - PARTS / 2) * size];
      const thing: Thing = { name: `part ${i}`, box: f.area(x, up - size / 2 + 0.03, WALL, size - 0.06, size - 0.06, 0.16), reach: 13, hint: () => (this.cut ? t.clip : null), use: () => this.cut?.(i) };
      game.things.add(thing);
      this.parts.push(thing);
    }
    // Film rolls, and a lens as large as a table.
    for (const [x, z, c] of [[-10.6, -6, '#26303a'], [-9.4, -6.8, '#47525f']] as const) {
      f.round(x, 0.3, z, 1.2, 0.6, c);
      f.round(x, 0.64, z, 0.4, 0.1, '#edc35a');
    }
    f.stop(-11, -7.2, -9, -5.6, 2);
    f.place();
    this.ray = this.knob(-0.8, -6, t.button);
  }

  /** What is left of a part of the picture when it arrives: tile by tile. */
  private async send(cut: { x: number; y: number; size: number }): Promise<void> {
    const { game, sees } = this;
    const dots = rescale(this.full.dots!, LARGE, SEES, cut);
    const part = SEES / TILES;
    sees.wipe();
    const now = sees.dots ?? new Uint8ClampedArray(SEES * SEES * 3).fill(46);
    this.tiles.visible = true;
    for (let n = 0; n < TILES * TILES; n++) {
      const [tx, ty] = [n % TILES, Math.floor(n / TILES)];
      let first = '';
      for (let j = 0; j < part; j++) for (let i = 0; i < part; i++) {
        const at = ((ty * part + j) * SEES + tx * part + i) * 3;
        for (let c = 0; c < 3; c++) now[at + c] = dots[at + c]!;
        if (j === 0 && i < 2) first += `${[0, 1, 2].map((c) => num(dots[at + c]! / 255, 2)).join('  ')}  `;
      }
      sees.show(now);
      this.numbers.say(`${first}…`);
      if (n % 3 === 0) game.sound.type();
      await game.wait(0.05);
    }
    this.numbers.say(t.tiles(TILES * TILES));
  }
  /** The player clicks a part until it is the right one. */
  private async clip(right: number): Promise<void> {
    const size = LARGE / PARTS;
    for (;;) {
      const i = await new Promise<number>((ok) => (this.cut = ok));
      this.cut = null;
      this.game.sound.chop();
      await this.send({ x: (i % PARTS) * size, y: Math.floor(i / PARTS) * size, size });
      if (i === right) return;
      await this.tellNow('camera.pip.other');
    }
  }

  protected override async lesson(): Promise<void> {
    if (this.done) return;
    const { game, life } = this;
    void this.tell('camera.pip.eyes', 'camera.intro');
    life.pip.give('eyes');
    void life.pip.hop(2, 0.4);
    await this.pressed(this.ray);
    await this.send({ x: 0, y: 0, size: LARGE });
    await this.tell('camera.pip.blurry', 'camera.shrunk');

    this.next(2, t.cut);
    void this.tell('camera.cut');
    await this.clip(CLOCK);
    game.sound.win();
    await this.tellNow('camera.pip.ten', 'camera.clue');

    this.next(3, t.sign);
    await this.clip(SIGN);
    game.sound.good();
    await this.tellNow('camera.pip.sign', 'camera.done');
    this.next(4, t.sign);
    await this.quiz(text.four.quiz.camera, 0.5);
    game.finish(this);
  }
  override openWay(instantly: boolean): void {
    if (instantly) {
      const size = LARGE / PARTS;
      this.sees.show(rescale(this.full.dots!, LARGE, SEES, { x: (CLOCK % PARTS) * size, y: Math.floor(CLOCK / PARTS) * size, size }));
      this.tiles.visible = true;
      this.numbers.say(t.tiles(TILES * TILES));
    }
    super.openWay(instantly);
  }
}
