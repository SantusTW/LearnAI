/** The bakery: a job is made of many tasks. Who does which, and what happens with the time that is won? */
import { Group } from 'three';
import { Pick, ROW } from '../../parts/cards.ts';
import { DRESSES, dressOf } from '../../parts/people.ts';
import { Figure } from '../../parts/pip.ts';
import { Buttons } from '../../parts/tools.ts';
import type { TownLife } from '../../parts/town-life.ts';
import { PLOTS } from '../../places/rivertown.ts';
import { text, type VoiceId } from '../../text/lang.ts';
import type { Game } from '../../world/game.ts';
import { LOW } from '../../world/land.ts';
import { line, Paper } from '../../world/paper.ts';
import { Sign } from '../../world/signs.ts';
import { Place } from '../place.ts';

const t = text.five.tasks;
export type Doer = keyof typeof t.who;
type Plan = keyof typeof t.plans;
const DOERS: readonly Doer[] = ['ai', 'both', 'human'];
const PLANS = Object.keys(t.plans) as Plan[];
const COLORS: Record<Doer, string> = { ai: '#4e9fb0', both: '#edc35a', human: '#d0714f' };
/** The board with a column for everybody who works here. */
const BOARD = { x: 4.9, up: 4.5, z: -10.2, w: 13, h: 6.4 } as const;
const wide = (BOARD.w - 0.6) / 3;
const SHOP = -6.6;

export class Tasks extends Place<TownLife> {
  override readonly pipAt = [-10.4, -3.2] as const;
  /** Who does what, also for the browser tests. */
  readonly given: Doer[] = [];
  plan: Plan | null = null;
  private readonly olga: Figure;
  private readonly helper: Figure;
  private readonly notes = new Group();
  private readonly job: Paper;
  private readonly count: Sign;
  private readonly door: Sign;
  private readonly start;
  private readonly sure;
  private readonly doers: Buttons<Doer>;
  private readonly plans: Pick<Plan>;
  private readonly changes: Record<Plan, Group>;

  constructor(game: Game, life: TownLife) {
    super(game, life, { id: 'tasks', name: t.name, card: text.five.cards.tasks, plot: PLOTS.tasks, steps: 5, say: t.begin });
    const f = this.frame;
    // The shop, with an oven, a counter, and a striped roof.
    f.house(-12, -16, 11, 4, 5, 'h2', 'clay', { windows: [-10.4, -2.6] });
    f.fill(0, 0, -16, 11, 8, -14, 'h7');
    life.land.cap(83.6, LOW + 9.1, 77, 12, 2);
    life.land.cap(96, LOW + 9, 77.5, 12, 3);
    for (let i = 0; i < 11; i++) f.box(-11.5 + i, 4.3, -11, 1, 0.16, 2.4, i % 2 ? '#fbf4e6' : '#d0714f', [0.24, 0, 0]);
    f.box(SHOP, 0.6, -9, 9, 1.2, 1.3, '#c99a63');
    f.box(SHOP, 1.25, -9, 9.2, 0.12, 1.5, '#fbf4e6');
    for (let i = 0; i < 9; i++) {
      const [x, c] = [SHOP - 3.8 + i * 0.95, ['#b9793f', '#d9a441', '#a8643a'][i % 3]!];
      if (i % 4 === 3) {
        f.round(x, 1.46, -9, 0.6, 0.3, '#f3d9c0');
        f.round(x, 1.68, -9, 0.4, 0.16, '#e09aa0');
      } else f.box(x, 1.45, -9, 0.66, 0.3, 0.4, c);
    }
    f.stop(SHOP - 4.6, -9.6, SHOP + 4.5, -8.4, 3);
    f.box(-10.6, 1.4, -11.4, 2.2, 2.8, 1.4, '#a8654a');
    f.light(-10.6, 1.1, -10.68, 1.2, 0.8, 0.06, '#ff9a4a');
    this.door = new Sign(7.6, 0.8, t.shop, { back: '#7c543b', color: '#ffe9c0', max: 0.66, weight: 700 }, 120);
    this.door.position.set(SHOP, 5.3, -10.3);
    f.add(this.door);
    const put = (who: 'olga' | 'young', x: number, z: number, size: number) => {
      const [a, b] = f.at(x, z);
      return new Figure(game, { color: DRESSES[who].coat, size, person: true }).wear(...dressOf(who)).put(a, LOW, b, f.plot.yaw);
    };
    this.olga = put('olga', SHOP - 0.6, -10.4, 1.25);
    this.helper = put('young', SHOP + 2.4, -10.6, 1.05);

    // The board with three columns.
    const { x, up, z, w, h } = BOARD;
    f.box(x, up, z - 0.16, w + 0.3, h + 0.3, 0.2, '#8d6247');
    for (const s of [-1, 1]) f.box(x + s * (w / 2 - 0.2), 1, z - 0.3, 0.3, 2, 0.3, '#7c543b');
    f.stop(x - w / 2 - 0.1, z - 0.6, x + w / 2 + 0.1, z, 9);
    DOERS.forEach((who, i) => {
      const cx = x + (i - 1) * (wide + 0.15);
      f.box(cx, up - 0.36, z - 0.03, wide, h - 0.8, 0.06, '#fdf6e0');
      const s = new Sign(wide, 0.7, t.who[who], { back: COLORS[who], color: who === 'both' ? '#26303a' : '#ffffff', max: 0.58, weight: 700 }, 120);
      s.position.set(cx, up + h / 2 - 0.4, z + 0.02);
      f.add(s);
    });
    this.job = new Paper(8.4, 1.9, { back: '#ffffff', size: 0.17, middle: true }, 120);
    this.job.position.set(0.5, 2.5, -7.2);
    for (const s of [-1, 1]) f.box(0.5 + s * 3.9, 1.1, -7.3, 0.2, 2.2, 0.2, '#7c543b');
    f.box(0.5, 2.5, -7.3, 8.7, 2.2, 0.12, '#7c543b');
    f.stop(-3.9, -7.5, 4.8, -7.1, 4);
    this.count = new Sign(8.4, 0.56, '', { back: '#26303a', color: '#ffd98a', max: 0.66, weight: 700 }, 110);
    this.count.position.set(0.5, 3.85, -7.2);
    this.count.visible = false;
    f.add(this.notes, this.job, this.count);
    this.job.show([line(t.name, 'bold')]);

    // What each decision changes in front of the shop.
    const change = (build: (g: typeof f) => void): Group => {
      const own = f.copy();
      build(own);
      own.place();
      own.group.visible = false;
      return own.group;
    };
    this.changes = {
      more: change((g) => {
        for (let i = 0; i < 14; i++) g.box(SHOP - 3.6 + (i % 7) * 1.1, 1.75 + Math.floor(i / 7) * 0.26, -8.9, 0.8, 0.26, 0.4, ['#b9793f', '#d9a441'][i % 2]!);
      }),
      home: change((g) => {
        for (let i = 0; i < 9; i++) {
          g.box(-11 + i * 0.5, 0.4, -6.6 + (i % 2) * 0.4, 0.08, 0.7, 0.08, '#6d9159');
          g.box(-11 + i * 0.5, 0.8, -6.6 + (i % 2) * 0.4, 0.3, 0.24, 0.3, ['#e09aa0', '#edc35a', '#d0714f'][i % 3]!);
        }
      }),
      teach: change((g) => {
        for (const [r, y, c] of [[1.3, 1.5, '#f3d9c0'], [1, 1.86, '#e9b9ae'], [0.66, 2.2, '#f3d9c0'], [0.36, 2.5, '#e09aa0']] as const) g.round(SHOP + 2.4, y, -9, r, 0.38, c);
      }),
      dismiss: change((g) => {
        g.box(SHOP + 3.4, 1.9, -9, 0.9, 1.2, 0.5, '#4e9fb0');
        g.light(SHOP + 3.4, 2, -8.73, 0.66, 0.5, 0.04, '#d9f4ff');
      }),
    };
    f.place();

    this.start = this.knob(0.5, -4.6, text.five.start);
    const at = (px: number, who: Doer) => {
      const [a, b] = f.at(px, -4.8);
      return { x: a, z: b, label: t.who[who], color: COLORS[who], reach: 9 };
    };
    this.doers = new Buttons(game, f.floor, { ai: at(-3.3, 'ai'), both: at(0.5, 'both'), human: at(4.3, 'human') });
    this.plans = new Pick(f, ROW + 0.8, 3.3, t.plans, t.decide, (i) => -5.2 + i * 3.8);
    // Behind the cards, where it covers none of them. Its name can be clicked too, as the cards hide most of the button.
    this.sure = this.knob(0.5, -5.8, t.sure, '#3f9a5f');
    const { thing } = this.sure.button;
    thing.reach = 9;
    thing.box.min.x -= 0.6;
    thing.box.max.x += 0.6;
    thing.box.max.y += 0.8;
  }

  /** Pins a task to the column of who does it. */
  private pin(i: number, who: Doer): void {
    const { x, up, z, h } = BOARD;
    const col = DOERS.indexOf(who);
    const row = this.given.filter((g) => g === who).length;
    this.given[i] = who;
    const note = new Paper(wide - 0.3, 0.92, { back: '#fffef8', size: 0.25, middle: true, pad: 0.06 }, 110);
    note.show([line(t.list[i]!.does)]);
    note.position.set(x + (col - 1) * (wide + 0.15), up + h / 2 - 1.34 - row * 1.02, z + 0.06);
    this.notes.add(note);
  }
  private tally(): void {
    const n = (d: Doer) => this.given.filter((g) => g === d).length;
    this.count.visible = true;
    this.count.say(t.count(n('ai'), n('both'), n('human')));
  }
  private decide(plan: Plan): void {
    this.plan = plan;
    for (const p of PLANS) this.changes[p].visible = p === plan;
    this.helper.group.visible = plan !== 'dismiss';
    this.door.say(t.signs[plan]);
    this.game.stage.shadowsChanged();
  }

  protected override async lesson(): Promise<void> {
    if (this.done) return;
    const { game, job, olga } = this;
    void olga.hop(2, 0.3);
    void this.tell('tasks.intro');
    await this.pressed(this.start);
    this.say = t.first;
    for (const [i, task] of t.list.entries()) {
      const head = line(t.job(i + 1, t.list.length), 'soft', { size: 0.72 });
      job.show([head, line(task.does, 'bold')]);
      game.sound.type();
      for (;;) {
        const who = await this.doers.press('ai', 'both', 'human');
        const good = task.good.includes(who);
        if (good) game.sound.good();
        else game.sound.no();
        const says = [line(task.says[who], 'plain', { above: 0.2 })];
        void olga.hop(1, good ? 0.4 : 0.15);
        await job.write(game, [head, line(task.does, 'bold'), ...says], 18, says);
        await game.wait(1.6);
        if (!good) continue;
        this.pin(i, who);
        this.tally();
        break;
      }
    }
    job.show([line(t.name, 'bold')]);
    this.next(2, t.first);
    await this.tellNow('tasks.apart');

    this.next(3, t.time);
    job.show([line(t.time, 'bold')]);
    void this.tell('tasks.time');
    let chosen = false;
    const again = async (): Promise<void> => {
      while (!chosen) {
        const plan = await this.plans.next(...PLANS);
        this.decide(plan);
        game.sound.stamp();
        this.say = t.other;
        this.sure.button.show(true);
        await this.tellNow(`tasks.${plan}` as VoiceId);
      }
    };
    void again();
    await new Promise<void>((ok) => (this.sure.done = ok));
    chosen = true;
    this.plans.hide();
    this.next(4, t.other);
    await this.tellNow('tasks.who', 'tasks.fact');
    this.next(5, t.other);
    await this.quiz(text.five.quiz.tasks, 0.4);
    game.finish(this);
  }
  override openWay(instantly: boolean): void {
    if (instantly) {
      t.list.forEach((task, i) => this.pin(i, task.good[0]!));
      this.tally();
      this.decide('teach');
    }
    super.openWay(instantly);
  }
}
