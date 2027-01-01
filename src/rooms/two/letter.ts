/** The kitchen: a question about somebody the AI has never heard of, without and with the letter. */
import { Group } from 'three';
import { Board } from '../../parts/board.ts';
import { Pick, ROW } from '../../parts/cards.ts';
import { box } from '../../parts/parts.ts';
import type { VillageLife } from '../../parts/village-life.ts';
import { PLOTS } from '../../places/village.ts';
import { type Ask, LETTER, QUESTIONS } from '../../data/requests.ts';
import { text } from '../../text/en.ts';
import type { Game, Thing } from '../../world/game.ts';
import { line, type Mark, runsOf } from '../../world/paper.ts';
import { Place } from './place.ts';

const t = text.two.letter;
export const MARKS: Record<string, readonly Mark[]> = {
  'ask-eat': ['I don\'t know'], 'ask-eat-letter': ['any nuts, not even a little'],
  'ask-cake': [['chocolate fudge cake', 'gap']], 'ask-cake-letter': ['nut-free', 'checking every ingredient label'],
  'ask-colour-letter': ['The letter doesn\'t say'],
};
/** The sentences in the letter that the answers come from. */
const SOURCE: Partial<Record<Ask, string>> = { eat: 'he must not eat any nuts, not even a little', cake: 'he must not eat any nuts, not even a little' };

export class Letter extends Place {
  readonly board: Board;
  private readonly questions: Pick<Ask>;
  private readonly sheet = new Group();
  private readonly onTable: Thing;
  private readonly shelf: Thing;
  /** The letter stands on the board. */
  there = false;
  private placed: (() => void) | null = null;

  constructor(game: Game, life: VillageLife) {
    super(game, life, { id: 'letter', name: t.name, card: text.two.cards.letter, plot: PLOTS.letter, steps: 6, say: t.eat });
    const f = this.frame;
    f.house(-9, -17, 18, 5, 8, 'cream', 'clay', {});
    f.stop(-9, -17, 8, -13, 12);
    this.board = new Board(f, 0, -9.5, { left: 5.6, right: 5.8 });
    // An oven, and a kitchen table with everything for a cake.
    f.box(-9.2, 0.8, -7.4, 1.8, 1.6, 1.3, '#55616f');
    f.box(-9.2, 0.75, -6.72, 1.2, 0.8, 0.06, '#26303a');
    f.light(-9.2, 0.7, -6.68, 0.9, 0.5, 0.06, '#ffb36b');
    f.box(-9.2, 3, -7.8, 0.5, 2.8, 0.5, '#47525f');
    f.stop(-10, -8, -8.4, -6.8, 3);
    f.box(8.6, 0.92, -5.6, 3, 0.12, 1.5, '#c99a63');
    for (const x of [7.3, 9.9]) for (const z of [-6.2, -5]) f.box(x, 0.44, z, 0.14, 0.88, 0.14, '#8a5f34');
    f.stop(7.3, -6.3, 9.9, -4.9, 1);
    f.round(9.5, 1.14, -5.8, 0.7, 0.32, '#fbf4e6');
    for (const [x, c] of [[9.4, '#f3d9c0'], [9.6, '#fbf4e6']] as const) f.round(x, 1.32, -5.8 + (x - 9.5), 0.2, 0.16, c);
    f.box(9.5, 1.2, -5.1, 0.4, 0.44, 0.3, '#d3bd95');
    f.box(7.4, 1.06, -6, 0.3, 0.14, 0.3, '#edc35a');
    this.questions = new Pick(f, ROW, 3.4, t.questions, t.ask, (i) => -4.6 + i * 3.8);

    // The letter: an envelope with a sheet in it.
    const paper = box(0.62, 0.03, 0.84, '#fffaf0');
    const back = box(0.74, 0.02, 0.56, '#9fd0d6');
    back.position.set(0.02, -0.03, 0.2);
    this.sheet.add(back, paper);
    for (let i = 0; i < 5; i++) {
      const l = box(0.46, 0.01, 0.04, '#8b95a1');
      l.position.set(0, 0.02, -0.28 + i * 0.13);
      this.sheet.add(l);
    }
    const home = () => {
      f.add(this.sheet);
      this.sheet.position.set(8.2, 1.04, -5.35);
      this.sheet.rotation.set(0, 0.25, 0);
      this.sheet.scale.setScalar(1);
    };
    home();
    this.onTable = {
      name: 'letter', box: f.area(8.2, 0.9, -5.35, 1, 0.5, 1), reach: 9,
      hint: () => (this.placed && !game.held ? t.lift : null),
      use: () => {
        game.take({ kind: 'letter', id: 'letter', name: t.item, object: this.sheet, size: 0.5, putBack: home, read: () => ({ name: t.item, lines: [LETTER] }) });
        this.sheet.rotation.set(1.1, 0, 0);
        this.say = t.put;
      },
    };
    this.shelf = {
      name: 'board', box: f.area(-3, 1.75, -9.4, 6, 4.1, 0.5), reach: 14,
      hint: () => (this.placed && game.held?.kind === 'letter' ? t.place : null),
      use: () => {
        game.release();
        this.sheet.removeFromParent();
        this.there = true;
        game.sound.good();
        this.write(null);
        const done = this.placed;
        this.placed = null;
        done?.();
      },
    };
    game.things.add(this.onTable);
    game.things.add(this.shelf);
    f.place();
    this.write(null);
  }

  private write(q: Ask | null): void {
    const ask = q ? [line(QUESTIONS[q], 'bold', { size: 1.1 })] : [];
    this.board.request.show(this.there
      ? [line(t.with, 'soft', { size: 0.72 }), { runs: runsOf(LETTER, [(q && SOURCE[q]) ?? '']), size: 0.8 }, ...ask.map((b) => ({ ...b, above: 0.7 }))]
      : [...ask, line(t.empty, 'soft', { size: 0.72, above: ask.length ? 1 : 0 })]);
  }
  private async ask(...from: Ask[]): Promise<Ask> {
    const q = await this.questions.next(...from);
    this.write(q);
    const id = `ask-${q}${this.there ? '-letter' : ''}`;
    await this.board.reply(id, MARKS[id]);
    return q;
  }

  protected override async lesson(): Promise<void> {
    if (this.done) return;
    void this.tell('letter.intro');
    await this.ask('eat');
    void this.tellNow('letter.unknown');
    this.next(2, t.cake);
    await this.ask('cake');
    await this.tellNow('letter.risky');

    this.next(3, t.take);
    this.questions.hide();
    const put = new Promise<void>((ok) => (this.placed = ok));
    void this.tell('letter.take');
    await put;
    this.next(4, t.again);
    this.board.clear();
    void this.tellNow('letter.there');
    const asked = new Set<Ask>();
    while (asked.size < 2) {
      const q = await this.ask('eat', 'cake');
      const first = !asked.has(q);
      asked.add(q);
      if (!first) continue;
      const told = this.tellNow(q === 'eat' ? 'letter.nuts' : 'letter.safe');
      if (asked.size === 2) await told;
    }
    this.next(5, t.colour);
    void this.tell('letter.colour');
    await this.ask('colour');
    await this.tellNow('letter.honest');
    this.questions.hide();
    this.next(6, t.colour);
    await this.quiz(text.two.quiz.letter, 0.4);
    this.game.finish(this);
  }
  override openWay(instantly: boolean): void {
    if (instantly) {
      this.there = true;
      this.sheet.removeFromParent();
      this.write('cake');
      this.board.replyNow('ask-cake-letter', MARKS['ask-cake-letter']);
    }
    super.openWay(instantly);
  }
}
