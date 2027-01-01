/** The library: one AI behind a counter, one on a shelf that everybody may copy. What is better depends on who asks. */
import { Group } from 'three';
import { box } from '../../parts/parts.ts';
import { Townsperson, type Who } from '../../parts/people.ts';
import { Buttons } from '../../parts/tools.ts';
import type { TownLife } from '../../parts/town-life.ts';
import { PLOTS } from '../../places/rivertown.ts';
import { text } from '../../text/lang.ts';
import type { Game } from '../../world/game.ts';
import { LOW } from '../../world/land.ts';
import { line, Paper } from '../../world/paper.ts';
import { Sign } from '../../world/signs.ts';
import { Place } from '../place.ts';

const t = text.five.open;
type Side = 'counter' | 'shelf';
type Drawer = keyof typeof t.drawers;
const DRAWERS = Object.keys(t.drawers) as Drawer[];
const COUNTER = { x: -6.8, z: -10 } as const;
const SHELF = { x: 6.8, z: -10.6 } as const;
const GUESTS: readonly Who[] = ['doctor', 'student', 'sailor', 'couple'];
const COPIES = 3214;

/** An AI as a box with a friendly face. */
function machine(color: string, size: number): Group {
  const g = new Group();
  const add = (w: number, h: number, d: number, c: string, x: number, y: number, z: number, glow = 0) => {
    const m = box(w, h, d, c, glow);
    m.position.set(x, y, z);
    g.add(m);
  };
  add(1, 1, 0.7, color, 0, 0.5, 0);
  add(0.8, 0.5, 0.04, '#26303a', 0, 0.62, 0.36);
  for (const s of [-1, 1]) add(0.14, 0.18, 0.04, '#ffe9a8', s * 0.18, 0.66, 0.39, 0.5);
  add(0.3, 0.06, 0.04, '#ffe9a8', 0, 0.48, 0.39, 0.4);
  g.scale.setScalar(size);
  return g;
}

export class Open extends Place<TownLife> {
  /** Who went where, also for the browser tests. */
  readonly went: Side[] = [];
  private readonly visitors: Townsperson[];
  private readonly speech: Paper;
  private readonly notes: Record<Side, Sign>;
  private readonly shutter: Group;
  private readonly old: Group;
  private readonly fresh: Group;
  private readonly night: Group;
  private readonly chest = new Group();
  private readonly drawers: Record<Drawer, { box: Group; note: Sign }>;
  private readonly send: Buttons<Side>;
  private readonly morning;
  private readonly recall;
  private dark = false;
  private pulling: ((d: Drawer) => void) | null = null;

  constructor(game: Game, life: TownLife) {
    super(game, life, { id: 'open', name: t.name, card: text.five.cards.open, plot: PLOTS.open, steps: 5, say: t.first });
    const f = this.frame;
    f.fill(-12, 0, -16, 11, 9, -15, 'h1');
    f.fill(-12, 10, -16, 11, 10, -15, 'walnut');
    life.land.cap(117, LOW + 11, 19, 24, 2);
    const rows = ['#a8483a', '#3d6f78', '#c99433', '#5f7f4c', '#4a5f94', '#8a5f7d', '#d8c6a2', '#7a4f34'];
    // Books everywhere, except where the two AIs are.
    for (let i = 0; i < 4; i++) f.box(0, 1.2 + i * 2, -13.9, 5.4, 0.12, 0.8, '#8d6247');
    for (let i = 0; i < 44; i++) {
      const [k, r] = [i % 11, Math.floor(i / 11)];
      const h = 1.1 + ((i * 7) % 5) * 0.1;
      f.box(-2.4 + k * 0.47, 1.26 + r * 2 + h / 2, -13.8, 0.3, h, 0.56, rows[(i * 3) % 8]!);
    }
    f.stop(-3, -14.4, 2.9, -13.4, 6);

    // The counter with the clerk from the company.
    const { x: cx, z: cz } = COUNTER;
    f.box(cx, 0.65, cz, 7, 1.3, 1, '#3d6f86');
    f.box(cx, 1.36, cz, 7.3, 0.12, 1.3, '#fbf4e6');
    f.box(cx, 5.6, cz - 1, 8, 0.9, 0.5, '#3d6f86');
    for (const s of [-1, 1]) f.box(cx + s * 3.7, 2.6, cz - 1, 0.5, 5.2, 0.5, '#3d6f86');
    f.box(cx, 2.9, cz - 2.6, 7, 4.6, 0.2, '#dbe9ee');
    f.stop(cx - 4, cz - 2.8, cx + 3.9, cz + 0.4, 7);
    this.old = machine('#6c86b8', 2);
    this.fresh = machine('#b0548a', 2.2);
    for (const g of [this.old, this.fresh]) g.position.set(cx, 1.4, cz - 1.2);
    this.fresh.visible = false;
    this.shutter = new Group();
    for (let i = 0; i < 8; i++) {
      const slat = box(7, 0.46, 0.14, i % 2 ? '#8b95a1' : '#9aa4b0');
      slat.position.set(0, -i * 0.47, 0);
      this.shutter.add(slat);
    }
    this.shutter.position.set(cx, 4.9, cz - 0.6);
    this.shutter.visible = false;
    // The shelf: many small ones, and everybody may take a copy.
    const { x: sx, z: sz } = SHELF;
    f.box(sx, 2.9, sz - 0.5, 8, 5.8, 0.2, '#8d6247');
    for (const s of [-1, 1]) f.box(sx + s * 4, 2.9, sz, 0.3, 5.8, 1.2, '#7c543b');
    for (const up of [0.2, 2, 3.8, 5.7]) f.box(sx, up, sz, 8, 0.2, 1.2, '#a5784a');
    f.stop(sx - 4.2, sz - 0.7, sx + 4.1, sz + 0.5, 8);
    for (let i = 0; i < 12; i++) {
      const g = machine('#8aa95c', 1.15);
      g.position.set(sx - 2.9 + (i % 4) * 1.94, 0.32 + Math.floor(i / 4) * 1.8, sz + 0.05);
      f.add(g);
    }
    const sign = (words: string, x: number, up: number, z: number, w: number, back: string, color = '#fbf4e6') => {
      const s = new Sign(w, 0.72, words, { back, color, max: 0.6, weight: 700 }, 120);
      s.position.set(x, up, z);
      f.add(s);
      return s;
    };
    sign(t.counter, cx, 5.6, cz - 0.72, 5, '#26303a');
    sign(t.shelf, sx, 6.3, sz + 0.2, 5, '#26303a');
    this.notes = { counter: sign('', cx, 6.6, cz - 0.7, 8.2, '#ffd98a', '#26303a'), shelf: sign('', sx, 7.2, sz + 0.2, 7.4, '#ffd98a', '#26303a') };
    this.notes.counter.visible = this.notes.shelf.visible = false;
    f.add(this.old, this.fresh, this.shutter);

    // Who comes in, and what they say.
    this.speech = new Paper(8, 1.9, { back: '#ffffff', size: 0.16, middle: true }, 120);
    this.speech.position.set(0, 4.5, -8.2);
    this.speech.visible = false;
    f.add(this.speech);
    this.visitors = GUESTS.map((who) => {
      const p = new Townsperson(who, 1.1);
      p.group.visible = false;
      f.add(p.group);
      return p;
    });
    game.everyFrame.add((dt) => {
      for (const p of this.visitors) p.update(dt, game.time, game.lessMovement);
    });
    // A moon for the night.
    this.night = new Group();
    for (const [w, h] of [[1.5, 0.9], [0.9, 1.5], [1.2, 1.2]] as const) this.night.add(box(w, h, 0.3, '#fff3cf', 0.9));
    this.night.position.set(0, 9, -14);
    this.night.visible = false;
    f.add(this.night);

    // The chest of the open AI: three drawers.
    const body = box(8.4, 2.4, 1, '#7c543b');
    body.position.set(0, 1.2, -8.5);
    this.chest.add(body);
    this.drawers = Object.fromEntries(DRAWERS.map((d, i) => {
      const x = (i - 1) * 2.76;
      const g = new Group();
      const front = box(2.5, 1.7, 0.14, '#c99a63');
      const knob = box(0.5, 0.16, 0.16, '#edc35a');
      knob.position.set(0, -0.5, 0.12);
      const inside = box(2.3, 1.3, 1.1, '#3a2c22');
      inside.position.set(0, -0.1, -0.6);
      const name = new Sign(2.4, 0.86, t.drawers[d], { back: '#fbf4e6', max: 0.34, weight: 700 }, 130);
      name.position.set(0, 0.26, 0.09);
      g.add(front, knob, inside, name);
      g.position.set(x, 1.25, -7.98);
      const note = new Sign(2.6, 0.8, t.inside[d], { back: d === 'weights' ? '#26303a' : '#f2b7ab', color: d === 'weights' ? '#8dff9a' : '#7a2f26', max: 0.5, weight: 700 }, 130);
      note.position.set(x, 2.95, -7.6);
      note.visible = false;
      this.chest.add(g, note);
      game.things.add({
        name: `drawer ${d}`, box: f.area(x, 0.4, -8, 2.5, 1.7, 0.5), reach: 12,
        hint: () => (this.pulling && !note.visible ? t.pull : null),
        use: () => {
          if (note.visible) return;
          const done = this.pulling;
          this.pulling = null;
          done?.(d);
        },
      });
      return [d, { box: g, note }];
    })) as unknown as typeof this.drawers;
    this.chest.visible = false;
    f.add(this.chest);
    f.tree(-12, -3, 'hedge', 3);
    f.place();

    const at = (x: number, label: string, color: string) => {
      const [a, b] = f.at(x, -5.2);
      return { x: a, z: b, label, color, reach: 10 };
    };
    this.send = new Buttons(game, f.floor, { counter: at(-4.2, t.send.counter, '#6c86b8'), shelf: at(4.2, t.send.shelf, '#8aa95c') });
    this.morning = this.knob(0, -5.2, t.morning, '#edc35a');
    this.recall = this.knob(0, -5.2, t.call);
  }

  /** Somebody walks from one point to another, inside the place. */
  private async walk(p: Townsperson, x: number, z: number): Promise<void> {
    const from = p.group.position.clone();
    const far = Math.hypot(x - from.x, z - from.z);
    p.group.rotation.y = Math.atan2(x - from.x, z - from.z);
    await this.game.tween(far / 5, (k) => p.group.position.set(from.x + (x - from.x) * k, Math.abs(Math.sin(k * far * 2)) * 0.09, from.z + (z - from.z) * k), (k) => k);
  }
  private async four(): Promise<void> {
    const { game, visitors, speech } = this;
    for (const [i, v] of t.visitors.entries()) {
      const p = visitors[i]!;
      p.put(11.6, 0, -4.4, -1).group.visible = true;
      await this.walk(p, 0, -7.4);
      p.group.rotation.y = 0;
      speech.visible = true;
      speech.show([line(t.visitor(i + 1, t.visitors.length), 'soft', { size: 0.72 }), line(v.says, 'bold')]);
      for (;;) {
        const side = await this.send.press('counter', 'shelf');
        if (side === v.right) {
          this.went.push(side);
          break;
        }
        game.sound.no();
        await this.tellNow(v.wrong);
      }
      game.sound.good();
      speech.visible = false;
      await this.walk(p, (v.right === 'counter' ? COUNTER.x : SHELF.x) + (i > 1 ? 1.4 : -1.4), -8.4);
      p.group.rotation.y = Math.PI;
      p.up = true;
      void game.wait(1.6).then(() => (p.up = false));
    }
  }

  protected override async lesson(): Promise<void> {
    if (this.done) return;
    const { game } = this;
    void this.tell('open.intro');
    await this.four();
    await this.tellNow('open.both');

    this.next(2, t.night);
    void this.tell('open.morning');
    await this.pressed(this.morning);
    for (const p of this.visitors) p.group.visible = false;
    this.dark = this.night.visible = true;
    game.sound.gust();
    await game.wait(2.6);
    this.dark = this.night.visible = false;
    this.changed();
    game.sound.ring();
    await this.tellNow('open.changed');

    this.next(3, t.recall);
    void this.tell('open.recall');
    await this.pressed(this.recall);
    this.shutter.visible = true;
    game.sound.motor(0.8);
    await game.tween(0.8, (k) => (this.shutter.scale.y = Math.max(0.02, k)));
    game.sound.thump();
    this.notes.counter.say(t.repaired);
    await game.tween(1.8, (k) => this.notes.shelf.say(t.copies(Math.round(k * COPIES))));
    game.sound.no();
    await this.tellNow('open.gone');

    this.next(4, t.box);
    this.chest.visible = true;
    void this.tell('open.box');
    let left = DRAWERS.length;
    while (left--) {
      const d = await new Promise<Drawer>((ok) => (this.pulling = ok));
      this.pull(d);
      game.sound.door();
      await this.tellNow(`open.${d}`);
    }
    await this.tellNow('open.done');
    this.next(5, t.box);
    await this.quiz(text.five.quiz.open, 0.4);
    game.finish(this);
  }
  private changed(): void {
    this.old.visible = false;
    this.fresh.visible = true;
    this.notes.counter.visible = this.notes.shelf.visible = true;
    this.notes.counter.say(t.changed);
    this.notes.shelf.say(t.same);
  }
  private pull(d: Drawer, instantly = false): void {
    const { box: g, note } = this.drawers[d];
    note.visible = true;
    if (instantly) g.position.z = -7.4;
    else void this.game.tween(0.4, (k) => (g.position.z = -7.98 + k * 0.58));
  }
  /** One night goes by. */
  override update(dt: number): void {
    super.update(dt);
    if (this.dark) this.game.stage.mood(0, 0.72, 0);
  }
  override openWay(instantly: boolean): void {
    if (instantly) {
      this.changed();
      this.shutter.visible = this.chest.visible = true;
      this.notes.counter.say(t.repaired);
      this.notes.shelf.say(t.copies(COPIES));
      for (const d of DRAWERS) this.pull(d, true);
    }
    super.openWay(instantly);
  }
}
