/** The player's own desk: a request for real life, made of four parts. It never leaves the browser. */
import { secretsIn } from '../../data/private.ts';
import { Card3, ROW } from '../../parts/cards.ts';
import { PushButton } from '../../parts/parts.ts';
import type { VillageLife } from '../../parts/village-life.ts';
import { PLOTS } from '../../places/village.ts';
import { text } from '../../text/lang.ts';
import type { Game } from '../../world/game.ts';
import { type Block, line, Paper } from '../../world/paper.ts';
import { Sign } from '../../world/signs.ts';
import { Place } from '../place.ts';

const t = text.two.desk;
export type Drawer = keyof typeof t.parts;
const DRAWERS = Object.keys(t.parts) as Drawer[];

export class Desk extends Place<VillageLife> {
  /** What the player has written. Only in the memory of this page. */
  readonly written: Record<Drawer, string> = { what: '', who: '', know: '', look: '' };
  private readonly paper: Paper;
  private readonly cards: Record<Drawer, Card3>;
  private readonly copy: PushButton;
  private readonly example: PushButton;
  private readonly clear: PushButton;
  private isExample = false;
  private warned = false;

  constructor(game: Game, life: VillageLife) {
    super(game, life, { id: 'desk', name: t.name, card: text.two.cards.desk, plot: PLOTS.desk, steps: 3, say: t.first });
    const f = this.frame;
    f.house(-9, -17, 18, 6, 7, 'h1', 'clay', { door: -7, windows: [7] });
    f.stop(-9, -17, 8, -12, 11);
    f.box(0, 3.95, -10.86, 9.8, 4.9, 0.14, '#7c543b');
    const head = new Sign(9.4, 0.5, t.head, { color: '#fbf4e6', max: 0.66, weight: 700, align: 'left' }, 120);
    head.position.set(0, 6.05, -10.77);
    this.paper = new Paper(9.4, 3.9, { back: '#fbf4e6', size: 0.075 }, 130);
    this.paper.position.set(0, 3.82, -10.77);
    const stays = new Sign(9.4, 0.32, t.stays, { color: '#f0d9a8', max: 0.7, align: 'left' }, 120);
    stays.position.set(0, 1.68, -10.77);
    f.add(head, this.paper, stays);
    // A writing desk below the board, with a lamp and a plant.
    f.box(0, 0.86, -9.6, 7, 0.12, 1.3, '#c99a63');
    for (const x of [-3, 3]) f.box(x, 0.4, -9.6, 0.9, 0.8, 1.1, '#8d6247');
    f.box(2.9, 1.1, -9.7, 0.08, 0.5, 0.08, '#47525f');
    f.light(2.9, 1.42, -9.7, 0.44, 0.3, 0.44, '#ffdf98');
    f.round(-3, 1.06, -9.7, 0.34, 0.3, '#d0714f');
    f.box(-3, 1.36, -9.7, 0.44, 0.36, 0.44, '#6d9159', [0, 0.6, 0]);
    f.stop(-3.4, -10.2, 3.4, -9, 2);

    this.cards = Object.fromEntries(DRAWERS.map((d, i) => [d, new Card3(f, -5.1 + i * 3.4, ROW, 3, d, t.parts[d].name, () => t.open, () => this.open(d))])) as Record<Drawer, Card3>;
    this.example = this.button(-8.4, -5.4, t.example, '#edc35a', () => this.showExample());
    this.copy = this.button(8.4, -5.4, t.copy, '#d0714f', () => void this.take());
    this.clear = this.button(8.4, -8.2, t.clear, '#6c86b8', () => this.empty());
    f.place();
    this.write();
  }

  /** The request as it is copied: every drawer is one paragraph. */
  get request(): string {
    return DRAWERS.map((d) => this.written[d].trim()).filter(Boolean).join('\n\n');
  }
  private write(): void {
    const all = DRAWERS.filter((d) => this.written[d].trim());
    const secrets = this.isExample ? [] : secretsIn(this.request);
    const blocks: Block[] = all.flatMap((d, i) => this.written[d].trim().split(/\n+/).map((p, k) => line(p, 'plain', { above: i && !k ? 0.5 : 0 })));
    if (secrets.length) blocks.push(line(`${t.private} ${secrets.map((s) => t.found[s]).join(', ')}.`, 'gap', { above: 0.8 }));
    this.paper.show(all.length ? blocks : [line(t.empty, 'soft')]);
    for (const d of DRAWERS) this.cards[d].choose(all.includes(d));
    this.copy.show(all.length > 0);
    this.clear.show(all.length > 0);
    if (secrets.length && !this.warned) {
      this.warned = true;
      void this.tellNow('desk.private');
    }
    if (!secrets.length) this.warned = false;
  }

  private open(d: Drawer): void {
    const { game } = this;
    const p = t.parts[d];
    game.sound.button();
    game.layer(() => game.ui.write({
      name: p.name, hint: p.hint, value: this.isExample ? '' : this.written[d], ok: t.ok, note: t.stays,
      onDone: (value) => {
        if (this.isExample && value.trim()) this.forget();
        if (!this.isExample) this.written[d] = value;
        game.play();
        this.write();
        this.progress();
      },
    }));
  }
  private progress(): void {
    if (this.done || !this.request) return;
    const many = DRAWERS.filter((d) => this.written[d].trim()).length;
    if (many === 1 && this.step === 1) {
      this.next(2, t.more);
      void this.tell('desk.more');
    } else if (many > 1 && this.step < 3) {
      this.next(3, t.more);
      void this.tell('desk.ready');
    }
  }
  private forget(): void {
    for (const d of DRAWERS) this.written[d] = '';
    this.isExample = false;
  }
  private empty(): void {
    this.forget();
    this.write();
  }
  private showExample(): void {
    this.isExample = true;
    for (const d of DRAWERS) this.written[d] = t.parts[d].hint.replace(/^[^:]+: /, '');
    this.write();
    void this.tellNow('desk.example');
    if (!this.done) this.next(3, t.more);
  }

  private async take(): Promise<void> {
    const { game, request } = this;
    try {
      await navigator.clipboard.writeText(request);
      game.ui.toast(t.copied, 3);
    } catch {
      game.layer(() => game.ui.write({ name: t.head, hint: t.byHand, value: request, ok: text.ui.close, note: t.stays, onDone: () => game.play() }));
    }
    if (this.done) return;
    await this.tellNow('desk.copied');
    game.finish(this);
  }

  protected override get after(): string {
    return this.life.next ? `${t.done} ${this.life.after}` : this.life.after;
  }
  protected override async lesson(): Promise<void> {
    for (const c of Object.values(this.cards)) c.show(true);
    this.example.show(true);
    if (!this.done) await this.tell('desk.intro');
  }
}
