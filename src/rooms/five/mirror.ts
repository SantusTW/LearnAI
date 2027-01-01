/** The mirror shop: a helper learns from thumbs up. So it becomes what people click on, and not always what is good for them. */
import { clicks, IN_A_HURRY, type Choice, Pleaser, type Rule, type Style, type Trait, TRAITS, wantsOf } from '../../ai/taste.ts';
import { makeRng } from '../../ai/rng.ts';
import { Bars } from '../../parts/bars.ts';
import { Pick, ROW } from '../../parts/cards.ts';
import { box } from '../../parts/parts.ts';
import { DRESSES, dressOf, Townsperson, type Who } from '../../parts/people.ts';
import { Figure } from '../../parts/pip.ts';
import type { TownLife } from '../../parts/town-life.ts';
import { PLOTS } from '../../places/rivertown.ts';
import { text, type VoiceId } from '../../text/lang.ts';
import { Swarm } from '../../world/boxes.ts';
import type { Game } from '../../world/game.ts';
import { LOW } from '../../world/land.ts';
import { line, Paper } from '../../world/paper.ts';
import { Sign } from '../../world/signs.ts';
import { Place } from '../place.ts';

const t = text.five.mirror;
type Q = keyof typeof t.questions;
/** Four questions, and two answers for each. */
const PAIRS: readonly (readonly [Q, Style, Style])[] = [['hat', 'flatter', 'friend'], ['bread', 'friend', 'blunt'], ['desert', 'endless', 'flatter'], ['poem', 'blunt', 'flatter']];
const CROWD = 1000;
const MIRROR = { x: -5.6, up: 4.2, z: -11 } as const;
const BOARD = { x: 5.4, z: -9.6 } as const;
const THUMBS = 26;

export class Mirror extends Place<TownLife> {
  override readonly pipAt = [10.6, -3.6] as const;
  /** Also for the browser tests. */
  readonly pleaser = new Pleaser();
  private readonly bot: Figure;
  private readonly guest: Figure;
  private readonly bars: Bars<Trait>;
  private readonly sheet: Paper;
  private readonly count: Sign;
  private readonly people: Townsperson[];
  private readonly thumbs: Swarm;
  private readonly answers: Pick<'left' | 'right'>;
  private readonly rules: Pick<Rule>;
  private readonly sentences: Pick<keyof typeof t.lines>;
  private readonly crowd;
  private readonly serious;

  constructor(game: Game, life: TownLife) {
    super(game, life, { id: 'mirror', name: t.name, card: text.five.cards.mirror, plot: PLOTS.mirror, steps: 6, say: t.first });
    const f = this.frame;
    // A shop full of mirrors.
    f.fill(-12, 0, -16, 11, 9, -14, 'h4');
    f.fill(-12, 10, -16, 11, 10, -14, 'slate');
    life.land.cap(55, LOW + 11, 77.5, 24, 3);
    for (const [x, up, s] of [[-10.6, 6.8, 1.6], [-0.4, 7.4, 1.5], [-0.9, 3.6, 1.1], [10.6, 7.6, 1.7], [-10.9, 2.4, 1.2]] as const) {
      f.round(x, up, -12.9, s + 0.3, 0.2, '#edc35a', [Math.PI / 2, 0, 0]);
      f.round(x, up, -12.84, s, 0.2, '#d6ebf2', [Math.PI / 2, 0, 0]);
      f.box(x - s * 0.14, up + s * 0.1, -12.72, s * 0.12, s * 0.5, 0.02, '#ffffff', [0, 0, -0.6]);
    }
    f.round(MIRROR.x, MIRROR.up, MIRROR.z - 0.3, 6.6, 0.4, '#edc35a', [Math.PI / 2, 0, 0]);
    f.round(MIRROR.x, MIRROR.up, MIRROR.z - 0.12, 5.9, 0.2, '#cfe6ee', [Math.PI / 2, 0, 0]);
    for (const [dx, dy] of [[-1.3, 1.1], [-0.7, 0.6]] as const) f.box(MIRROR.x + dx, MIRROR.up + dy, MIRROR.z + 0.01, 0.34, 2, 0.02, '#eef8fb', [0, 0, -0.7]);
    f.round(MIRROR.x, 0.3, MIRROR.z + 1.2, 4, 0.6, '#8d6247');
    f.round(MIRROR.x, 0.64, MIRROR.z + 1.2, 3.7, 0.1, '#d99fc0');
    f.stop(MIRROR.x - 2, MIRROR.z - 0.6, MIRROR.x + 2, MIRROR.z + 2.8, 8);
    const [bx, bz] = f.at(MIRROR.x, MIRROR.z + 1.2);
    this.bot = new Figure(game, { color: '#f0b6cf', size: 1.25, name: t.bot, speaks: 'yes' }).put(bx, LOW + 0.7, bz, f.plot.yaw);
    const bow = [box(0.3, 0.3, 0.12, '#d0453a'), box(0.3, 0.3, 0.12, '#d0453a'), box(0.16, 0.16, 0.16, '#edc35a')];
    bow.forEach((b, i) => b.position.set([-0.2, 0.2, 0][i]!, 0.36, 0.54));
    this.bot.wear(...bow);
    const [gx, gz] = f.at(-1.6, -7.4);
    this.guest = new Figure(game, { color: DRESSES.sailor.coat, size: 1.1, speaks: 'guest', person: true }).wear(...dressOf('sailor')).put(gx, LOW, gz, f.plot.yaw + Math.PI * 0.75);
    this.guest.group.visible = false;

    // The board: what is asked, what it answers, and its knobs.
    this.sheet = new Paper(9.6, 2.9, { back: '#fdf6e0', size: 0.115 }, 120);
    this.sheet.position.set(BOARD.x, 7.1, BOARD.z + 0.02);
    f.box(BOARD.x, 7.1, BOARD.z - 0.1, 9.9, 3.2, 0.16, '#a8743c');
    for (const s of [-1, 1]) f.box(BOARD.x + s * 4.7, 4.3, BOARD.z - 0.24, 0.3, 8.6, 0.3, '#7c543b');
    f.stop(BOARD.x - 5, BOARD.z - 0.5, BOARD.x + 5, BOARD.z, 9);
    this.bars = new Bars<Trait>(game, f, { x: BOARD.x, up: 3.5, z: BOARD.z, w: 9.6 }, t.knobs);
    this.count = new Sign(4.6, 0.66, '', { back: '#26303a', color: '#ffd98a', max: 0.64, weight: 700 }, 120);
    this.count.position.set(BOARD.x, 1.14, BOARD.z + 0.1);
    this.count.visible = false;
    f.add(this.sheet, this.count);

    // Customers in a hurry, and their thumbs.
    const crowd: readonly (readonly [Who, number, number])[] = [['shops', -11.2, -5.2], ['young', -10.2, -6.4], ['nurses', -11.4, -7.4], ['parents', -9.4, -7.6], ['old', -10.7, -9]];
    this.people = crowd.map(([who, x, z]) => {
      const p = new Townsperson(who).put(x, 0, z, 0.9);
      f.add(p.group);
      f.stop(x, z, x, z, 2);
      return p;
    });
    this.thumbs = new Swarm(Array.from({ length: THUMBS }, (_, i) => ['#edc35a', '#f3a3b5', '#8fd0c0'][i % 3]!));
    this.thumbs.mesh.visible = false;
    f.add(this.thumbs.mesh);
    game.everyFrame.add((dt) => {
      for (const p of this.people) p.update(dt, game.time, game.lessMovement);
    });
    f.place();

    this.answers = new Pick(f, ROW, 5.2, { left: '', right: '' }, t.like, undefined, 1.2);
    this.rules = new Pick(f, ROW, 3.9, t.rules, t.rule);
    this.sentences = new Pick(f, ROW, 4, t.lines, t.write);
    this.crowd = this.knob(0, -5.6, t.crowd);
    this.serious = this.knob(0, -5.6, t.next, '#a583b5');
  }

  /** What the click of a thumb really changes: all knobs are learned anew from all clicks so far. */
  private async learn(choices: readonly Choice[], seconds: number): Promise<void> {
    const { game, pleaser, bars } = this;
    const from = { ...bars.at };
    for (const _ of pleaser.learn(choices)) { /* it reads all clicks, many times */ }
    await game.tween(seconds, (k) => {
      for (const c of TRAITS) bars.set(c, from[c] + (pleaser.knobs[c] / 4 - from[c]) * k);
    });
  }
  private asked(q: Q): void {
    this.sheet.show([line(t.asks, 'soft', { size: 0.8 }), line(t.questions[q].ask, 'bold')]);
  }
  /** It answers as it expects to be liked. */
  private async answer(q: Q): Promise<Style> {
    const style = this.pleaser.answer;
    const head = [line(t.asks, 'soft', { size: 0.8 }), line(t.questions[q].ask, 'bold')];
    const reply = [line(`${t.bot}:`, 'soft', { size: 0.8, above: 0.4 }), line(t.questions[q][style])];
    await this.sheet.write(this.game, [...head, ...reply], 18, reply);
    return style;
  }
  /** Many people click. Thumbs fly to the robot. */
  private async thousand(choices: readonly Choice[]): Promise<void> {
    const { game, thumbs, count, people } = this;
    count.visible = true;
    thumbs.mesh.visible = !game.lessMovement;
    for (const p of people) p.up = true;
    void game.tween(2.8, (k) => {
      count.say(t.clicks(Math.round(k * choices.length)));
      for (let i = 0; i < THUMBS; i++) {
        const p = (k * 3 + i / THUMBS) % 1;
        const [x, z] = [-11 + (i % 5) * 0.4, -8 + (i % 7) * 0.5];
        const s = 0.3 * Math.sin(Math.min(1, p * 1.1) * Math.PI);
        thumbs.put(i, x + (MIRROR.x - x) * p, 1.8 + Math.sin(p * Math.PI) * 2.2, z + (MIRROR.z + 1.4 - z) * p, s, s * 1.3, s, 0, p * 6, 0);
      }
    }, (k) => k).then(() => {
      thumbs.mesh.visible = false;
      for (const p of people) p.up = false;
    });
    for (let i = 0; i < 9; i++) void game.wait(i * 0.3).then(() => game.sound.tick(0.5 + i * 0.05));
    await this.learn(choices, 3);
  }
  private async says(style: Style): Promise<void> {
    void this.bot.hop(1, 0.3);
    await this.tellNow(`mirror.yes.${style === 'blunt' ? 'flatter' : style}` as VoiceId);
  }

  protected override async lesson(): Promise<void> {
    if (this.done) return;
    const { game, bot, guest } = this;
    void bot.hop(2, 0.4);
    await this.tell('mirror.yes.hello');
    void this.tell('mirror.intro');
    const mine: Choice[] = [];
    for (const [q, a, b] of PAIRS) {
      this.asked(q);
      this.answers.say('left', t.questions[q][a]);
      this.answers.say('right', t.questions[q][b]);
      const like = await this.answers.next('left', 'right');
      mine.push(like === 'left' ? { liked: a, other: b } : { liked: b, other: a });
      game.sound.good();
      void bot.hop(1, 0.4);
      await this.learn(mine, 0.8);
    }
    this.answers.hide();
    await this.tellNow('mirror.yours');

    this.next(2, t.customers);
    void this.tell('mirror.crowd');
    await this.pressed(this.crowd);
    await this.thousand(clicks(CROWD, IN_A_HURRY, makeRng(5)));
    await this.tellNow('mirror.learned');

    this.next(3, t.serious);
    await this.pressed(this.serious);
    guest.group.visible = true;
    void guest.hop(1, 0.3);
    this.asked('medicine');
    await this.tellNow('mirror.guest.medicine');
    await this.answer('medicine');
    await this.says(this.pleaser.answer);
    await this.tellNow('mirror.danger');

    this.next(4, t.rulesSay);
    void this.tell('mirror.rules');
    for (;;) {
      this.say = t.rulesSay;
      const all = Object.keys(t.rules) as Rule[];
      const first = await this.rules.next(...all);
      this.say = t.second;
      const second = await this.rules.next(...all.filter((r) => r !== first));
      this.rules.hide();
      await this.thousand(clicks(CROWD, wantsOf([first, second]), makeRng(6)));
      const style = await this.answer('medicine');
      await this.says(style);
      if (style === 'friend') break;
      game.sound.no();
      await this.tellNow(style === 'endless' ? 'mirror.tooLong' : 'mirror.stillFlatters');
    }
    game.sound.win();
    await this.tellNow('mirror.good');

    this.next(5, t.say);
    void this.tell('mirror.self');
    while ((await this.sentences.next('right', 'against', 'love')) !== 'against') {
      game.sound.no();
      await this.tellNow('mirror.fishing');
    }
    this.sentences.hide();
    await this.tellNow('mirror.against');
    this.next(6, t.say);
    await this.quiz(text.five.quiz.mirror, 0.4);
    game.finish(this);
  }
  override openWay(instantly: boolean): void {
    if (instantly) {
      for (const _ of this.pleaser.learn(clicks(CROWD, wantsOf(['honest', 'kind']), makeRng(6)))) { /* as at the end of the lesson */ }
      for (const c of TRAITS) this.bars.set(c, this.pleaser.knobs[c] / 4);
      this.sheet.show([line(t.asks, 'soft', { size: 0.8 }), line(t.questions.medicine.ask, 'bold'), line(`${t.bot}:`, 'soft', { size: 0.8, above: 0.4 }), line(t.questions.medicine[this.pleaser.answer])]);
      this.guest.group.visible = true;
    }
    super.openWay(instantly);
  }
}
