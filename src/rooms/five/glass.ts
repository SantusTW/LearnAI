/** The glass letterbox: black out what the AI does not need, and nothing that it does need. */
import { Group, type Mesh } from 'three';
import { box } from '../../parts/parts.ts';
import { Townsperson } from '../../parts/people.ts';
import { discard } from '../../parts/tools.ts';
import type { TownLife } from '../../parts/town-life.ts';
import { PLOTS } from '../../places/rivertown.ts';
import type { Piece } from '../../text/en/five.ts';
import { text } from '../../text/lang.ts';
import type { Game, Thing } from '../../world/game.ts';
import { LOW } from '../../world/land.ts';
import { line, Paper } from '../../world/paper.ts';
import { Sign } from '../../world/signs.ts';
import { Place } from '../place.ts';

const t = text.five.glass;
type Letter = keyof typeof t.letters;
const LETTERS = Object.keys(t.letters) as Letter[];
/** The sheet of glass with the letter on it. */
const SHEET = { x: -3.1, up: 4.5, z: -9, w: 10.6, h: 5.6 } as const;
const SIDE = { x: 6.6, z: -8.8, w: 6.6 } as const;

interface Bit {
  kind: Piece[1];
  words: string;
  bar: Mesh;
  black: boolean;
  thing: Thing;
}

export class Glass extends Place<TownLife> {
  /** The pieces of the letter on the glass, also for the browser tests. */
  bits: Bit[] = [];
  private readonly sheet = new Group();
  private readonly ask: Paper;
  private readonly answer: Paper;
  private readonly outside: Sign;
  private readonly readers: Townsperson[];
  private readonly settings = new Group();
  private readonly lever: Group;
  /** Only there together with the settings: it lies in front of the letter. */
  private switch!: Thing;
  private readonly state: Sign;
  private readonly curtains = new Group();
  private readonly send;
  private open = false;
  private flip: (() => void) | null = null;

  constructor(game: Game, life: TownLife) {
    super(game, life, { id: 'glass', name: t.name, card: text.five.cards.glass, plot: PLOTS.glass, steps: 5, say: t.first });
    const f = this.frame;
    const { x, up, z, w, h } = SHEET;
    // The post office behind it, and the letterbox itself: everything of glass, with a frame.
    f.house(-12, -16, 24, 3, 8, 'h6', 'clay', { windows: [-10, 10.4] });
    life.land.cap(28, LOW + 9.1, 19.5, 26, 1.6);
    f.box(x, up, z - 0.1, w, h, 0.08, '#e4f3f6');
    for (const s of [-1, 1]) {
      f.box(x + s * (w / 2 + 0.16), 4, z, 0.32, 8, 0.5, '#4e9fb0');
      f.box(x, up + s * (h / 2 + 0.16), z, w + 0.6, 0.32, 0.5, '#4e9fb0');
    }
    f.box(x, 0.9, z, w + 0.6, 1.8, 0.7, '#3d6f86');
    f.box(x, 7.9, z, w + 1.4, 0.5, 1.4, '#3d6f86');
    f.box(x, 7.9, z + 0.72, 3.4, 0.16, 0.06, '#26303a');
    f.stop(x - w / 2 - 0.3, z - 0.4, x + w / 2 + 0.3, z + 0.3, 9);
    const title = new Sign(7, 0.5, t.name, { color: '#fbf4e6', max: 0.9, weight: 700 }, 120);
    title.position.set(x, 1.1, z + 0.36);
    f.add(title, this.sheet);
    // What is asked, and what comes back.
    for (const s of [-1, 1]) f.box(SIDE.x + s * 3.2, 2.6, SIDE.z - 0.1, 0.24, 5.2, 0.24, '#7c543b');
    f.stop(SIDE.x - 3.4, SIDE.z - 0.3, SIDE.x + 3.4, SIDE.z, 7);
    this.ask = new Paper(SIDE.w, 1.7, { back: '#fdf6e0', size: 0.2, middle: true }, 120);
    this.ask.position.set(SIDE.x, 6.1, SIDE.z + 0.06);
    this.answer = new Paper(SIDE.w, 3.5, { back: '#26303a', color: '#fbf4e6', soft: '#9fb4bd', size: 0.108 }, 120);
    this.answer.position.set(SIDE.x, 3.3, SIDE.z + 0.06);
    this.outside = new Sign(w, 0.72, '', { back: '#d0594a', color: '#ffffff', max: 0.56, weight: 700 }, 110);
    this.outside.position.set(x, up - h / 2 + 0.44, z + 0.14);
    this.outside.visible = false;
    f.add(this.ask, this.answer, this.outside);
    // People who walk by and look in.
    this.readers = [new Townsperson('shops').put(-10.9, 0, -9.4, 1.2), new Townsperson('student').put(-10.2, 0, -7.6, 1.5), new Townsperson('old').put(11.3, 0, -7.2, -1.3)];
    for (const r of this.readers) f.add(r.group);
    for (const [px, pz] of [[-10.9, -9.4], [-10.2, -7.6], [11.3, -7.2]] as const) f.stop(px, pz, px, pz, 2);
    game.everyFrame.add((dt) => {
      for (const r of this.readers) r.update(dt, game.time, game.lessMovement);
    });
    f.tree(-12, -3, 'hedge', 3);

    // The settings of an app: many switches, and only one that can be read.
    const phone = box(w, h, 0.1, '#eef2f5');
    phone.position.set(x, up, z + 0.02);
    const head = new Sign(w - 1, 0.8, t.settings, { color: '#26303a', max: 0.7, weight: 700, align: 'left' }, 110);
    head.position.set(x, up + 2.2, z + 0.1);
    this.settings.add(phone, head);
    this.lever = new Group();
    this.state = new Sign(1, 0.5, t.on, { color: '#3f9a5f', max: 0.8, weight: 700 }, 130);
    [0, 1, 2, 3].forEach((i) => {
      const y = up + 1.15 - i * 0.98;
      const real = i === 2;
      const row = new Paper(w - 3.4, 0.8, { back: '#ffffff', size: 0.4, middle: true, pad: 0.1 }, 100);
      row.show([real ? line(t.training, 'bold') : line([8, 6, 12, 5].map((n) => 'w'.repeat(n)).join(' '), 'noise')]);
      row.position.set(x - 1.3, y, z + 0.1);
      const track = box(1.3, 0.56, 0.06, real ? '#9ccfb0' : '#c3c5c0');
      track.position.set(x + w / 2 - 1.2, y, z + 0.1);
      const dot = box(0.5, 0.5, 0.12, '#ffffff');
      if (real) {
        dot.position.x = 0.36;
        this.lever.add(dot);
        this.lever.position.set(x + w / 2 - 1.2, y, z + 0.16);
        this.settings.add(this.lever);
        this.state.position.set(x + w / 2 - 2.5, y, z + 0.16);
        this.settings.add(this.state);
        this.switch = { name: 'switch', box: f.area(x, y - 0.4, z, w - 0.6, 0.8, 0.5), reach: 13, hint: () => (this.flip ? t.flip : null), use: () => this.flip?.() };
      } else {
        dot.position.set(x + w / 2 - 1.2 + (i % 2 ? 0.36 : -0.36), y, z + 0.16);
        this.settings.add(dot);
      }
      this.settings.add(row, track);
    });
    this.settings.visible = false;
    // What the town decides in the end: curtains.
    for (const s of [-1, 1]) for (let i = 0; i < 4; i++) {
      const c = box(0.62, h + 0.1, 0.16, i % 2 ? '#c9564a' : '#d0694f');
      c.position.set(x + s * (w / 2 - 0.34 - i * 0.56), up, z + 0.34 + (i % 2) * 0.08);
      this.curtains.add(c);
    }
    this.curtains.visible = false;
    f.add(this.settings, this.curtains);
    f.place();
    this.send = this.knob(SIDE.x, -5.4, t.send);
  }

  /** Puts a letter on the glass. Every piece can be blacked out with a click. */
  private lay(id: Letter): void {
    const { game, frame: f, sheet } = this;
    for (const b of this.bits) game.things.delete(b.thing);
    for (const o of [...sheet.children]) discard(o);
    const { x, up, z, w, h } = SHEET;
    const left = x - w / 2 + 0.5;
    this.bits = t.letters[id].lines.flatMap((row, i) => {
      let at = left;
      return row.map(([words, kind]): Bit => {
        const wide = Math.min(w - 1, 0.4 + words.length * 0.2);
        const y = up + h / 2 - 0.62 - i * 0.86;
        const s = new Sign(wide, 0.66, words, { color: '#26303a', max: 0.58, weight: 600 }, 120);
        s.position.set(at + wide / 2, y, z + 0.06);
        const bar = box(wide - 0.06, 0.54, 0.06, '#16191d');
        bar.position.set(at + wide / 2, y, z + 0.1);
        bar.visible = false;
        sheet.add(s, bar);
        const bit: Bit = { kind, words, bar, black: false, thing: {
          name: words, box: f.area(at + wide / 2, y - 0.38, z, wide, 0.76, 0.4), reach: 14,
          hint: () => (this.open ? (bit.black ? t.white : t.black) : null),
          use: () => {
            if (!this.open) return;
            bit.black = !bit.black;
            bar.visible = bit.black;
            game.sound.tick(bit.black ? 0.2 : 0.7);
          },
        } };
        game.things.add(bit.thing);
        at += wide + 0.16;
        return bit;
      });
    });
    this.ask.show([line(t.question, 'soft', { size: 0.8 }), line(t.letters[id].ask, 'bold')]);
    this.answer.show([line(t.answer, 'soft', { size: 0.9 })]);
  }
  private async one(id: Letter): Promise<void> {
    const { game } = this;
    this.lay(id);
    for (;;) {
      this.open = true;
      await this.pressed(this.send);
      this.open = false;
      const open = this.bits.filter((b) => b.kind === 'private' && !b.black);
      const missing = this.bits.some((b) => b.kind === 'needed' && b.black);
      game.sound.toss();
      await game.wait(0.5);
      const reply = (words: string) => this.answer.write(game, [line(t.answer, 'soft', { size: 0.9 }), line(words, 'plain', { above: 0.4 })], 16);
      if (!open.length && !missing) {
        await reply(t.letters[id].ok);
        game.sound.good();
        return;
      }
      if (open.length) {
        this.outside.say(`${t.outside} ${open.slice(0, 2).map((b) => b.words).join(', ')}`);
        this.outside.visible = true;
        for (const r of this.readers) r.up = true;
        game.sound.no();
        await this.tellNow('glass.seen');
      } else {
        await reply(t.letters[id].missing);
        game.sound.no();
        await this.tellNow('glass.missing');
        this.answer.show([line(t.answer, 'soft', { size: 0.9 })]);
      }
      this.outside.visible = false;
      for (const r of this.readers) r.up = false;
    }
  }

  protected override async lesson(): Promise<void> {
    if (this.done) return;
    const { game } = this;
    void this.tell('glass.intro');
    await this.one('doctor');
    await this.tellNow('glass.ok.doctor');
    this.next(2, t.friend);
    void this.tell('glass.friend');
    await this.one('friend');
    await this.tellNow('glass.ok.friend');
    this.next(3, t.work);
    void this.tell('glass.work');
    await this.one('work');
    await this.tellNow('glass.ok.work');

    this.next(4, t.lever);
    this.clear();
    this.settings.visible = true;
    void this.tell('glass.switch');
    game.things.add(this.switch);
    await new Promise<void>((ok) => (this.flip = ok));
    this.flip = null;
    game.things.delete(this.switch);
    game.sound.button();
    await game.tween(0.3, (k) => (this.lever.children[0]!.position.x = 0.36 - k * 0.72));
    this.state.say(t.off, { color: '#c9443a' });
    await this.tellNow('glass.off');
    this.next(5, t.lever);
    await this.quiz(text.five.quiz.glass, 0.4);
    game.finish(this);
  }
  private clear(): void {
    for (const b of this.bits) this.game.things.delete(b.thing);
    this.bits = [];
    this.sheet.visible = false;
  }
  override openWay(instantly: boolean): void {
    if (instantly) {
      this.lay(LETTERS[0]!);
      for (const b of this.bits) b.bar.visible = b.black = b.kind === 'private';
      this.answer.show([line(t.answer, 'soft', { size: 0.9 }), line(t.letters.doctor.ok, 'plain', { above: 0.4 })]);
    } else this.settings.visible = false;
    this.sheet.visible = true;
    this.curtains.visible = true;
    super.openWay(instantly);
  }
}
