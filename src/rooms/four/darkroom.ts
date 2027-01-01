/** The darkroom: a real picture AI turns noise into pictures, step by step. At the end, it paints what nobody has ever seen. */
import { Group } from 'three';
import { easel } from '../../ai/easel.ts';
import { STEPS, type Wish } from '../../ai/painter.ts';
import { LARGE, photo, SIDE } from '../../data/drawings.ts';
import { Pick, ROW } from '../../parts/cards.ts';
import { box } from '../../parts/parts.ts';
import { Photo } from '../../parts/photo.ts';
import type { StudioLife } from '../../parts/studio-life.ts';
import { PLOTS } from '../../places/studio.ts';
import { text } from '../../text/lang.ts';
import type { Game } from '../../world/game.ts';
import { line, Paper } from '../../world/paper.ts';
import { Sign } from '../../world/signs.ts';
import { Place } from '../place.ts';

const t = text.four.darkroom;
type Motif = keyof typeof t.wishes;
const WISHES: Record<Motif, Wish> = {
  lighthouse: { subject: 'lighthouse', held: 'nothing', night: false }, ship: { subject: 'ship', held: 'nothing', night: false }, cat: { subject: 'cat', held: 'nothing', night: true },
  rosa: { subject: 'rosa', held: 'flowers', night: false }, theft: { subject: 'rosa', held: 'lamp', night: true },
};
/** So many steps for one turn of the crank. */
const TURN = 4;
/** The noise that all first pictures are made of. */
export const NOISE = 7;
const WALL = -10.5;
/** So many pictures it has learned from: flowers, cake, Pip with the lamp, and Rosa with the lamp. */
const PILES = [3279, 3448, 3061, 0];

export class Darkroom extends Place<StudioLife> {
  override readonly pipAt = [9.5, -4.5] as const;
  /** The picture that is on the screen, also for the browser tests. */
  readonly screen = new Photo(5.4, SIDE);
  readonly gallery: Photo[] = [];
  private readonly order: Paper;
  private readonly counter: Sign;
  private readonly wheel = new Group();
  private readonly crank;
  private readonly fresh;
  private readonly send;
  private readonly cards: Pick<'ship' | 'cat' | 'rosa'>;
  private readonly learned: Paper;
  private readonly news = new Group();
  private angle = 0;

  constructor(game: Game, life: StudioLife) {
    super(game, life, { id: 'darkroom', name: t.name, card: text.four.cards.darkroom, plot: PLOTS.darkroom, steps: 5, say: t.first });
    const f = this.frame;
    // A dark wall with red lamps, and lines with pictures that are drying.
    f.fill(-11, 0, -16, 10, 6, -14, 'ink');
    f.fill(-12, 0, -16, -12, 4, -6, 'ink');
    f.fill(11, 0, -16, 11, 4, -8, 'ink');
    for (const x of [-9, -4.6, 4.6, 9]) {
      f.box(x, 6.3, -12.8, 0.5, 0.5, 0.5, '#26203a');
      f.light(x, 6, -12.6, 0.4, 0.4, 0.4, '#ff6a5a');
    }
    f.box(0, 5.9, -13.2, 21, 0.05, 0.05, '#b48450');
    for (let i = 0; i < 9; i++) if (Math.abs(i - 4) > 1) f.box(-9 + i * 2.25, 5.3, -13.2, 1, 1.2, 0.04, ['#3d6f86', '#9a3038', '#edc35a', '#4a9c95'][i % 4]!, [0, 0, (i % 3) * 0.05 - 0.05]);
    // The machine: a screen, pipes, and a wheel that turns with the crank.
    f.box(0, 3.5, WALL - 0.3, 6.4, 6.4, 0.5, '#8a5f34');
    f.box(0, 3.5, WALL - 0.04, 5.8, 5.8, 0.1, '#26203a');
    f.box(0, 0.5, WALL + 0.3, 7.4, 1, 1, '#6b4a3a');
    for (const s of [-1, 1]) {
      f.round(s * 3.6, 3, WALL - 0.3, 0.5, 6, '#c98a4b');
      f.round(s * 3.6, 6.2, WALL - 0.3, 0.8, 0.5, '#edc35a');
    }
    f.stop(-3.8, WALL - 0.6, 3.7, WALL + 0.6, 7);
    this.screen.position.set(0, 3.5, WALL + 0.03);
    for (let i = 0; i < 4; i++) {
      const spoke = box(1.6, 0.16, 0.1, '#edc35a');
      spoke.rotation.z = (i * Math.PI) / 4;
      this.wheel.add(spoke);
    }
    this.wheel.position.set(3.6, 1.5, WALL + 0.62);
    this.counter = new Sign(3, 0.5, '', { back: '#26203a', color: '#ffb3a0', max: 0.7, weight: 700 }, 120);
    this.counter.position.set(0, 6.56, WALL + 0.04);
    // The order hangs on the left, and below it the last pictures.
    const board = (x: number, up: number, w: number, h: number) => {
      f.box(x, up, WALL - 0.1, w + 0.3, h + 0.3, 0.12, '#6b4a3a');
      f.box(x, up / 2 - h / 4, WALL - 0.2, 0.2, up - h / 2, 0.2, '#6b4a3a');
    };
    board(-6.6, 5, 4.4, 1.7);
    this.order = new Paper(4.4, 1.7, { size: 0.17, middle: true, pad: 0.08 }, 140);
    this.order.position.set(-6.6, 5, WALL);
    for (let i = 0; i < 4; i++) {
      const p = new Photo(1.5, SIDE);
      p.position.set(-7.5 + (i % 2) * 1.8, 3.1 - Math.floor(i / 2) * 1.75, WALL);
      f.box(p.position.x, p.position.y, WALL - 0.1, 1.66, 1.66, 0.12, '#fbf4e6');
      this.gallery.push(p);
      f.add(p);
    }
    f.stop(-9, WALL - 0.5, -4.5, WALL - 0.1, 7);
    // On the right: what it has learned from, and later the picture from the newspaper.
    board(6.9, 4.4, 4.6, 3);
    this.learned = new Paper(4.6, 3, { size: 0.11, pad: 0.07 }, 140);
    this.learned.position.set(6.9, 4.4, WALL);
    this.learned.visible = false;
    const paper = new Photo(2.4, LARGE);
    paper.show(photo('paper'));
    const head = new Sign(3.4, 0.5, text.four.paper.head, { back: '#fbf4e6', max: 0.5, weight: 700 }, 150);
    head.position.y = 1.5;
    this.news.add(box(3.5, 3.4, 0.08, '#fbf4e6'), paper, head);
    paper.position.z = head.position.z = 0.06;
    this.news.position.set(6.9, 2, WALL + 1.1);
    this.news.visible = false;
    f.stop(4.6, WALL - 0.5, 9.2, WALL - 0.1, 7);
    f.add(this.screen, this.wheel, this.counter, this.order, this.learned, this.news);
    // Trays with liquid, as in a real darkroom.
    f.box(-9.9, 0.9, -5.6, 1.8, 0.14, 4.4, '#8a5f34');
    for (const z of [-7.4, -3.8]) f.box(-9.9, 0.44, z, 1.6, 0.88, 0.16, '#6b4a3a');
    for (const [z, c] of [[-7, '#ff9a8a'], [-5.6, '#ffc98a'], [-4.2, '#9ad0ff']] as const) {
      f.box(-9.9, 1.04, z, 1.2, 0.16, 1.1, '#fbf4e6');
      f.light(-9.9, 1.12, z, 1, 0.04, 0.9, c);
    }
    f.stop(-10.8, -7.8, -9, -3.5, 2);
    f.place();

    this.crank = this.knob(0, -6, t.turn, '#edc35a');
    this.fresh = this.knob(0, -6, t.newNoise, '#6c86b8');
    this.send = this.knob(0, -6, t.order);
    this.cards = new Pick(f, ROW, 3.2, { ship: t.wishes.ship, cat: t.wishes.cat, rosa: t.wishes.rosa }, t.pick);
    this.write('lighthouse');
  }

  private write(m: Motif): void {
    this.order.show([line(t.board, 'soft', { size: 0.72 }), line(t.wishes[m], 'bold', { above: 0.15 })]);
  }
  private count(n: number): void {
    this.counter.say(t.steps(n, STEPS));
  }
  private async keep(): Promise<void> {
    const free = this.gallery.find((p) => !p.dots) ?? this.gallery[this.gallery.length - 1]!;
    free.show(this.screen.dots!);
    this.game.sound.lift();
  }
  /** All steps, one after the other. */
  private async paint(m: Motif, seed: number): Promise<void> {
    const { game, screen } = this;
    this.write(m);
    const p = easel.paint(WISHES[m], seed);
    for (let i = 0; i <= STEPS; i++) {
      const [dots] = await Promise.all([p.step(i), game.wait(0.09)]);
      screen.show(dots);
      this.count(i);
      if (i % 3 === 0) game.sound.type();
    }
  }

  protected override async lesson(): Promise<void> {
    if (this.done) return;
    const { game, screen } = this;
    const first = easel.paint(WISHES.lighthouse, NOISE);
    void first.step(0).then((dots) => {
      screen.show(dots);
      this.count(0);
    });
    void this.tell('darkroom.intro');
    for (let n = TURN; n <= STEPS; n += TURN) {
      await this.pressed(this.crank);
      const from = this.angle;
      this.angle -= Math.PI / 2;
      game.sound.motor(0.4);
      const [dots] = await Promise.all([first.step(n), game.tween(0.4, (k) => (this.wheel.rotation.z = from - (k * Math.PI) / 2))]);
      screen.show(dots);
      this.count(n);
      if (n === TURN) {
        this.say = t.more;
        void this.tellNow('darkroom.turn');
      } else if (n === STEPS / 2) void this.tell('darkroom.half');
    }
    game.sound.win();
    await this.keep();
    await this.tell('darkroom.made');

    this.next(2, t.words);
    void this.tell('darkroom.words');
    const motif = await this.cards.next('ship', 'cat', 'rosa');
    this.cards.hide();
    await this.paint(motif, NOISE);
    await this.keep();
    await this.tell('darkroom.same');

    this.next(3, t.noise);
    await this.pressed(this.fresh);
    await this.paint(motif, NOISE + 1);
    await this.keep();
    await this.tell('darkroom.fresh');

    this.next(4, t.rosa);
    this.write('theft');
    this.learned.visible = true;
    this.learned.show([line(t.learned, 'bold'), ...t.piles.map((name, i) => ({ runs: [{ text: `${name}: ` }, { text: t.count(PILES[i]!), ink: PILES[i] ? 'soft' as const : 'mark' as const }], above: i ? 0.25 : 0.5 }))]);
    void this.tell('darkroom.rosa');
    await this.pressed(this.send);
    await this.paint('theft', NOISE);
    await this.keep();
    this.news.visible = true;
    game.sound.lift();
    await this.tell('darkroom.theft');
    this.next(5, t.rosa);
    await this.quiz(text.four.quiz.darkroom, 0.5);
    game.finish(this);
  }
  /** Who comes back later finds the last picture again. */
  override enter(): void {
    super.enter();
    if (this.done && !this.screen.dots) void this.paint('theft', NOISE);
  }
  override openWay(instantly: boolean): void {
    if (instantly) {
      this.write('theft');
      this.news.visible = true;
    }
    super.openWay(instantly);
  }
}
