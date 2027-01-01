/** The carpenter's yard: Pip builds a table, exactly as asked. What nobody has said, it guesses. */
import { Group, type Object3D } from 'three';
import { Card3, ROW } from '../../parts/cards.ts';
import { box } from '../../parts/parts.ts';
import { discard } from '../../parts/tools.ts';
import type { VillageLife } from '../../parts/village-life.ts';
import { PLOTS } from '../../places/village.ts';
import { text } from '../../text/lang.ts';
import type { Game } from '../../world/game.ts';
import { type Block, line, Paper, type Run } from '../../world/paper.ts';
import { Sign } from '../../world/signs.ts';
import { Place } from '../place.ts';

const t = text.two.gaps;
export type Gap = 'people' | 'high' | 'where';
const GAPS: readonly Gap[] = ['people', 'high', 'where'];
/** Where tables can end up, seen from the player: middle of the floor below it. */
type Spot = 'roof' | 'pond' | 'street' | 'tree';
const SPOTS: Record<Spot, readonly [number, number, number]> = { roof: [-6.5, 6, -14], pond: [9.3, 0.05, -9.5], street: [1.5, 0, -7.2], tree: [3.2, 0, -10.4] };
export interface Table {
  people: number;
  high: number;
  spot: Spot;
}
/** What Pip makes of a gap. Another guess every time, never what would have been right. */
const GUESSES: { people: readonly number[]; high: readonly number[]; spot: readonly Spot[] } = { people: [1, 2, 3], high: [1.9, 0.22, 2.4, 0.3], spot: ['roof', 'pond', 'street'] };

export function tableFor(said: ReadonlySet<Gap>, turn: number): Table {
  const guess = <T,>(list: readonly T[]) => list[turn % list.length]!;
  return { people: said.has('people') ? 12 : guess(GUESSES.people), high: said.has('high') ? 0.75 : guess(GUESSES.high), spot: said.has('where') ? 'tree' : guess(GUESSES.spot) };
}

export class Gaps extends Place<VillageLife> {
  override readonly pipAt = [0.2, -6.6] as const;
  /** What has been said so far. */
  readonly said = new Set<Gap>();
  /** The table that stands there now. */
  table: Table | null = null;
  private turn = 0;
  private busy = false;
  private readonly cards: Record<Gap, Card3>;
  private readonly request: Paper;
  private readonly state: Sign;
  private readonly build;
  private object: Object3D | null = null;

  constructor(game: Game, life: VillageLife) {
    super(game, life, { id: 'gaps', name: t.name, card: text.two.cards.gaps, plot: PLOTS.gaps, steps: 3, say: t.first });
    const f = this.frame;
    // The shed with its flat roof, the apple tree, and the pond.
    f.house(-11, -17, 9, 6, 5, 'plank', 'walnut', { flat: true });
    f.stop(-11, -17, -3, -12, 10);
    for (const [x, z, h] of [[-10.4, -9.6, 1.2], [-10.4, -8.6, 0.8]] as const) for (let i = 0; i < 4; i++) f.box(x + (i % 2) * 0.1, 0.12 + i * h * 0.2, z, 1.2, 0.18, 0.8, i % 2 ? '#c99a63' : '#b48450');
    f.stop(-11, -10, -10, -8, 2);
    f.tree(3, -14, 'hedge', 5);
    for (const [x, up, z] of [[1.8, 6.1, -12.1], [4.4, 5.3, -11.9], [3.4, 7, -11.6], [5.3, 6.4, -13.2], [1.4, 5.2, -13.6]] as const) f.box(x, up, z, 0.3, 0.3, 0.3, '#d0453a');
    for (let x = 7; x <= 11; x++) for (let z = -12; z <= -8; z++) {
      const r = Math.hypot(x + 0.5 - 9.3, z + 0.5 + 9.5);
      if (r > 2.9) continue;
      f.fill(x, -1, z, x, -1, z, r > 2.2 ? 'path' : 'h1');
      f.fill(x, 0, z, x, 4, z, 'barrier');
    }
    for (let i = 0; i < 5; i++) f.box(11.4 - i * 0.3, 0.5, -12.3 + i * 0.1, 0.1, 1 + (i % 3) * 0.3, 0.1, '#6d9159');
    // A workbench with tools.
    f.box(-7.9, 0.9, -6.4, 2.6, 0.14, 1, '#b48450');
    for (const x of [-9, -6.8]) f.box(x, 0.45, -6.4, 0.16, 0.9, 0.8, '#8a5f34');
    f.box(-8.3, 1.05, -6.4, 0.9, 0.08, 0.3, '#55616f', [0, 0.4, 0]);
    f.box(-7.2, 1.06, -6.3, 0.16, 0.12, 0.7, '#d0714f', [0, -0.5, 0]);
    f.stop(-9, -6.9, -6.8, -6, 2);

    // The request hangs on the shed.
    this.request = new Paper(8, 2.7, { back: '#dfeaf0', size: 0.15, middle: true }, 120);
    this.request.position.set(-6.5, 3.2, -10.88);
    f.box(-6.5, 3.2, -10.95, 8.3, 3, 0.1, '#7c543b');
    this.state = new Sign(8, 0.5, '', { color: '#26303a', back: '#edc35a', max: 0.6, weight: 700 }, 130);
    this.state.position.set(-6.5, 1.36, -10.87);
    const ours = new Sign(8, 0.34, t.ours, { color: '#26303a', max: 0.62 }, 130);
    ours.position.set(-6.5, 0.6, -10.87);
    f.add(this.request, this.state, ours);

    const hint = (c: Card3) => (this.busy ? null : c.on ? t.remove : t.add);
    this.cards = Object.fromEntries(GAPS.map((g, i) => [g, new Card3(f, -3.6 + i * 3.6, ROW, 3.2, g, t.parts[g], hint, (c) => this.toggle(g, c))])) as Record<Gap, Card3>;
    this.build = this.knob(6.6, -5.2, t.build);
    f.place();
    this.write();
  }

  private toggle(g: Gap, c: Card3): void {
    if (this.busy) return;
    const on = !this.said.has(g);
    if (on) this.said.add(g);
    else this.said.delete(g);
    c.choose(on);
    this.game.sound[on ? 'lift' : 'putBack']();
    this.write();
  }
  private write(): void {
    const runs: Run[] = [{ text: t.request, ink: 'bold' }];
    for (const g of GAPS) runs.push({ text: ' ' }, this.said.has(g) ? { text: t.parts[g], ink: 'mark' } : { text: t.missing[g], ink: 'gap' });
    const blocks: Block[] = [line(text.two.board.you, 'soft', { size: 0.62 }), { runs }];
    this.request.show(blocks);
    this.state.say(t.gapsLeft(GAPS.length - this.said.size));
  }

  protected override async lesson(): Promise<void> {
    if (this.done) return;
    this.step = 1;
    void this.tell('gaps.intro');
    await this.pressed(this.build);
    await this.make();
    await this.tellNow('gaps.pip.done', 'gaps.look');

    this.next(2, t.fill);
    void this.tell('gaps.task');
    for (const g of GAPS) this.cards[g].show(true);
    let guessed = 0;
    // Only a finished table ends this: the last gap may close while the guide is still talking.
    for (;;) {
      await this.pressed(this.build);
      await this.make();
      if (this.said.size === GAPS.length) break;
      await this.tellNow(guessed++ ? 'gaps.almost' : 'gaps.again');
    }
    for (const g of GAPS) this.cards[g].show(false);
    this.game.sound.good();
    await this.tellNow('gaps.good');
    this.next(3, t.first);
    await this.quiz(text.two.quiz.gaps);
    this.game.finish(this);
  }
  override openWay(instantly: boolean): void {
    if (instantly) {
      for (const g of GAPS) this.said.add(g);
      this.write();
      this.put(tableFor(this.said, 0));
    }
    super.openWay(instantly);
  }

  /** Pip hammers, and there it stands. */
  private async make(): Promise<void> {
    this.busy = true;
    const { game } = this;
    const { pip } = this.life;
    this.remove();
    const table = tableFor(this.said, this.turn++);
    const spot = this.frame.point(...SPOTS[table.spot]);
    pip.face(spot.x, spot.z);
    void pip.hop(3, 0.35);
    for (let i = 0; i < 4; i++) {
      game.sound.plank(i * 2);
      await game.wait(0.24);
    }
    const o = this.put(table);
    o.scale.setScalar(0.01);
    await game.tween(0.5, (k) => o.scale.setScalar(Math.max(0.01, k)));
    game.sound.thump();
    const [x, z] = this.frame.at(0, 0);
    pip.face(x, z);
    this.busy = false;
  }
  private put(table: Table): Object3D {
    const o = makeTable(table);
    const [x, up, z] = SPOTS[table.spot];
    o.position.set(x, up, z);
    this.frame.add(o);
    this.object = o;
    this.table = table;
    this.game.stage.shadowsChanged();
    return o;
  }
  private remove(): void {
    if (this.object) discard(this.object);
    this.object = null;
    this.table = null;
  }
}

/** A table with chairs on both long sides. The chairs are always normal, whatever the table looks like. */
export function makeTable({ people, high }: Table): Group {
  const g = new Group();
  const add = (w: number, h: number, d: number, c: string, x: number, y: number, z: number) => {
    const m = box(w, h, d, c);
    m.position.set(x, y, z);
    g.add(m);
  };
  const side = Math.ceil(people / 2);
  const long = Math.max(1.1, side * 0.95 + 0.2);
  add(long, 0.12, 1.2, '#c99a63', 0, high, 0);
  for (const x of [-1, 1]) for (const z of [-1, 1]) add(0.12, high, 0.12, '#8a5f34', x * (long / 2 - 0.14), high / 2, z * 0.46);
  for (let i = 0; i < people; i++) {
    const s = i % 2 ? -1 : 1;
    const x = (Math.floor(i / 2) - (side - 1) / 2) * 0.95;
    add(0.55, 0.08, 0.5, '#d0714f', x, 0.45, s * 0.98);
    add(0.55, 0.65, 0.07, '#d0714f', x, 0.8, s * 1.22);
    for (const a of [-0.22, 0.22]) for (const b of [-0.18, 0.18]) add(0.07, 0.42, 0.07, '#8a5f34', x + a, 0.21, s * 0.98 + b);
  }
  return g;
}
