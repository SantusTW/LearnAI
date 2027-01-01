/** The court: the player judges who answers for what an AI has done, sorts AIs by how much harm they can do, and builds a fence. */
import type { Group } from 'three';
import { Pick, ROW } from '../../parts/cards.ts';
import { dressOf, DRESSES, Townsperson } from '../../parts/people.ts';
import { Figure } from '../../parts/pip.ts';
import type { TownLife } from '../../parts/town-life.ts';
import { PLOTS } from '../../places/rivertown.ts';
import { text, type VoiceId } from '../../text/lang.ts';
import type { Game } from '../../world/game.ts';
import { LOW } from '../../world/land.ts';
import { line, Paper } from '../../world/paper.ts';
import { Sign } from '../../world/signs.ts';
import { Place } from '../place.ts';

const t = text.five.court;
type Case = keyof typeof t.cases;
type Blamed = 'bot' | 'maker' | 'victim';
type Level = keyof typeof t.levels;
type Fence = keyof typeof t.fences;
const LEVELS = Object.keys(t.levels) as Level[];
const TINT: Record<Level, string> = { free: '#8ccf9c', label: '#edc35a', strict: '#e08a4a', never: '#c9443a' };
/** What the guide says to every case, and to every wrong verdict. */
const SAYS: Record<Case, Record<'ask' | 'right' | 'bot' | 'victim', VoiceId>> = {
  airline: { ask: 'court.airline', right: 'court.airlineRight', bot: 'court.botPays', victim: 'court.passenger' },
  lawyer: { ask: 'court.lawyer', right: 'court.lawyerRight', bot: 'court.aiFault', victim: 'court.clerkFault' },
  flat: { ask: 'court.flat', right: 'court.flatRight', bot: 'court.tooHard', victim: 'court.tenant' },
};
const CASES = Object.keys(SAYS) as Case[];
const WALL = { x: 0, up: 5.4, z: -11 } as const;
const BOT = { x: -7.6, z: -7.6 } as const;

export class Court extends Place<TownLife> {
  /** Level by level what has been sorted, also for the browser tests. */
  readonly sorted: Level[] = [];
  private readonly sheet: Paper;
  private readonly head: Sign;
  private readonly bot: Figure;
  private readonly seats: Townsperson[];
  private readonly shelf: Record<Level, Paper>;
  private readonly fence: Group;
  private readonly call;
  private readonly blame: Pick<Blamed>;
  private readonly levels: Pick<Level>;
  private readonly fences: Pick<Fence>;

  constructor(game: Game, life: TownLife) {
    super(game, life, { id: 'court', name: t.name, card: text.five.cards.court, plot: PLOTS.court, steps: 6, say: t.first });
    const f = this.frame;
    // A house with columns and steps, and scales above the door.
    f.fill(-12, 0, -16, 11, 8, -14, 'cream');
    f.fill(-12, 9, -16, 11, 9, -14, 'concrete');
    for (let s = 0; s < 4; s++) f.box(0, 10.3 + s * 0.6, -14.5, 24 - s * 5.6, 0.62, 3, '#eadcc1');
    life.land.cap(117, LOW + 10, 77.5, 24, 3);
    for (const x of [-11.2, -8.9, 8.9, 11.2]) {
      f.round(x, 4.4, -12.4, 1, 8.6, '#fbf4e6');
      f.box(x, 0.2, -12.4, 1.4, 0.4, 1.4, '#dccfb4');
      f.box(x, 8.8, -12.4, 1.4, 0.4, 1.4, '#dccfb4');
      f.stop(x, -12.4, x, -12.4, 6);
    }
    f.box(0, 9.5, -12.9, 0.14, 1.6, 0.14, '#dfb248');
    f.box(0, 10.2, -12.9, 2.4, 0.12, 0.12, '#dfb248');
    for (const s of [-1, 1]) f.round(s * 1.1, 9.6, -12.9, 0.9, 0.12, '#edc35a');
    // The board with the case, and below it a shelf for the sorted ones.
    f.box(WALL.x, WALL.up, WALL.z - 0.14, 15.4, 3.9, 0.2, '#7c543b');
    f.stop(-7.8, WALL.z - 0.6, 7.7, WALL.z, 9);
    for (const s of [-1, 1]) f.box(s * 7.4, 2.7, WALL.z - 0.3, 0.4, 5.4, 0.4, '#7c543b');
    this.sheet = new Paper(15, 2.5, { back: '#fdf6e0', size: 0.14, middle: true }, 110);
    this.sheet.position.set(WALL.x, WALL.up - 0.45, WALL.z);
    this.head = new Sign(15, 0.8, t.name, { back: '#26303a', color: '#ffd98a', max: 0.64, weight: 700 }, 110);
    this.head.position.set(WALL.x, WALL.up + 1.36, WALL.z);
    f.add(this.sheet, this.head);
    this.shelf = Object.fromEntries(LEVELS.map((l, i) => {
      const x = (i - 1.5) * 3.75;
      const s = new Sign(3.6, 0.62, t.levels[l], { back: TINT[l], color: l === 'never' ? '#ffffff' : '#26303a', max: 0.5, weight: 700 }, 120);
      s.position.set(x, 3.1, WALL.z + 0.1);
      const p = new Paper(3.6, 1.1, { back: '#fffef8', size: 0.22, middle: true }, 110);
      p.position.set(x, 2.2, WALL.z + 0.1);
      s.visible = p.visible = false;
      f.add(s, p);
      p.userData.sign = s;
      return [l, p];
    })) as Record<Level, Paper>;
    // The chatbot of the airline stands where the accused stand.
    f.box(BOT.x, 0.5, BOT.z, 3, 1, 2, '#8d6247');
    for (const s of [-1, 1]) f.box(BOT.x + s * 1.45, 1.3, BOT.z, 0.14, 0.7, 2, '#7c543b');
    f.stop(BOT.x - 1.4, BOT.z - 0.9, BOT.x + 1.4, BOT.z + 0.9, 4);
    const [bx, bz] = f.at(BOT.x, BOT.z);
    this.bot = new Figure(game, { color: '#8fb4d8', size: 1.1, speaks: 'bot' }).put(bx, LOW + 1, bz, f.plot.yaw);
    // People who want to know how it ends.
    this.seats = ([['couple', 7, -7.4], ['shops', 8.4, -7.2], ['student', 9.8, -7.4], ['nurses', 7.7, -8.6], ['parents', 9.1, -8.6]] as const).map(([who, x, z]) => {
      const p = new Townsperson(who).put(x, 0.24, z, -0.7);
      f.add(p.group);
      return p;
    });
    f.box(8.4, 0.12, -7.9, 4.6, 0.24, 2.6, '#8d6247');
    f.stop(6.2, -9, 10.6, -6.8, 3);
    game.everyFrame.add((dt) => {
      for (const p of this.seats) p.update(dt, game.time, game.lessMovement);
    });
    // A robe for the judge is not needed. But a helper in a wig keeps order.
    const [jx, jz] = f.at(0, -9);
    new Figure(game, { color: DRESSES.judge.coat, size: 1.1, person: true }).wear(...dressOf('judge')).put(jx, LOW, jz, f.plot.yaw);
    f.stop(-0.5, -9.4, 0.4, -8.6, 3);
    const own = f.copy();
    for (const s of [-1, 1]) {
      for (let i = 0; i < 6; i++) own.box(BOT.x - 1.9 + i * 0.76, 0.85, BOT.z + s * 1.5, 0.2, 1.7, 0.14, '#fbf4e6');
      own.box(BOT.x, 0.6, BOT.z + s * 1.5, 4, 0.14, 0.18, '#fbf4e6');
      own.box(BOT.x, 1.3, BOT.z + s * 1.5, 4, 0.14, 0.18, '#fbf4e6');
    }
    for (const s of [-1, 1]) for (let i = 0; i < 4; i++) own.box(BOT.x + s * 2, 0.85, BOT.z - 1.1 + i * 0.74, 0.14, 1.7, 0.2, '#fbf4e6');
    own.place();
    this.fence = own.group;
    this.fence.visible = false;
    f.place();

    this.call = this.knob(0, -5.4, t.call);
    const empty = { bot: '', maker: '', victim: '' };
    this.blame = new Pick(f, ROW, 4, empty, t.judge);
    this.levels = new Pick(f, ROW, 3.6, t.levels, t.judge);
    this.fences = new Pick(f, ROW, 4.4, t.fences, t.build, undefined, 1.15);
  }

  private async judge(c: Case, i: number): Promise<void> {
    const { game, sheet, head, blame } = this;
    const { name, text: what, who } = t.cases[c];
    head.say(`${t.case(i + 1, CASES.length)}: ${name}`);
    game.sound.stamp();
    if (c === 'airline') {
      sheet.show([]);
      void this.bot.hop(2, 0.3);
      await this.tellNow('court.bot.promise');
    }
    void sheet.write(game, [line(what)], 20);
    void this.tell(SAYS[c].ask);
    for (const b of ['bot', 'maker', 'victim'] as const) blame.say(b, who[b]);
    for (;;) {
      const b = await blame.next('bot', 'maker', 'victim');
      if (b === 'maker') break;
      game.sound.no();
      await this.tellNow(SAYS[c][b]);
    }
    blame.hide();
    game.sound.stamp();
    for (const p of this.seats) p.up = true;
    sheet.show([line(what), line(t.guilty(who.maker), 'mark', { above: 0.3 })]);
    await this.tellNow(SAYS[c].right);
    for (const p of this.seats) p.up = false;
  }

  protected override async lesson(): Promise<void> {
    if (this.done) return;
    const { game, sheet, head } = this;
    void this.tell('court.intro');
    await this.pressed(this.call);
    for (const [i, c] of CASES.entries()) {
      this.next(i + 1, t.who);
      await this.judge(c, i);
    }

    this.next(4, t.sort);
    head.say(t.law);
    sheet.show([]);
    void this.tell('court.rules');
    for (const l of LEVELS) this.rack(l);
    for (const u of t.uses) {
      sheet.show([line(u.text, 'bold', { size: 1.25 })]);
      game.sound.type();
      for (;;) {
        const l = await this.levels.next(...LEVELS);
        if (l === u.level) break;
        game.sound.no();
        await this.tellNow(LEVELS.indexOf(l) < LEVELS.indexOf(u.level) ? 'court.looser' : 'court.stricter');
      }
      this.sorted.push(u.level);
      this.rack(u.level, u.text);
      game.sound.good();
    }
    this.levels.hide();
    await this.tellNow('court.sorted');

    this.next(5, t.fence);
    sheet.show([line(t.fence, 'bold', { size: 1.25 })]);
    void this.tell('court.fence');
    for (;;) {
      const pick = await this.fences.next('small', 'rules', 'off');
      if (pick === 'rules') break;
      game.sound.no();
      await this.tellNow(pick === 'small' ? 'court.small' : 'court.off');
    }
    this.fences.hide();
    this.fence.visible = true;
    game.stage.shadowsChanged();
    for (let i = 0; i < 4; i++) void game.wait(i * 0.16).then(() => game.sound.plank(i));
    await game.tween(0.7, (k) => this.fence.scale.set(1, Math.max(0.01, k), 1));
    void this.bot.hop(2, 0.3);
    await this.tellNow('court.fenceRight');
    this.next(6, t.fence);
    await this.quiz(text.five.quiz.court, 0.4);
    game.finish(this);
  }
  /** Shows one level on the shelf, empty or with what belongs there. */
  private rack(l: Level, words = ''): void {
    const p = this.shelf[l];
    p.visible = true;
    (p.userData.sign as Sign).visible = true;
    p.show(words ? [line(words)] : []);
  }
  override openWay(instantly: boolean): void {
    if (instantly) {
      this.head.say(t.law);
      this.sheet.show([line(t.cases.airline.text), line(t.guilty(t.cases.airline.who.maker), 'mark', { above: 0.3 })]);
      for (const u of t.uses) this.rack(u.level, u.text);
      this.fence.visible = true;
    }
    super.openWay(instantly);
  }
}
