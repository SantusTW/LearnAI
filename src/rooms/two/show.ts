/** The painter: what nobody can describe, one example shows. And an answer can have any shape. */
import { Board } from '../../parts/board.ts';
import { Pick, ROW } from '../../parts/cards.ts';
import type { VillageLife } from '../../parts/village-life.ts';
import { PLOTS } from '../../places/village.ts';
import { CARDS, EXAMPLE, type Shape, SHAPES, SHOPPING } from '../../data/requests.ts';
import { pack, text } from '../../text/lang.ts';
import type { Game } from '../../world/game.ts';
import { line } from '../../world/paper.ts';
import { Place } from '../place.ts';

const t = text.two.show;
type Guess = keyof typeof t.guesses;
type Fit = keyof typeof t.fits;
type Way = keyof typeof t.buttons;

export class Show extends Place<VillageLife> {
  readonly board: Board;
  private readonly guesses: Pick<Guess>;
  private readonly fits: Pick<Fit>;
  private readonly ways: Pick<Way>;
  private readonly shapes: Pick<Shape>;

  constructor(game: Game, life: VillageLife) {
    super(game, life, { id: 'show', name: t.name, card: text.two.cards.show, plot: PLOTS.show, steps: 5, say: t.first });
    const f = this.frame;
    f.house(-9, -17, 18, 5, 8, 'h5', 'walnut', {});
    f.stop(-9, -17, 8, -13, 12);
    this.board = new Board(f, 0, -9.5);
    // Easels with pictures, and pots of paint.
    for (const [x, z, a, b, turn] of [[-9.4, -7, '#8fc4cc', '#edc35a', 0.35], [9.3, -7.4, '#e09aa0', '#3d8a84', -0.35]] as const) {
      for (const s of [-0.6, 0.6]) f.box(x + s, 1.2, z - 0.1, 0.1, 2.4, 0.1, '#b48450', [-0.12, turn, 0]);
      f.box(x, 1.7, z, 1.7, 1.4, 0.1, '#fbf4e6', [-0.12, turn, 0]);
      f.box(x, 1.95, z + 0.07, 1.4, 0.6, 0.04, a, [-0.12, turn, 0]);
      f.box(x, 1.4, z + 0.13, 1.4, 0.5, 0.04, b, [-0.12, turn, 0]);
      f.stop(x - 0.8, z - 0.4, x + 0.8, z + 0.3, 3);
    }
    ['#d0714f', '#4a9c95', '#edc35a', '#a583b5', '#6c86b8'].forEach((c, i) => {
      const [x, z] = [8.3 + (i % 3) * 0.62, -5.6 + Math.floor(i / 3) * 0.6];
      f.round(x, 0.2, z, 0.46, 0.4, '#fbf4e6');
      f.round(x, 0.41, z, 0.38, 0.03, c);
    });
    const row = (wide: number) => (i: number, of: number) => (i - (of - 1) / 2) * (wide + 0.5);
    this.guesses = new Pick(f, ROW, 3.2, t.guesses, t.take, row(3.2));
    this.fits = new Pick(f, ROW, 3.7, t.fits, t.take, row(3.7));
    this.ways = new Pick(f, ROW, 3.9, t.buttons, t.take, row(3.9));
    this.shapes = new Pick(f, ROW, 3.4, t.shapes, t.pour, row(3.4));
    f.place();
    this.order(false);
  }

  /** What the player has to do as the AI. This part is a game and was written by us. */
  private order(example: boolean): void {
    this.board.request.show([line(t.orderHead, 'soft', { size: 0.8 }), line(t.order, 'bold'),
      ...(example ? [line(t.exampleHead, 'soft', { size: 0.8, above: 0.8 }), line(t.example1[0]!), line(t.example1[1]!, 'mark')] : [])]);
    this.board.note([line(t.need, 'bold', { size: 1.25 })]);
  }

  protected override async lesson(): Promise<void> {
    if (this.done) return;
    const { board } = this;
    void this.tell('show.intro');
    await this.guesses.next('a', 'b', 'c');
    this.game.sound.no();
    await this.tellNow('show.no');
    this.guesses.hide();

    this.next(2, t.example);
    this.order(true);
    void this.tell('show.example');
    for (;;) {
      const pick = await this.fits.next('plain', 'right', 'polite');
      if (pick === 'right') break;
      this.game.sound.no();
      void this.tellNow(pick === 'plain' ? 'show.easy.plain' : 'show.easy.polite');
    }
    this.game.sound.good();
    await this.tellNow('show.easy.right');
    this.fits.hide();

    this.next(3, t.real);
    board.clear();
    board.request.show([line(CARDS)]);
    void this.tell('show.real');
    const sent = new Set<Way>();
    while (sent.size < 2) {
      const way = await this.ways.next('without', 'with');
      const again = sent.has(way);
      sent.add(way);
      board.request.show(way === 'with' ? [{ runs: [{ text: `${CARDS} ` }, { text: EXAMPLE, ink: 'mark' }] }] : [line(CARDS)]);
      await board.reply(way === 'with' ? 'cards-example' : 'cards');
      const told = this.tellNow(way === 'with' ? 'show.with' : 'show.without');
      if (sent.size === 2 && !again) await told;
    }
    this.ways.hide();

    this.next(4, t.shape);
    board.request.show([line(t.list, 'soft', { size: 0.8 }), line(SHOPPING)]);
    board.clear();
    void this.tell('show.shape');
    const seen = new Set<Shape>();
    const all = Object.keys(SHAPES) as Shape[];
    while (seen.size < all.length) {
      const s = await this.shapes.next(...all);
      seen.add(s);
      board.request.show([{ runs: [{ text: SHAPES[s], ink: 'mark' }, { text: ` ${SHOPPING}` }] }]);
      await board.reply(`shape-${s}`, pack.requests.marks.honest);
    }
    await this.tellNow('show.shapeDone');
    this.shapes.hide();
    this.next(5, t.shape);
    await this.quiz(text.two.quiz.show, 0.4);
    this.game.finish(this);
  }
  override openWay(instantly: boolean): void {
    if (instantly) {
      this.board.request.show([{ runs: [{ text: `${CARDS} ` }, { text: EXAMPLE, ink: 'mark' }] }]);
      this.board.replyNow('cards-example');
    }
    super.openWay(instantly);
  }
}
