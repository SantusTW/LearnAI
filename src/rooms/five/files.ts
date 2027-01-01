/** The job office: a tiny AI learns from old decisions, and learns what was unfair about them, too. */
import { type Column, COLUMNS, decidedFairly, ENOUGH, type File, Helper, oldFiles, twins, unfair } from '../../ai/fair.ts';
import { makeRng } from '../../ai/rng.ts';
import { Bars } from '../../parts/bars.ts';
import { Pick, ROW } from '../../parts/cards.ts';
import { Townsperson } from '../../parts/people.ts';
import type { TownLife } from '../../parts/town-life.ts';
import { PLOTS } from '../../places/rivertown.ts';
import { text } from '../../text/lang.ts';
import type { Game, Thing } from '../../world/game.ts';
import { LOW } from '../../world/land.ts';
import { picture, Sign } from '../../world/signs.ts';
import { Place } from '../place.ts';

const t = text.five.files;
type Reason = keyof typeof t.reasons;
type Idea = keyof typeof t.ideas;
const COLS = 6;
const SHOWN = 24;
/** So many unfair decisions have to be found. */
const FIND = 3;
const WALL = { x: -4.9, up: 4.6, z: -10 } as const;
const CARD = { w: 1.56, h: 1.18 } as const;
const MACHINE = { x: 6, up: 5.5, z: -9.6, w: 8.4 } as const;
/** Years of both twins. */
const SIX = 6;
const NEAR = '#e0a13c';
const FAR = '#4f7fc4';

/** 200 old decisions. What hangs on the wall comes from them, with some unfair ones among it. */
function pile(): { files: File[]; shown: File[] } {
  const files = oldFiles(200, makeRng(3));
  const wrong = files.filter(unfair).slice(0, 5);
  const rest = files.filter((f) => !unfair(f)).slice(0, SHOWN - wrong.length);
  const shown = [...rest];
  wrong.forEach((f, i) => shown.splice(3 + i * 5, 0, f));
  return { files, shown };
}

/** One old decision: where somebody lives, how much they have done before, and a stamp. */
function drawFile(f: File): ReturnType<typeof picture> {
  return picture(CARD.w, CARD.h, 120, (c, w, h) => {
    c.fillStyle = '#fbf4e6';
    c.beginPath();
    c.roundRect(0, 0, w, h, 8);
    c.fill();
    const color = f.far ? FAR : NEAR;
    c.fillStyle = color;
    c.fillRect(0, h - 12, w, 12);
    // A head and shoulders.
    c.fillRect(14, 52, 46, 40);
    c.fillStyle = '#f0c9a4';
    c.fillRect(20, 18, 34, 34);
    c.fillStyle = '#5d4a3a';
    c.fillRect(20, 14, 34, 10);
    c.fillStyle = '#26303a';
    c.fillRect(28, 32, 5, 6);
    c.fillRect(42, 32, 5, 6);
    c.font = "700 25px 'Lexend Variable', sans-serif";
    c.textBaseline = 'middle';
    c.fillText(t.years(f.years), 70, 30, w - 78);
    if (f.club) {
      // An oar: the badge of the rowing club.
      c.strokeStyle = '#8d6247';
      c.lineWidth = 6;
      c.beginPath();
      c.moveTo(74, 62);
      c.lineTo(112, 62);
      c.stroke();
      c.fillStyle = '#8d6247';
      c.fillRect(104, 54, 20, 16);
    }
    c.strokeStyle = c.fillStyle = f.yes ? '#3f9a5f' : '#c9443a';
    c.lineWidth = 5;
    c.strokeRect(w - 62, 80, 54, 38);
    c.font = "700 24px 'Lexend Variable', sans-serif";
    c.textAlign = 'center';
    c.fillText(f.yes ? t.yes : t.no, w - 35, 100, 48);
  });
}

export class Files extends Place<TownLife> {
  /** Also for the browser tests. */
  readonly helper = new Helper();
  readonly chances: [number, number] = [0, 0];
  private files: File[];
  private readonly shown: File[];
  private readonly cards: { thing: Thing; face: ReturnType<typeof picture> }[] = [];
  private readonly bars: Bars<Column>;
  private readonly result: Sign;
  private readonly signs: [Sign, Sign];
  private readonly people: Townsperson[];
  private readonly learn;
  private readonly test;
  private readonly cover;
  private readonly reasons: Pick<Reason>;
  private readonly ideas: Pick<Idea>;
  private fixing: (() => void) | null = null;
  private left = FIND;

  constructor(game: Game, life: TownLife) {
    super(game, life, { id: 'files', name: t.name, card: text.five.cards.files, plot: PLOTS.files, steps: 6, say: t.first });
    const f = this.frame;
    const { files, shown } = pile();
    this.files = files;
    this.shown = shown;
    // The office: a wall with cabinets, and the two sides of the river painted on it.
    f.fill(-12, 0, -16, 11, 9, -14, 'h3');
    f.fill(-12, 10, -16, 11, 10, -14, 'clay');
    life.land.cap(55, LOW + 11, 19.5, 24, 3);
    for (let i = 0; i < 12; i++) f.box(-11 + i * 2, 1.2, -12.9, 1.8, 2.4, 0.3, i % 2 ? '#8d6247' : '#9a6d4c');
    for (let i = 0; i < 24; i++) f.box(-11.45 + (i % 12) * 2 + 0.45, i < 12 ? 0.8 : 1.7, -12.7, 0.5, 0.12, 0.1, '#edc35a');
    const rows = SHOWN / COLS;
    f.box(WALL.x, WALL.up, WALL.z - 0.1, COLS * (CARD.w + 0.14) + 0.5, rows * (CARD.h + 0.14) + 0.5, 0.2, '#a8743c');
    for (const s of [-1, 1]) f.box(WALL.x + s * 5, 2.4, WALL.z - 0.3, 0.3, 4.8, 0.3, '#7c543b');
    f.stop(-10.4, WALL.z - 0.5, 0.4, WALL.z, 9);
    const head = new Sign(5.4, 0.6, t.wall, { back: '#26303a', color: '#fbf4e6', max: 0.6, weight: 700 }, 120);
    head.position.set(WALL.x, WALL.up + 3.3, WALL.z);
    f.add(head);
    // What the two colours mean.
    for (const [i, c, words] of [[-1, NEAR, t.near], [1, FAR, t.far]] as const) {
      f.box(WALL.x + i * 2.6 - 1.9, 1.5, WALL.z + 0.05, 0.5, 0.5, 0.1, c);
      const s = new Sign(3.6, 0.5, words, { back: '#fbf4e6', max: 0.66, weight: 600 }, 120);
      s.position.set(WALL.x + i * 2.6 + 0.3, 1.5, WALL.z + 0.06);
      f.add(s);
    }
    shown.forEach((file, i) => {
      const [x, up] = [WALL.x + ((i % COLS) - (COLS - 1) / 2) * (CARD.w + 0.14), WALL.up + ((rows - 1) / 2 - Math.floor(i / COLS)) * (CARD.h + 0.14)];
      const face = drawFile(file);
      face.position.set(x, up, WALL.z + 0.04);
      f.add(face);
      const thing: Thing = { name: `file ${i}`, box: f.area(x, up - CARD.h / 2, WALL.z, CARD.w, CARD.h, 0.4), reach: 14, hint: () => (this.fixing ? t.fix : null), use: () => this.fix(i) };
      game.things.add(thing);
      this.cards.push({ thing, face });
    });

    // The machine with its three knobs, and the two people it is tested with.
    this.bars = new Bars<Column>(game, f, { ...MACHINE, covered: t.covered, hint: t.thisKnob }, t.knobs);
    f.box(MACHINE.x, 1.6, MACHINE.z - 0.9, 8.6, 3.2, 1.4, '#55616f');
    f.box(MACHINE.x, 7.5, MACHINE.z - 0.14, 2.6, 0.5, 0.3, '#cf9455');
    for (const s of [-1, 1]) f.round(MACHINE.x + s * 3.4, 7.5, MACHINE.z - 0.1, 0.7, 0.3, '#edc35a', [Math.PI / 2, 0, 0]);
    f.stop(MACHINE.x - 4.4, MACHINE.z - 1.6, MACHINE.x + 4.4, MACHINE.z, 9);
    this.people = [new Townsperson('student', 1.05).put(MACHINE.x - 2.1, 0, -8, 0), new Townsperson('far', 1.05).put(MACHINE.x + 2.1, 0, -8, 0)];
    this.signs = [-1, 1].map((s, i) => {
      const name = new Sign(3.4, 0.46, `${t.twins[i]}, ${t.years(SIX)}`, { back: i ? FAR : NEAR, color: '#ffffff', max: 0.7, weight: 700 }, 130);
      name.position.set(MACHINE.x + s * 2.1, 2.14, -7.9);
      const says = new Sign(3.4, 0.7, '', { back: '#fbf4e6', max: 0.56, weight: 700 }, 130);
      says.position.set(MACHINE.x + s * 2.1, 2.76, -7.9);
      f.add(name, says);
      return says;
    }) as [Sign, Sign];
    for (const p of this.people) f.add(p.group);
    f.stop(MACHINE.x - 2.6, -8.4, MACHINE.x - 1.6, -7.6, 3);
    f.stop(MACHINE.x + 1.6, -8.4, MACHINE.x + 2.6, -7.6, 3);
    this.result = new Sign(9.6, 0.7, '', { back: '#26303a', color: '#ffd98a', max: 0.54, weight: 700 }, 110);
    this.result.position.set(WALL.x, 0.8, WALL.z + 0.2);
    this.result.visible = false;
    f.add(this.result);
    f.tree(-12, -3, 'hedge', 3);
    f.place();

    this.learn = this.knob(-0.6, -5.6, t.learn);
    this.test = this.knob(2.4, -5.4, t.test, '#4a9c95');
    this.cover = this.knob(2.4, -5.4, t.cover, '#6c86b8');
    this.reasons = new Pick(f, ROW, 4, t.reasons, t.take);
    this.ideas = new Pick(f, ROW, 4, t.ideas, t.take);
  }

  /** It reads all the files again and again. The knobs turn as they really do. */
  private async study(files: readonly File[]): Promise<void> {
    const { game, helper, bars } = this;
    const steps = [...this.turns(files)];
    let last = 0;
    await game.tween(2.6, (k) => {
      const now = Math.min(steps.length - 1, Math.floor(k * steps.length));
      for (const c of COLUMNS) bars.set(c, steps[now]![c] / 4);
      if (now - last > 24) {
        last = now;
        game.sound.tick(k);
      }
    });
    for (const c of COLUMNS) bars.set(c, helper.knobs[c] / 4);
    game.sound.pillar(0.9, 4);
  }
  private *turns(files: readonly File[]): Generator<Record<Column, number>> {
    for (const _ of this.helper.learn(files)) yield { ...this.helper.knobs };
  }
  /** The same person twice, with one difference. */
  private async tryTwins(): Promise<void> {
    const { game, helper, signs, people, chances } = this;
    twins(SIX).forEach((p, i) => (chances[i] = Math.round(helper.says(p) * 100)));
    for (const s of signs) s.say('…');
    for (const [i, s] of signs.entries()) {
      await game.wait(0.5);
      const yes = chances[i]! >= 50;
      s.say(t.chance(chances[i]!), { back: yes ? '#bfe3c6' : '#f2b7ab' });
      people[i]!.up = yes;
      game.sound.tick(yes ? 0.9 : 0.1);
    }
  }

  private fix(i: number): void {
    const { game, shown, cards, frame } = this;
    if (!this.fixing) return;
    const file = shown[i]!;
    if (!unfair(file)) {
      game.sound.no();
      void this.tellNow('files.notUnfair');
      return;
    }
    file.yes = true;
    const old = cards[i]!.face;
    const face = drawFile(file);
    face.position.copy(old.position);
    frame.add(face);
    old.removeFromParent();
    cards[i]!.face = face;
    game.sound.good();
    void game.tween(0.35, (k) => face.scale.setScalar(1 + Math.sin(k * Math.PI) * 0.16));
    this.left--;
    this.say = t.unfair(this.left);
    if (this.left === 0) this.fixing();
  }

  protected override async lesson(): Promise<void> {
    if (this.done) return;
    const { game, helper, bars } = this;
    void this.tell('files.intro');
    await this.pressed(this.learn);
    await this.study(this.files);
    void this.tellNow('files.learned');
    this.next(2, t.testing);
    await this.pressed(this.test);
    await this.tryTwins();

    this.next(3, t.why);
    void this.tellNow('files.twins');
    for (;;) {
      const why = await this.reasons.next('hate', 'old', 'chance');
      if (why === 'old') break;
      game.sound.no();
      await this.tellNow(why === 'hate' ? 'files.hate' : 'files.chance');
    }
    this.reasons.hide();
    await this.tellNow('files.why');

    this.next(4, t.coverSay);
    void this.tell('files.cover');
    await this.pressed(this.cover);
    helper.off.add('far');
    bars.cover('far', true);
    await this.study(this.files);
    await this.tryTwins();
    this.say = t.spy;
    void this.tellNow('files.still');
    while ((await bars.pick()) !== 'club') {
      game.sound.no();
      await this.tellNow('files.notYears');
    }
    game.sound.good();
    await this.tellNow('files.club');

    this.next(5, t.what);
    void this.tell('files.what');
    for (;;) {
      const idea = await this.ideas.next('more', 'before', 'correct');
      if (idea === 'correct') break;
      if (idea === 'more') {
        await this.study(oldFiles(2000, makeRng(8)));
        await this.tryTwins();
        await this.tellNow('files.more');
      } else {
        const good = this.files.filter((f) => f.far && f.years >= ENOUGH);
        this.result.say(t.before(good.filter(unfair).length, good.length));
        this.result.visible = true;
        await this.tellNow('files.before');
        this.result.visible = false;
      }
    }
    this.ideas.hide();
    this.say = t.unfair(FIND);
    void this.tellNow('files.correct');
    await new Promise<void>((ok) => (this.fixing = ok));
    this.fixing = null;
    await this.tellNow('files.corrected');
    this.correct();
    helper.off.clear();
    bars.cover('far', false);
    await this.study(this.files);
    this.say = t.testing;
    await this.pressed(this.test);
    await this.tryTwins();
    await this.tellNow('files.fair');
    this.next(6, t.testing);
    await this.quiz(text.five.quiz.files, 0.4);
    game.finish(this);
  }
  /** Everybody with enough experience gets a yes. */
  private correct(): void {
    this.files = decidedFairly(this.files);
    for (const [i, f] of this.shown.entries()) {
      const fair = f.years >= ENOUGH;
      if (f.yes === fair) continue;
      f.yes = fair;
      const old = this.cards[i]!.face;
      const face = drawFile(f);
      face.position.copy(old.position);
      this.frame.add(face);
      old.removeFromParent();
      this.cards[i]!.face = face;
    }
  }
  override openWay(instantly: boolean): void {
    if (instantly) {
      this.correct();
      const [a] = [...this.turns(this.files)].slice(-1);
      for (const c of COLUMNS) this.bars.set(c, a![c] / 4);
      twins(SIX).forEach((p, i) => {
        this.chances[i] = Math.round(this.helper.says(p) * 100);
        this.signs[i]!.say(t.chance(this.chances[i]!), { back: '#bfe3c6' });
      });
    }
    super.openWay(instantly);
  }
}
