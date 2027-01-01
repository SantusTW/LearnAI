/** The prop store: a picture AI that has learned from adverts paints every clock at ten past ten, whatever it is told. */
import { easel, type Painting } from '../../ai/easel.ts';
import type { PainterName } from '../../ai/painter-worker.ts';
import { STEPS, type Wish } from '../../ai/painter.ts';
import { makeRng } from '../../ai/rng.ts';
import { draw, SIDE } from '../../data/drawings.ts';
import { Photo } from '../../parts/photo.ts';
import type { StudioLife } from '../../parts/studio-life.ts';
import { PLOTS } from '../../places/studio.ts';
import { text } from '../../text/lang.ts';
import type { Game, Thing } from '../../world/game.ts';
import { line, Paper } from '../../world/paper.ts';
import { Sign } from '../../world/signs.ts';
import { Place } from '../place.ts';

const t = text.four.propstore;
const WALL = -10.2;
const clock = (hour: number): Wish => ({ subject: 'clock', held: 'nothing', night: false, hour });
const SIGN: Wish = { subject: 'sign', held: 'nothing', night: false };
/** The clocks on the wall. One of them does not come from an advert. */
const COLS = 6;
const ROWS = 4;
export const ODD = 15;
const ODD_HOUR = 4;
/** The noise for the three pictures of every order. */
const SEEDS = [21, 22, 23];

export class Propstore extends Place<StudioLife> {
  override readonly pipAt = [-10, -4.2] as const;
  /** The last three pictures, also for the browser tests. */
  readonly results: Photo[] = [];
  private readonly order: Paper;
  private readonly send;
  private readonly three;
  private readonly feed;
  private readonly again;
  private readonly door;
  /** What a click on a clock of the wall does, or null while nobody searches. */
  private search: ((i: number) => void) | null = null;
  private readonly wall: { photo: Photo; thing: Thing }[] = [];
  private readonly head: Sign;

  constructor(game: Game, life: StudioLife) {
    super(game, life, { id: 'propstore', name: t.name, card: text.four.cards.propstore, plot: PLOTS.propstore, steps: 6, say: t.first });
    const f = this.frame;
    // Shelves full of things for films.
    f.fill(-12, 0, -16, 11, 7, -15, 'walnut');
    for (const s of [-1, 1]) {
      f.box(s * 6, 7.2, -14.6, 11, 0.14, 1, '#8a5f34');
      for (let i = 0; i < 8; i++) {
        const x = s * 6 - 4.6 + i * 1.3;
        const c = ['#d0714f', '#edc35a', '#4a9c95', '#a583b5', '#e09aa0', '#6c86b8'][(i + (s > 0 ? 2 : 0)) % 6]!;
        if (i % 3) f.box(x, 7.7, -14.6, 0.7, 0.8 + (i % 2) * 0.3, 0.6, c);
        else f.round(x, 7.8, -14.6, 0.8, 1, c);
      }
    }
    f.stop(-12, -15, 11, -14, 8);
    // On the left: the order, and three pictures for it.
    f.box(-6, 4, WALL - 0.2, 10.4, 5.6, 0.2, '#3d3350');
    for (const x of [-11, -1]) f.box(x, 3.5, WALL - 0.2, 0.3, 7, 0.36, '#edc35a');
    f.stop(-11.2, WALL - 0.5, -0.8, WALL - 0.3, 7);
    this.order = new Paper(7.6, 1.2, { size: 0.26, middle: true, pad: 0.08 }, 130);
    this.order.position.set(-6, 5.9, WALL);
    SEEDS.forEach((_, i) => {
      const p = new Photo(2.9, SIDE);
      p.position.set(-9.2 + i * 3.2, 3.5, WALL);
      const n = new Sign(0.6, 0.44, t.tries[i]!, { color: '#ffd98a', max: 0.9, weight: 700 }, 120);
      n.position.set(p.position.x, 1.74, WALL);
      this.results.push(p);
      f.add(p, n);
    });
    // On the right: what it has learned from.
    const [x0, up0, size] = [1.6, 6, 1.5];
    f.box(x0 + 2.5 * size, up0 - 1.5 * size, WALL - 0.2, COLS * size + 0.4, ROWS * size + 0.4, 0.2, '#6b4a3a');
    f.stop(x0 - 0.9, WALL - 0.5, x0 + COLS * size - 0.4, WALL - 0.3, 8);
    this.head = new Sign(6, 0.56, t.wall, { back: '#26203a', color: '#ffd98a', max: 0.66, weight: 700 }, 120);
    this.head.position.set(x0 + 2.5 * size, up0 + 1.15, WALL);
    const rng = makeRng(5);
    for (let i = 0; i < COLS * ROWS; i++) {
      const photo = new Photo(size - 0.16, SIDE);
      photo.show(draw({ subject: 'clock', hour: i === ODD ? ODD_HOUR : 0 }, rng));
      const [x, up] = [x0 + (i % COLS) * size, up0 - Math.floor(i / COLS) * size];
      photo.position.set(x, up, WALL);
      f.add(photo);
      const thing: Thing = {
        name: `clock ${i}`, box: f.area(x, up - size / 2 + 0.06, WALL, size - 0.12, size - 0.12, 0.2), reach: 13,
        hint: () => (this.search ? t.found : null), use: () => this.search?.(i),
      };
      game.things.add(thing);
      this.wall.push({ photo, thing });
    }
    f.add(this.order, this.head);
    // A crate, a globe and a big key.
    f.box(10.4, 0.7, -5.4, 1.6, 1.4, 1.4, '#9a3038');
    f.round(10.4, 1.9, -5.4, 1, 0.9, '#4a9c95');
    f.box(10.4, 1.5, -5.4, 0.9, 0.1, 0.9, '#edc35a');
    f.stop(9.8, -6, 11, -4.8, 3);
    f.place();

    this.send = this.knob(-3.4, -5.8, t.order);
    this.three = this.knob(-3.4, -5.8, t.order);
    this.feed = this.knob(0.4, -5.8, t.feedButton, '#3f9a5f');
    this.again = this.knob(-3.4, -5.8, t.order);
    this.door = this.knob(-3.4, -5.8, t.signButton);
    this.write(t.six);
    easel.prepare('second');
  }
  private write(words: string): void {
    this.order.show([line(words, 'bold')]);
  }
  /** Three pictures for one order, one after the other. */
  private async paint(wish: Wish, painter: PainterName): Promise<void> {
    const { game, results } = this;
    for (const p of results) p.wipe();
    const all: Painting[] = SEEDS.map((seed) => easel.paint(wish, seed, painter));
    for (const [i, p] of all.entries()) {
      for (let s = 0; s <= STEPS; s += 2) {
        const [dots] = await Promise.all([p.step(s), game.wait(0.05)]);
        results[i]!.show(dots);
      }
      game.sound.tick(0.4 + i * 0.2);
    }
  }
  private find(): Promise<number> {
    return new Promise((ok) => (this.search = ok));
  }

  protected override async lesson(): Promise<void> {
    if (this.done) return;
    const { game } = this;
    void this.tell('propstore.intro');
    await this.pressed(this.send);
    await this.paint(clock(6), 'first');
    await this.tell('propstore.ten');

    this.next(2, t.other);
    this.write(t.three);
    await this.pressed(this.three);
    await this.paint(clock(3), 'first');
    await this.tell('propstore.tenAgain');

    this.next(3, t.find);
    void this.tell('propstore.find');
    for (;;) {
      const i = await this.find();
      if (i === ODD) break;
      game.sound.no();
      void this.tellNow('propstore.notThat');
    }
    this.search = null;
    game.sound.good();
    await this.tellNow('propstore.why');

    this.next(4, t.feed);
    await this.pressed(this.feed);
    game.sound.swallow();
    this.head.say(t.learning);
    const rng = makeRng(9);
    for (const [i, { photo }] of this.wall.entries()) {
      photo.show(draw({ subject: 'clock', hour: 1 + (i * 5) % 12 }, rng));
      game.sound.tick(i / this.wall.length);
      await game.wait(0.07);
    }
    void this.tell('propstore.fed');
    this.say = t.again;
    this.write(t.six);
    await this.pressed(this.again);
    await this.paint(clock(6), 'second');
    game.sound.win();
    await this.tell('propstore.six');

    this.next(5, t.signs);
    this.write(t.sign);
    await this.pressed(this.door);
    await this.paint(SIGN, 'second');
    await this.tell('propstore.signs');
    this.next(6, t.signs);
    await this.quiz(text.four.quiz.propstore, 0.5);
    game.finish(this);
  }
  override enter(): void {
    super.enter();
    if (this.done && !this.results[0]!.dots) void this.paint(clock(6), 'second');
  }
}
