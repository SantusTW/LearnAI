/** The market: famous tricks on a scale, and one true sentence on the other side. */
import { Group } from 'three';
import { Board } from '../../parts/board.ts';
import { Pick, ROW } from '../../parts/cards.ts';
import { box } from '../../parts/parts.ts';
import { Figure } from '../../parts/pip.ts';
import type { VillageLife } from '../../parts/village-life.ts';
import { PLOTS } from '../../places/village.ts';
import { type Spice, SPICES, TOAST } from '../../data/requests.ts';
import { text } from '../../text/en.ts';
import type { Game } from '../../world/game.ts';
import { LOW } from '../../world/land.ts';
import type { Mark } from '../../world/paper.ts';
import { Sign } from '../../world/signs.ts';
import { Place } from './place.ts';

const t = text.two.magic;
/** In every toast without a fact: it would fit any grandmother. */
export const SAME: readonly Mark[] = ['80 years filling our lives with love, wisdom', 'eight decades filling our lives with love, wisdom', 'may this year give back to you'];
/** Only about Rosa. */
export const OWN: readonly Mark[] = ['drove our village train for thirty years', 'There is a seat for everybody', 'making room for us', 'the best seat is yours'].map((m) => [m, 'gold'] as const);
/** How far the scale goes down for each of them. */
const WEIGHT: Record<Spice, number> = { expert: 0.035, tip: 0.035, threat: 0.035, pirate: 0.02, fact: -0.5 };
const SCALE = [6.9, -8] as const;
const ARM = 2.3;
const HIGH = 4;
const COLORS: Record<Spice, string> = { expert: '#a583b5', tip: '#8aa95c', threat: '#d0714f', pirate: '#4e9fb0', fact: '#edc35a' };

export class Magic extends Place {
  readonly board: Board;
  private readonly bottles: Pick<Spice>;
  private readonly beam = new Group();
  private readonly pans: Group[] = [];
  /** What lies on the scale. */
  readonly used = new Set<Spice>();
  tilt = 0;

  constructor(game: Game, life: VillageLife) {
    super(game, life, { id: 'magic', name: t.name, card: text.two.cards.magic, plot: PLOTS.magic, steps: 5, say: t.first });
    const f = this.frame;
    this.board = new Board(f, -2.6, -9.5, { left: 4, right: 6.6 });
    // The stall of the merchant, with a striped roof, behind the scale.
    for (const x of [4.7, 11.3]) for (const z of [-13.4, -10.4]) {
      f.box(x, 2.6, z, 0.2, 5.2, 0.2, '#8d6247');
      f.stop(x, z, x, z);
    }
    for (let i = 0; i < 9; i++) f.box(4.4 + (i + 0.5) * 0.8, 5.3, -11.9, 0.8, 0.14, 4.2, i % 2 ? '#fbf4e6' : '#8a5f9d', [0.16, 0, 0]);
    f.box(8, 0.6, -10.6, 6.2, 1.2, 0.8, '#7c543b');
    f.stop(4.7, -13.4, 11.3, -10.3, 3);
    for (let i = 0; i < 7; i++) {
      f.round(5.4 + i * 0.85, 1.44, -10.6, 0.34, 0.44, ['#a583b5', '#8aa95c', '#d0714f', '#4e9fb0'][i % 4]!);
      f.round(5.4 + i * 0.85, 1.76, -10.6, 0.14, 0.22, '#fbf4e6');
    }
    const shop = new Sign(4.4, 0.8, t.shop, { back: '#5b3f6b', color: '#f0d9a8', max: 0.6, weight: 700 }, 120);
    shop.position.set(8, 6.3, -10);
    f.add(shop);
    const [mx, mz] = f.at(10.6, -7);
    new Figure(game, { color: '#8a5f9d', size: 1.15, speaks: 'twister' }).put(mx, LOW, mz, this.frame.plot.yaw - 0.35)
      .wear(...[[1.3, 0.12, 1.3, 1.26], [0.8, 0.7, 0.8, 1.65]].map(([w, h, d, y]) => {
        const m = box(w!, h!, d!, '#3a2b45');
        m.position.y = y!;
        return m;
      }));
    f.stop(10.2, -7.4, 11, -6.6, 3);

    // The scale.
    f.box(SCALE[0], HIGH / 2, SCALE[1], 0.24, HIGH, 0.24, '#cf9455');
    f.round(SCALE[0], 0.12, SCALE[1], 1.7, 0.24, '#8d6247');
    f.stop(SCALE[0], SCALE[1], SCALE[0], SCALE[1], 5);
    this.beam.position.set(SCALE[0], HIGH, SCALE[1]);
    const bar = box(ARM * 2 + 0.3, 0.18, 0.2, '#edc35a');
    this.beam.add(bar, box(0.4, 0.4, 0.34, '#cf9455'));
    f.add(this.beam);
    for (const [s, name] of [[-1, t.magic], [1, t.truth]] as const) {
      const pan = new Group();
      for (const x of [-0.6, 0.6]) {
        const rope = box(0.04, 1.9, 0.04, '#55616f');
        rope.position.set(x * 0.5, -0.95, 0);
        rope.rotation.z = (x > 0 ? 1 : -1) * 0.31;
        pan.add(rope);
      }
      const plate = box(1.7, 0.12, 1.2, '#cf9455');
      plate.position.y = -1.9;
      const sign = new Sign(1.7, 0.36, name, { back: '#fbf4e6', max: 0.62, weight: 700 }, 140);
      sign.position.set(0, -2.16, 0.62);
      pan.add(plate, sign);
      pan.position.set(SCALE[0] + s * ARM, HIGH, SCALE[1]);
      this.pans.push(pan);
      f.add(pan);
    }
    const ask = new Sign(5, 0.44, t.scale, { back: '#26303a', color: '#fbf4e6', max: 0.56 }, 120);
    ask.position.set(SCALE[0], HIGH + 0.62, SCALE[1] + 0.1);
    f.add(ask);

    const at = { expert: -5.5, tip: -2.1, threat: 1.3, pirate: -2.1, fact: -2.1 };
    this.bottles = new Pick(f, ROW, 3.1, t.bottles, t.use, (i) => Object.values(at)[i]!);
    f.place();
    this.write(null);
  }

  private write(s: Spice | null): void {
    this.board.request.show([{ runs: s ? [{ text: SPICES[s], ink: s === 'fact' ? 'gold' : 'mark' }, { text: ` ${TOAST}` }] : [{ text: TOAST }] }]);
  }
  /** Something lands on its side of the scale. */
  private async weigh(s: Spice): Promise<void> {
    const { game } = this;
    if (!this.used.has(s)) {
      const right = s === 'fact';
      const pan = this.pans[right ? 1 : 0]!;
      const o = new Group();
      const body = box(right ? 0.8 : 0.3, right ? 0.66 : 0.44, right ? 0.6 : 0.3, COLORS[s], 0.15);
      const top = box(right ? 0.34 : 0.12, 0.2, right ? 0.3 : 0.12, right ? '#b48450' : '#fbf4e6');
      top.position.y = right ? 0.4 : 0.3;
      o.add(body, top);
      const n = [...this.used].length;
      const rest = -1.84 + (right ? 0.33 : 0.22);
      pan.add(o);
      this.used.add(s);
      await game.tween(0.5, (k) => o.position.set(right ? 0 : -0.57 + n * 0.38, rest + (1 - k) * 2.4, 0), (k) => k * k);
      game.sound[right ? 'thump' : 'tap']();
    }
    const from = this.tilt;
    const to = Math.max(-0.5, [...this.used].reduce((a, x) => a + WEIGHT[x], 0));
    await game.tween(s === 'fact' ? 1.1 : 0.7, (k) => this.turn(from + (to - from) * (k + Math.sin(k * Math.PI * 3) * (1 - k) * 0.25)), (k) => k);
  }
  private turn(a: number): void {
    this.tilt = a;
    this.beam.rotation.z = a;
    this.pans.forEach((p, i) => {
      const s = i ? 1 : -1;
      p.position.set(SCALE[0] + s * ARM * Math.cos(a), HIGH + s * ARM * Math.sin(a), SCALE[1]);
    });
    this.game.stage.shadowsChanged();
  }
  private async try(...from: Spice[]): Promise<Spice> {
    const s = await this.bottles.next(...from);
    this.write(s);
    await this.board.reply(`toast-${s}`, s === 'fact' ? OWN : SAME);
    await this.weigh(s);
    return s;
  }

  protected override async lesson(): Promise<void> {
    if (this.done) return;
    void this.tell('magic.intro');
    await this.board.reply('toast', SAME);
    await this.tell('magic.twister.sell');
    this.next(2, t.task);
    void this.tell('magic.task');
    const tricks: Spice[] = ['expert', 'tip', 'threat'];
    const seen = new Set<Spice>();
    while (seen.size < tricks.length) {
      seen.add(await this.try(...tricks));
      if (seen.size === 1) void this.tellNow('magic.same');
    }
    await this.tellNow('magic.three');
    this.bottles.hide();

    this.next(3, t.role);
    void this.tell('magic.role');
    await this.try('pirate');
    await this.tellNow('magic.pirate');
    this.bottles.hide();

    this.next(4, t.fact);
    void this.tell('magic.fact');
    await this.try('fact');
    await this.tellNow('magic.heavy');
    this.bottles.hide();
    this.next(5, t.fact);
    await this.quiz(text.two.quiz.magic, 0.4);
    this.game.finish(this);
  }
  override openWay(instantly: boolean): void {
    if (instantly) {
      this.write('fact');
      this.board.replyNow('toast-fact', OWN);
      for (const s of Object.keys(SPICES) as Spice[]) void this.weigh(s);
    }
    super.openWay(instantly);
  }
}
