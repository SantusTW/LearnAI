/**
 * The town meeting, the test of chapter 5. Nothing here is simply right: the player listens, puts ideas into
 * a bowl, and sees at once who raises a hand. Two thirds have to agree, and nobody may be left out.
 */
import { COINS, COST, GROUP_IDS, type Group as Party, handsOf, type Measure, MEASURES, MOST, PEOPLE, spent, type Vote, vote } from '../../data/town.ts';
import { Card3 } from '../../parts/cards.ts';
import { Townsperson } from '../../parts/people.ts';
import type { TownLife } from '../../parts/town-life.ts';
import { PLOTS } from '../../places/rivertown.ts';
import { text } from '../../text/lang.ts';
import type { Game, Thing } from '../../world/game.ts';
import { LOW } from '../../world/land.ts';
import { line, Paper } from '../../world/paper.ts';
import { Sign } from '../../world/signs.ts';
import { Place } from '../place.ts';

const t = text.five.meeting;
const COLORS: Record<Party, string> = { nurses: '#e9f3f4', old: '#a583b5', far: '#4a9c95', shops: '#d0714f', parents: '#6c86b8', young: '#8aa95c' };
/** The stands: two rows, one above the other. */
const ROWS = [{ up: 2.2, z: -11 }, { up: 3.5, z: -12.6 }] as const;
const groupAt = (i: number) => (i - 2.5) * 3.75;

export class Meeting extends Place<TownLife> {
  override readonly pipAt = [10.4, -1.6] as const;
  /** What lies in the bowl, also for the browser tests. */
  readonly chosen = new Set<Measure>();
  private readonly people: { group: Party; who: Townsperson }[] = [];
  private readonly names: Record<Party, Sign>;
  private readonly heard = new Set<Party>();
  private readonly speech: Paper;
  private readonly hands: Sign;
  private readonly coins: Sign;
  private readonly cards: Record<Measure, Card3>;
  private readonly bell;
  private listening: (() => void) | null = null;
  private open = false;
  private warned = new Set<Measure>();

  constructor(game: Game, life: TownLife) {
    super(game, life, { id: 'meeting', name: t.name, card: text.five.cards.meeting, plot: PLOTS.meeting, steps: 4, say: t.first });
    const f = this.frame;
    // The town hall, with a clock tower.
    f.fill(-12, 0, -17, 11, 8, -16, 'h2');
    f.fill(-12, 9, -17, 11, 9, -16, 'clay');
    f.fill(-3, 9, -17, 2, 16, -16, 'cream');
    f.fill(-4, 17, -17, 3, 17, -16, 'clay');
    f.fill(-2, 18, -17, 1, 18, -16, 'clay');
    f.round(-0.5, 13.6, -14.9, 3, 0.2, '#fbf4e6', [Math.PI / 2, 0, 0]);
    f.box(-0.5, 14.1, -14.76, 0.16, 1, 0.06, '#26303a');
    f.box(-0.1, 13.6, -14.76, 0.8, 0.16, 0.06, '#26303a');
    for (const x of [-10.4, -7.4, 6.4, 9.4]) {
      f.box(x, 6.9, -14.94, 1.7, 1.9, 0.1, '#fbf4e6');
      f.light(x, 6.9, -14.88, 1.4, 1.6, 0.1, '#fff0c9');
    }
    life.land.cap(152.5, LOW + 10, 48, 2, 24);
    const hall = new Sign(6, 0.9, text.five.way.hall, { back: '#9a3038', color: '#fbf4e6', max: 0.64, weight: 700 }, 110);
    hall.position.set(-0.5, 10.7, -14.9);
    f.add(hall);
    // The stands, and the people.
    for (const [i, { up, z }] of ROWS.entries()) {
      f.box(0, up / 2, z - 0.2, 23.4, up, 1.7, i ? '#8d6247' : '#a5784a');
      f.box(0, up + 0.02, z - 0.2, 23.6, 0.08, 1.8, '#c99a63');
    }
    f.stop(-11.7, -14, 11.6, -10.3, 9);
    this.names = Object.fromEntries(GROUP_IDS.map((g, i) => {
      const x = groupAt(i);
      for (let k = 0; k < 4; k++) {
        const { up, z } = ROWS[k >> 1]!;
        const who = new Townsperson(g, 1).put(x + (k % 2 ? 0.72 : -0.72) + (k > 1 ? 0.2 : 0), up + 0.06, z, 0);
        this.people.push({ group: g, who });
        f.add(who.group);
      }
      const s = new Sign(3.5, 0.6, t.groups[g].name, { back: COLORS[g], color: g === 'nurses' || g === 'young' || g === 'shops' ? '#26303a' : '#ffffff', max: 0.56, weight: 700 }, 120);
      s.position.set(x, 1.72, ROWS[0].z + 0.72);
      f.add(s);
      const thing: Thing = {
        name: `group ${g}`, box: f.area(x, 1.3, -11.6, 3.5, 4.4, 2.6), reach: 18,
        hint: () => (this.listening || this.open ? t.hear : null), use: () => this.hear(g),
      };
      game.things.add(thing);
      return [g, s];
    })) as Record<Party, Sign>;
    game.everyFrame.add((dt) => {
      for (const { who } of this.people) who.update(dt, game.time, game.lessMovement);
    });
    // What is said, and how the vote stands.
    this.speech = new Paper(13, 1.9, { back: '#ffffff', size: 0.17, middle: true }, 110);
    this.speech.position.set(0, 7.7, -10.4);
    this.speech.visible = false;
    this.hands = new Sign(8.4, 0.8, '', { back: '#26303a', color: '#ffd98a', max: 0.58, weight: 700 }, 110);
    this.hands.position.set(-3, 6.1, -10.4);
    this.coins = new Sign(4.4, 0.8, '', { back: '#edc35a', max: 0.6, weight: 700 }, 110);
    this.coins.position.set(5, 6.1, -10.4);
    this.hands.visible = this.coins.visible = false;
    f.add(this.speech, this.hands, this.coins);
    // A bowl on a table.
    f.box(0, 0.5, -7.6, 3, 1, 1.2, '#8d6247');
    f.round(0, 1.16, -7.6, 1.1, 0.3, '#cf9455');
    f.round(0, 1.32, -7.6, 0.9, 0.06, '#26303a');
    f.stop(-1.5, -8.2, 1.4, -7, 2);
    f.place();

    this.cards = Object.fromEntries(MEASURES.map((m, i) => {
      const back = i >= 5;
      const c = new Card3(f, ((i % 5) - 2) * 3.35, back ? -5.6 : -3.7, 3.1, m, `${t.ideas[m]} (${t.costs(COST[m])})`, () => (!this.open ? null : this.chosen.has(m) ? t.out : spent(this.chosen) + COST[m] > COINS ? t.dear : t.take), () => this.put(m), undefined, back ? 0.95 : 0);
      return [m, c];
    })) as Record<Measure, Card3>;
    this.bell = this.knob(-10.4, -3.4, t.bell, '#edc35a');
  }

  override enter(): void {
    const [x, z] = this.frame.at(-8.4, -7.6);
    if (!this.done) this.life.mayor.put(x, LOW, z, this.frame.plot.yaw + 0.4);
    super.enter();
  }

  private hear(g: Party): void {
    const { game, speech, heard } = this;
    if (!this.listening && !this.open) return;
    game.sound.type();
    speech.visible = true;
    void speech.write(game, [line(`${t.groups[g].name}:`, 'soft', { size: 0.75 }), line(t.groups[g].says, 'bold')], 22);
    for (const p of this.people) if (p.group === g && this.listening) {
      p.who.up = true;
      void game.wait(1.2).then(() => this.listening && (p.who.up = false));
    }
    heard.add(g);
    if (this.listening && heard.size === GROUP_IDS.length) this.listening();
  }
  /** Who would raise a hand right now. */
  private count(): Vote {
    const v = vote(this.chosen);
    for (const g of GROUP_IDS) {
      const up = handsOf(g, this.chosen);
      this.people.filter((p) => p.group === g).forEach((p, i) => (p.who.up = up[i]!));
    }
    this.hands.say(t.hands(v.hands, PEOPLE, MOST), { color: v.hands >= MOST ? '#8dff9a' : '#ffd98a' });
    this.coins.say(t.coins(COINS - spent(this.chosen)));
    return v;
  }
  private put(m: Measure): void {
    const { game, chosen } = this;
    if (!this.open) return;
    if (chosen.has(m)) chosen.delete(m);
    else if (spent(chosen) + COST[m] > COINS) {
      game.sound.no();
      void this.tellNow('meeting.poor');
      return;
    } else {
      chosen.add(m);
      game.sound.coin();
    }
    this.cards[m].choose(chosen.has(m));
    const before = this.people.filter((p) => p.who.up).length;
    const v = this.count();
    if (v.hands > before) game.sound.tick(Math.min(1, v.hands / MOST));
    else if (v.hands < before) game.sound.tick(0.1);
    // Two ideas that sound good at first, and frighten people.
    if ((m === 'alone' || m === 'cameras') && chosen.has(m) && !this.warned.has(m)) {
      this.warned.add(m);
      void this.tellNow(m === 'alone' ? 'meeting.alone' : 'meeting.cameras');
    }
  }

  protected override async lesson(): Promise<void> {
    if (this.done) return;
    const { game, life } = this;
    void life.mayor.hop(1, 0.3);
    await this.tell('meeting.mayor.hello');
    void this.tell('meeting.intro');
    this.say = t.listen;
    await new Promise<void>((ok) => (this.listening = ok));
    this.listening = null;

    this.next(2, t.choose);
    this.hands.visible = this.coins.visible = true;
    for (const m of MEASURES) this.cards[m].show(true);
    game.sound.lift();
    this.open = true;
    this.count();
    void this.tell('meeting.cards', 'meeting.vote');
    for (;;) {
      await this.pressed(this.bell);
      game.sound.ring();
      const v = this.count();
      if (v.passed) break;
      game.sound.no();
      if (v.hands >= MOST) {
        this.speech.visible = true;
        this.speech.show([line(t.left(v.left.map((g) => t.groups[g].name).join(', ')), 'bold')]);
        await this.tellNow('meeting.mayor.left');
      } else await this.tellNow('meeting.mayor.few');
    }
    this.open = false;
    this.next(3, t.passed);
    game.sound.cheer();
    this.speech.visible = true;
    this.speech.show([line(t.passed, 'bold', { size: 1.3 }), line(t.nobody, 'soft')]);
    void life.mayor.hop(2, 0.3);
    await this.tellNow('meeting.mayor.passed', 'meeting.done');
    this.next(4, t.passed);
    for (const m of MEASURES) if (!this.chosen.has(m)) this.cards[m].show(false);
    game.finish(this);
  }
  override openWay(instantly: boolean): void {
    if (instantly) {
      this.speech.visible = true;
      this.speech.show([line(t.passed, 'bold', { size: 1.3 }), line(t.nobody, 'soft')]);
      this.names.nurses.visible = true;
    }
    super.openWay(instantly);
  }
}
