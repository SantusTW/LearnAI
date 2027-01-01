/** The evidence room: looking closely is hardly better than a coin. Three questions are. */
import { easel, type Painting } from '../../ai/easel.ts';
import type { Wish } from '../../ai/painter.ts';
import { makeRng } from '../../ai/rng.ts';
import { type Dots, draw, LARGE, photo, type Scene, SIDE } from '../../data/drawings.ts';
import { Pick, ROW } from '../../parts/cards.ts';
import { Photo } from '../../parts/photo.ts';
import type { StudioLife } from '../../parts/studio-life.ts';
import { Buttons } from '../../parts/tools.ts';
import { PLOTS } from '../../places/studio.ts';
import { text } from '../../text/lang.ts';
import type { Game } from '../../world/game.ts';
import { line, Paper } from '../../world/paper.ts';
import { Sign } from '../../world/signs.ts';
import { Place } from '../place.ts';

const t = text.four.evidence;
type Ask = keyof typeof t.cards;
const ASKS = Object.keys(t.cards) as Ask[];
const WALL = -10;
/** Photos are drawn by rules, as if a camera had taken them. The others are painted by the picture AI. */
const PICTURES: readonly ({ photo: Scene } | { painted: Wish; seed: number })[] = [
  { painted: { subject: 'ship', held: 'nothing', night: false }, seed: 3 },
  { photo: { subject: 'lighthouse', night: true } },
  { photo: { subject: 'cat', night: false } },
  { painted: { subject: 'lighthouse', held: 'nothing', night: false }, seed: 12 },
  { photo: { subject: 'ship', night: true } },
  { painted: { subject: 'cat', held: 'nothing', night: true }, seed: 5 },
];
/** Every camera adds a little grain, so that the two kinds cannot be told apart by it. */
function grainy(dots: Dots, seed: number): Dots {
  const rng = makeRng(seed);
  return dots.map((v) => v + (rng() - 0.5) * 22);
}

export class Evidence extends Place<StudioLife> {
  override readonly pipAt = [9.6, -4.4] as const;
  /** How many the player got right by looking, also for the browser tests. */
  right = 0;
  private readonly small = new Photo(5.2, SIDE);
  private readonly large = new Photo(5.2, LARGE);
  private readonly head: Sign;
  private readonly score: Sign;
  private readonly sheet: Paper;
  private readonly start;
  private readonly buttons: Buttons<'photo' | 'painted' | 'real' | 'fake'>;
  private readonly cards: Pick<Ask>;

  constructor(game: Game, life: StudioLife) {
    super(game, life, { id: 'evidence', name: t.name, card: text.four.cards.evidence, plot: PLOTS.evidence, steps: 4, say: t.first });
    const f = this.frame;
    // Steel cabinets with drawers, and a lit table that stands upright.
    f.fill(-12, 0, -16, 11, 6, -14, 'concrete');
    for (let i = 0; i < 9; i++) for (let j = 0; j < 4; j++) {
      const x = -9.6 + i * 2.4;
      f.box(x, 0.9 + j * 1.5, -12.9, 2.1, 1.3, 0.2, (i + j) % 5 ? '#7d8796' : '#6c7686');
      f.box(x, 1.1 + j * 1.5, -12.76, 0.7, 0.14, 0.1, '#26303a');
      f.box(x, 0.7 + j * 1.5, -12.78, 0.9, 0.3, 0.04, '#fbf4e6');
    }
    f.box(-3.6, 4.1, WALL - 0.2, 6, 6.2, 0.3, '#26303a');
    f.light(-3.6, 4.1, WALL - 0.04, 5.7, 5.7, 0.06, '#fff8e6');
    for (const s of [-1, 1]) f.box(-3.6 + s * 2.8, 0.7, WALL - 0.2, 0.4, 1.4, 0.5, '#47525f');
    f.stop(-6.7, WALL - 0.5, -0.5, WALL, 8);
    this.small.position.set(-3.6, 4.1, WALL + 0.02);
    this.large.position.copy(this.small.position);
    this.large.visible = false;
    this.head = new Sign(7.4, 0.66, '', { back: '#26203a', color: '#ffd98a', max: 0.64, weight: 700 }, 120);
    this.head.position.set(-3.6, 7.6, WALL);
    this.score = new Sign(4.4, 0.66, '', { back: '#26203a', color: '#8dff9a', max: 0.64, weight: 700 }, 120);
    this.score.position.set(4.4, 7.1, WALL);
    this.score.visible = false;
    // High enough that the buttons in front of it cover nothing.
    f.box(4.4, 4.4, WALL - 0.16, 7.4, 4.5, 0.16, '#a8743c');
    for (const x of [1.1, 7.7]) f.box(x, 1.8, WALL - 0.2, 0.26, 3.6, 0.3, '#6b4a3a');
    f.stop(0.9, WALL - 0.5, 7.9, WALL - 0.1, 7);
    this.sheet = new Paper(6.9, 4, { size: 0.082, pad: 0.06 }, 130);
    this.sheet.position.set(4.4, 4.4, WALL);
    f.add(this.small, this.large, this.head, this.score, this.sheet);
    // A table with a magnifying glass.
    f.box(-10, 0.9, -5, 2, 0.14, 3, '#7d8796');
    for (const z of [-6.2, -3.8]) f.box(-10, 0.44, z, 1.8, 0.88, 0.14, '#47525f');
    f.round(-10, 1.02, -5.2, 0.8, 0.08, '#edc35a');
    f.round(-10, 1.04, -5.2, 0.64, 0.08, '#cfe9f5');
    f.box(-10, 1.02, -4.5, 0.12, 0.08, 0.8, '#8a5f34');
    f.stop(-10.9, -6.4, -9.1, -3.6, 2);
    f.place();

    this.start = this.knob(-0.4, -6, text.four.start);
    const at = (x: number, label: string, color: string) => {
      const [a, b] = f.at(x, -5.8);
      return { x: a, z: b, label, color, reach: 10 };
    };
    this.buttons = new Buttons(game, f.floor, { photo: at(-2.8, t.photo, '#4a9c95'), painted: at(1.8, t.painted, '#a583b5'), real: at(-2.8, t.real, '#3f9a5f'), fake: at(1.8, t.fake, '#c9443a') });
    this.cards = new Pick(f, ROW, 3, t.cards, t.click);
  }

  /** One photo or painting after the other, and one click for each. */
  private async stare(paintings: readonly (Painting | null)[]): Promise<void> {
    const { game } = this;
    for (const [i, p] of PICTURES.entries()) {
      const isPhoto = 'photo' in p;
      this.head.say(t.of(i + 1, PICTURES.length));
      this.small.show(isPhoto ? grainy(draw(p.photo, makeRng(40 + i)), i) : grainy(await paintings[i]!.whole, i));
      game.sound.type();
      if (((await this.buttons.press('photo', 'painted')) === 'photo') === isPhoto) {
        this.right++;
        game.sound.tick(0.8);
      } else game.sound.tick(0.2);
      await game.wait(0.3);
    }
  }
  /** Three questions for one picture. The answers are written down, one below the other. */
  private async ask(id: 'rosa' | 'cat'): Promise<void> {
    const { game, cards, sheet } = this;
    const c = t.cases[id];
    this.small.visible = false;
    this.large.visible = true;
    this.large.show(photo(id === 'rosa' ? 'paper' : 'captain'));
    this.head.say(c.head);
    sheet.show([]);
    const asked: Ask[] = [];
    while (asked.length < ASKS.length) {
      const a = await cards.next(...ASKS.filter((x) => !asked.includes(x)));
      asked.push(a);
      const blocks = (list: readonly Ask[]) => list.flatMap((x, i) => [line(t.cards[x], 'soft', { size: 0.8, above: i ? 0.5 : 0 }), line(c[x], 'bold')]);
      await sheet.write(game, blocks(asked), 24, blocks([a]));
    }
    cards.hide();
    this.say = t.decide;
    const truth = id === 'cat';
    while (((await this.buttons.press('real', 'fake')) === 'real') !== truth) {
      game.sound.no();
      await this.tellNow('evidence.think');
    }
    game.sound.win();
  }

  protected override async lesson(): Promise<void> {
    if (this.done) return;
    const { game } = this;
    const paintings = PICTURES.map((p) => ('painted' in p ? easel.paint(p.painted, p.seed) : null));
    void this.tell('evidence.intro');
    await this.pressed(this.start);
    this.say = t.look;
    await this.stare(paintings);
    this.score.visible = true;
    this.score.say(t.right(this.right, PICTURES.length));
    await this.tellNow(this.right >= 5 ? 'evidence.many' : this.right >= 3 ? 'evidence.half' : 'evidence.few', 'evidence.coin');

    this.next(2, t.ask);
    void this.tell('evidence.ask');
    await this.ask('rosa');
    await this.tellNow('evidence.rosa');

    this.next(3, t.ask);
    void this.tell('evidence.cat');
    await this.ask('cat');
    await this.tellNow('evidence.catTrue', 'evidence.done');
    this.next(4, t.ask);
    await this.quiz(text.four.quiz.evidence, 0.5);
    game.finish(this);
  }
  override openWay(instantly: boolean): void {
    if (instantly) {
      this.small.visible = false;
      this.large.visible = true;
      this.large.show(photo('captain'));
      this.head.say(t.cases.cat.head);
      this.sheet.show(ASKS.flatMap((x, i) => [line(t.cards[x], 'soft', { size: 0.8, above: i ? 0.5 : 0 }), line(t.cases.cat[x], 'bold')]));
    }
    super.openWay(instantly);
  }
}
