/** A desk of the player's own: a text for real life, made of several cards. It never leaves the browser. */
import { secretsIn } from '../data/private.ts';
import { Card3, ROW } from '../parts/cards.ts';
import type { PushButton } from '../parts/parts.ts';
import type { Story } from '../parts/story.ts';
import type { Frame } from '../places/frame.ts';
import { text, type VoiceId } from '../text/lang.ts';
import type { Game } from '../world/game.ts';
import { type Block, line, Paper } from '../world/paper.ts';
import { Sign } from '../world/signs.ts';
import { Place, type PlaceInfo } from './place.ts';

/** What is written on and around such a desk. */
export interface DeskText<D extends string> {
  /** `title` stands above the part, on the paper and in what is copied. */
  parts: Record<D, { name: string; hint: string; title?: string }>;
  first: string;
  more: string;
  done: string;
  open: string;
  ok: string;
  copy: string;
  clear: string;
  example: string;
  copied: string;
  byHand: string;
  head: string;
  stays: string;
  empty: string;
  private: string;
}
/** The names of the spoken lines of such a place are the same everywhere. */
type Said = 'intro' | 'more' | 'ready' | 'private' | 'copied' | 'example';

export abstract class DeskPlace<S extends Story, D extends string> extends Place<S> {
  /** What the player has written. Only in the memory of this page. */
  readonly written: Record<D, string>;
  private readonly t: DeskText<D>;
  private readonly drawers: readonly D[];
  private readonly paper: Paper;
  private readonly cards: Record<D, Card3>;
  private readonly copy: PushButton;
  private readonly example: PushButton;
  private readonly clear: PushButton;
  private isExample = false;
  private warned = false;

  constructor(game: Game, life: S, info: Omit<PlaceInfo, 'name' | 'steps' | 'say'> & { name: string }, t: DeskText<D>) {
    super(game, life, { ...info, steps: 3, say: t.first });
    this.t = t;
    this.drawers = Object.keys(t.parts) as D[];
    this.written = Object.fromEntries(this.drawers.map((d) => [d, ''])) as Record<D, string>;
    const f = this.frame;
    this.furniture(f);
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

    const middle = (this.drawers.length - 1) / 2;
    this.cards = Object.fromEntries(this.drawers.map((d, i) => [d, new Card3(f, (i - middle) * 3.4, ROW, 3, d, t.parts[d].name, () => t.open, () => this.open(d))])) as Record<D, Card3>;
    const side = Math.max(8.4, middle * 3.4 + 2.9);
    this.example = this.button(-side, -5.4, t.example, '#edc35a', () => this.showExample());
    this.copy = this.button(side, -5.4, t.copy, '#d0714f', () => void this.take());
    this.clear = this.button(side, -8.2, t.clear, '#6c86b8', () => this.empty());
    f.place();
    this.write();
  }
  /** What stands around the desk. Runs before anything else of this place is there. */
  protected abstract furniture(f: Frame): void;
  private id_(s: Said): VoiceId {
    return `${this.id}.${s}` as VoiceId;
  }

  /** The text as it is copied: every drawer is one paragraph. */
  get request(): string {
    return this.drawers.filter((d) => this.written[d].trim()).map((d) => (this.t.parts[d].title ? `${this.t.parts[d].title}:\n` : '') + this.written[d].trim()).join('\n\n');
  }
  private write(): void {
    const { t, drawers } = this;
    const all = drawers.filter((d) => this.written[d].trim());
    const secrets = this.isExample ? [] : secretsIn(this.request);
    const blocks: Block[] = all.flatMap((d, i) => {
      const { title } = t.parts[d];
      const words = this.written[d].trim().split(/\n+/).map((p, k) => line(p, 'plain', { above: i && !k && !title ? 0.5 : 0 }));
      return title ? [line(title, 'bold', { above: i ? 0.45 : 0, size: 0.85 }), ...words] : words;
    });
    if (secrets.length) blocks.push(line(`${t.private} ${secrets.map((s) => text.two.desk.found[s]).join(', ')}.`, 'gap', { above: 0.8 }));
    this.paper.show(all.length ? blocks : [line(t.empty, 'soft')]);
    for (const d of drawers) this.cards[d].choose(all.includes(d));
    this.copy.show(all.length > 0);
    this.clear.show(all.length > 0);
    if (secrets.length && !this.warned) {
      this.warned = true;
      void this.tellNow(this.id_('private'));
    }
    if (!secrets.length) this.warned = false;
  }

  private open(d: D): void {
    const { game, t } = this;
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
    const many = this.drawers.filter((d) => this.written[d].trim()).length;
    if (many === 1 && this.step === 1) {
      this.next(2, this.t.more);
      void this.tell(this.id_('more'));
    } else if (many > 1 && this.step < 3) {
      this.next(3, this.t.more);
      void this.tell(this.id_('ready'));
    }
  }
  private forget(): void {
    for (const d of this.drawers) this.written[d] = '';
    this.isExample = false;
  }
  private empty(): void {
    this.forget();
    this.write();
  }
  private showExample(): void {
    this.isExample = true;
    for (const d of this.drawers) this.written[d] = this.t.parts[d].hint.replace(/^[^:]+: /, '');
    this.write();
    void this.tellNow(this.id_('example'));
    if (!this.done) this.next(3, this.t.more);
  }

  private async take(): Promise<void> {
    const { game, request, t } = this;
    try {
      await navigator.clipboard.writeText(request);
      game.ui.toast(t.copied, 3);
    } catch {
      game.layer(() => game.ui.write({ name: t.head, hint: t.byHand, value: request, ok: text.ui.close, note: t.stays, onDone: () => game.play() }));
    }
    if (this.done) return;
    await this.tellNow(this.id_('copied'));
    game.finish(this);
  }

  protected override get after(): string {
    return this.life.next ? `${this.t.done} ${this.life.after}` : this.life.after;
  }
  protected override async lesson(): Promise<void> {
    for (const c of Object.values<Card3>(this.cards)) c.show(true);
    this.example.show(true);
    if (!this.done) await this.tell(this.id_('intro'));
  }
}
