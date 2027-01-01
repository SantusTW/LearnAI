/** The town hall: a whole plan at once falls over. Step by step, every mistake is found in time. */
import { Group, Vector3 } from 'three';
import { Board } from '../../parts/board.ts';
import { Pick, ROW } from '../../parts/cards.ts';
import { box } from '../../parts/parts.ts';
import { discard } from '../../parts/tools.ts';
import type { VillageLife } from '../../parts/village-life.ts';
import { PLOTS } from '../../places/village.ts';
import { type Change, CHANGES, SPEECH, WHOLE_PLAN } from '../../data/requests.ts';
import { text } from '../../text/en.ts';
import type { Game } from '../../world/game.ts';
import { line, type Mark } from '../../world/paper.ts';
import { Sign } from '../../world/signs.ts';
import { Place } from './place.ts';

const t = text.two.steps;
/** What nobody had told the AI. */
export const GUESSED: readonly Mark[] = ['at home', 'about 20 guests', '1–4 pm', '$250–400', 'a warm main dish', 'the weekend nearest her birthday'].map((m) => [m, 'gap'] as const);
export const JOKES: Partial<Record<string, readonly Mark[]>> = {
  speech: [['Naturally, the cake is running late.', 'gap']],
  'speech-better': [['Please try not to tell us how to drive.', 'gap']],
  'speech-exact': ['All aboard!'],
};
const TOWER = [7.6, -7.4] as const;
const BLOCK = 1.05;
const COLORS = ['#4a9c95', '#edc35a', '#6c86b8', '#d0714f', '#a583b5'];

export class Steps extends Place {
  override readonly pipAt = [9.9, -4.6] as const;
  readonly board: Board;
  /** What is standing there now, from the bottom up. */
  readonly tower: { body: Group; says: string; sign: Sign }[] = [];
  private readonly send;
  private readonly check;
  private readonly verdict: Pick<'right' | 'wrong'>;
  private readonly changes: Pick<Change>;

  constructor(game: Game, life: VillageLife) {
    super(game, life, { id: 'steps', name: t.name, card: text.two.cards.steps, plot: PLOTS.steps, steps: 5, say: t.first });
    const f = this.frame;
    // The town hall with its little tower and a clock.
    f.house(-10, -17, 15, 5, 8, 'h7', 'slate', {});
    f.stop(-10, -17, 4, -13, 12);
    f.fill(-4, 8, -16, -2, 12, -14, 'cream');
    f.fill(-5, 13, -17, -1, 13, -13, 'slate');
    f.fill(-4, 14, -16, -2, 14, -14, 'slate');
    f.round(-2.5, 11, -12.95, 1.7, 0.16, '#fbf4e6', [Math.PI / 2, 0, 0]);
    f.box(-2.5, 11.3, -12.84, 0.1, 0.6, 0.05, '#26303a');
    f.box(-2.25, 11, -12.84, 0.5, 0.1, 0.05, '#26303a');
    this.board = new Board(f, -2.4, -9.5, { left: 4.2, right: 7, letters: 0.066 });
    // Where the tower stands.
    f.round(TOWER[0], 0.08, TOWER[1], 4, 0.16, '#d3bd95');
    f.stop(TOWER[0] - 1.3, TOWER[1] - 0.8, TOWER[0] + 1.3, TOWER[1] + 0.8, 7);
    const ours = new Sign(3.6, 0.3, t.ours, { color: '#26303a', back: '#fbf4e6', max: 0.64 }, 130);
    ours.position.set(TOWER[0], 0.36, TOWER[1] + 1.5);
    f.add(ours);
    this.send = this.knob(4.9, -4.9, text.two.board.send);
    this.check = this.knob(4.9, -4.9, t.checkIt);
    this.verdict = new Pick(f, ROW, 3.2, { right: t.right, wrong: t.wrong }, t.checkIt, (i) => -4.4 + i * 3.8);
    this.changes = new Pick(f, ROW, 4.6, t.changes, t.write, (i) => -5 + i * 5.1);
    f.place();
    this.board.request.show([line(WHOLE_PLAN)]);
  }

  // --- the tower ---------------------------------------------------------------

  private async stack(says: string): Promise<void> {
    const { game } = this;
    const i = this.tower.length;
    const body = new Group();
    body.add(box(2.7, BLOCK - 0.05, 1.5, COLORS[i % COLORS.length]!));
    const sign = new Sign(2.6, BLOCK - 0.3, says, { back: '#fbf4e6', max: 0.46, weight: 700 }, 130);
    sign.position.z = 0.77;
    body.add(sign);
    const to = new Vector3(TOWER[0], 0.2 + BLOCK * (i + 0.5), TOWER[1]);
    this.frame.add(body);
    this.tower.push({ body, says, sign });
    void this.life.pip.hop(1, 0.5);
    game.sound.lift();
    await game.tween(0.5, (k) => body.position.set(to.x + (1 - k) * 2.2, to.y + Math.sin(k * Math.PI) * 1.4 + (1 - k) * -0.6, to.z + (1 - k) * 1.6));
    game.sound.plank(i * 2);
  }
  /** The lowest block slips away, and the rest comes down. */
  private async fall(): Promise<void> {
    const { game } = this;
    const all = this.tower.splice(0);
    game.sound.rumble(1);
    await game.tween(0.7, (k) => all.forEach(({ body }, i) => (body.rotation.z = Math.sin(k * 30) * 0.02 * (i + 1))), (k) => k);
    game.sound.shatter();
    const from = all.map(({ body }) => body.position.clone());
    await game.tween(1, (k) => all.forEach(({ body }, i) => {
      const a = from[i]!;
      const side = i % 2 ? 1 : -1;
      body.position.set(a.x + side * k * (0.8 + i * 0.5), Math.max(0.5, a.y - (a.y - 0.5) * k * k), a.z + k * (0.3 + i * 0.35));
      body.rotation.set(k * (i + 1) * 0.5, k * side * 0.6, side * k * (1.2 + i * 0.3));
    }), (k) => k);
    game.sound.thump();
    await game.wait(0.8);
    await game.tween(0.4, (k) => all.forEach(({ body }) => body.scale.setScalar(Math.max(0.01, 1 - k))));
    for (const { body } of all) discard(body);
  }
  private correct(says: string): void {
    const last = this.tower[this.tower.length - 1]!;
    last.says = says;
    last.sign.say(says, { back: '#b9e08f' });
    this.game.sound.good();
  }

  protected override async lesson(): Promise<void> {
    if (this.done) return;
    const { board, game } = this;
    void this.tell('steps.intro');
    await this.pressed(this.send);
    await board.reply('plan', GUESSED);
    await this.tellNow('steps.guess');

    this.next(2, t.check);
    void this.tell('steps.tower');
    for (const g of t.guesses) await this.stack(g);
    await this.pressed(this.check);
    await this.fall();
    await this.tellNow('steps.fall');

    this.next(3, t.slow);
    const facts = [line(t.facts, 'soft', { size: 0.9 }), ...t.list.map((l) => ({ ...line(l, 'bold'), bullet: 'dot' as const, above: 0.3 }))];
    board.request.show(facts);
    void this.tell('steps.slow');
    for (const [i, b] of t.blocks.entries()) {
      board.note([line(t.step(i + 1, t.blocks.length), 'soft'), line(b.says, 'bold', { size: 2, above: 0.6 })]);
      await this.stack(b.says);
      for (;;) {
        const says = await this.verdict.next('right', 'wrong');
        if ((says === 'right') === b.right) break;
        game.sound.no();
        void this.tellNow(b.right ? 'steps.rightNo' : 'steps.wrongOk');
      }
      if (b.fixed) {
        this.correct(b.fixed);
        board.note([line(t.step(i + 1, t.blocks.length), 'soft'), line(b.fixed, 'mark', { size: 2, above: 0.6 })]);
        if (i === 1) void this.tellNow('steps.caught');
      } else game.sound.good();
      await game.wait(0.6);
    }
    this.verdict.hide();
    await this.tellNow('steps.stands');

    this.next(4, t.speech);
    const head = [line(SPEECH, 'plain', { size: 0.86 }), line(t.wishHead, 'soft', { size: 0.8, above: 0.8 }), line(t.wish, 'bold', { size: 0.94 })];
    board.request.show(head);
    await board.reply('speech', JOKES['speech']);
    void this.tell('steps.speech');
    const tried = new Set<Change>();
    while (tried.size < 2) {
      const c = await this.changes.next('better', 'exact');
      const first = !tried.has(c);
      tried.add(c);
      board.request.show([...head, line(CHANGES[c], 'mark', { above: 0.7 })]);
      await board.reply(`speech-${c}`, JOKES[`speech-${c}`]);
      if (!first) continue;
      const last = tried.size === 2;
      const told = this.tellNow(c === 'better' ? (last ? 'steps.betterLast' : 'steps.better') : last ? 'steps.exact' : 'steps.exactFirst');
      if (last) await told;
    }
    this.changes.hide();
    this.next(5, t.speech);
    await this.quiz(text.two.quiz.steps, 0.4);
    game.finish(this);
  }
  override openWay(instantly: boolean): void {
    if (instantly) {
      this.board.request.show([line(SPEECH), line(CHANGES.exact, 'mark', { above: 0.7 })]);
      this.board.replyNow('speech-exact', JOKES['speech-exact']);
    }
    super.openWay(instantly);
  }
}
