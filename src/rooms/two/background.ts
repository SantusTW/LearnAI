/** The post office: an invitation, written by a real AI that at first knows nothing about the party. */
import { Board } from '../../parts/board.ts';
import { Card3, ROW } from '../../parts/cards.ts';
import type { VillageLife } from '../../parts/village-life.ts';
import { PLOTS } from '../../places/village.ts';
import { type Fact, FACTS, INVITE, inviteId } from '../../data/requests.ts';
import { text } from '../../text/en.ts';
import type { Game } from '../../world/game.ts';
import type { Mark, Run } from '../../world/paper.ts';
import { Place } from './place.ts';

const t = text.two.background;
const FACT_IDS = Object.keys(FACTS) as Fact[];
/** What the AI had to leave open, or got wrong because nobody had told it. */
export const HOLES: readonly Mark[] = ['my birthday party', 'her birthday party', '[date]', '[time]', '[address]', '[name/number]', '[name/phone]', '[to be added]', 'Date:', 'Time:', 'Place:'].map((m) => [m, 'gap'] as const);
/** What can only come from the player. */
export const KNOWN: Record<Fact, readonly string[]> = {
  who: ['Grandma Rosa\'s 80th birthday', 'Rosa\'s 80th birthday', 'my grandmother', 'a wonderful woman'],
  where: ['Saturday at 3 pm', 'under the big lime tree on the village square'],
  why: ['For thirty years she drove our little village train', 'Rosa drove our little village train for thirty years', 'bring a memory of a ride with her', 'All aboard', 'our favourite driver'],
};
export const marksFor = (facts: readonly Fact[]): Mark[] => [...facts.flatMap((f) => KNOWN[f]), ...HOLES];

export class Background extends Place {
  readonly told = new Set<Fact>();
  readonly board: Board;
  private readonly cards: Record<Fact, Card3>;
  private readonly send;
  private busy = false;

  constructor(game: Game, life: VillageLife) {
    super(game, life, { id: 'background', name: t.name, card: text.two.cards.background, plot: PLOTS.background, steps: 3, say: t.first });
    const f = this.frame;
    f.house(-9, -17, 18, 5, 8, 'h6', 'slate', {});
    f.stop(-9, -17, 8, -13, 12);
    this.board = new Board(f, 0, -9.5);
    // A letter box, and sacks full of letters.
    f.box(-8.6, 0.9, -7.2, 1, 1.8, 0.8, '#edc35a');
    f.round(-8.6, 1.8, -7.2, 1, 0.8, '#edc35a', [Math.PI / 2, 0, 0]);
    f.box(-8.6, 1.4, -6.78, 0.6, 0.12, 0.04, '#26303a');
    f.stop(-9, -7.5, -8.2, -6.9, 3);
    for (const [x, z, h] of [[8.2, -7.6, 1.3], [9.3, -6.9, 1], [9.5, -8.2, 1.2]] as const) {
      f.box(x, h / 2, z, 0.95, h, 0.85, '#d3bd95', [0, x, 0]);
      for (let i = 0; i < 4; i++) f.box(x + (i - 1.5) * 0.2, h + 0.08, z + ((i * 7) % 3) * 0.12 - 0.1, 0.44, 0.32, 0.04, i % 2 ? '#fbf4e6' : '#f3d9c0', [0.2, i, 0.3]);
      f.stop(x - 0.4, z - 0.4, x + 0.4, z + 0.4, 2);
    }
    const hint = (c: Card3) => (this.busy ? null : c.on ? t.remove : t.add);
    this.cards = Object.fromEntries(FACT_IDS.map((id, i) => [id, new Card3(f, -4.9 + i * 3.7, ROW, 3.3, id, t.facts[id], hint, (c) => this.toggle(id, c))])) as Record<Fact, Card3>;
    this.send = this.knob(6.4, -5.2, text.two.board.send);
    f.place();
    this.write();
  }

  private toggle(id: Fact, c: Card3): void {
    if (this.busy) return;
    if (this.told.has(id)) this.told.delete(id);
    else this.told.add(id);
    c.choose(this.told.has(id));
    this.game.sound[c.on ? 'lift' : 'putBack']();
    this.write();
  }
  private get facts(): Fact[] {
    return FACT_IDS.filter((f) => this.told.has(f));
  }
  /** Word for word what the AI was asked. */
  private write(): void {
    const runs: Run[] = [{ text: INVITE }];
    for (const f of this.facts) runs.push({ text: ' ' }, { text: FACTS[f], ink: 'mark' });
    this.board.request.show([{ runs }]);
  }
  private async ask(): Promise<void> {
    this.busy = true;
    await this.board.reply(inviteId(this.facts), marksFor(this.facts));
    this.busy = false;
  }

  protected override async lesson(): Promise<void> {
    if (this.done) return;
    void this.tell('background.intro');
    await this.pressed(this.send);
    await this.ask();
    await this.tellNow('background.holes');

    this.next(2, t.more);
    for (const c of Object.values(this.cards)) c.show(true);
    void this.tell('background.task');
    let first = true;
    for (;;) {
      await this.pressed(this.send);
      await this.ask();
      const left = FACT_IDS.length - this.told.size;
      if (left === 0) break;
      if (this.told.size) this.say = t.left(left);
      if (this.told.size && first) {
        first = false;
        void this.tellNow('background.some');
      }
    }
    for (const c of Object.values(this.cards)) c.show(false);
    this.game.sound.good();
    await this.tellNow('background.good');
    this.next(3, t.first);
    await this.quiz(text.two.quiz.background, 0.4);
    this.game.finish(this);
  }
  override openWay(instantly: boolean): void {
    if (instantly) {
      for (const f of FACT_IDS) this.told.add(f);
      this.write();
      this.board.replyNow(inviteId(FACT_IDS), marksFor(FACT_IDS));
    }
    super.openWay(instantly);
  }
}
