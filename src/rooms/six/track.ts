/** The test track: first write down what a good answer is, then let the helper drive through eight gates. Twice. */
import { type Mesh, type MeshLambertMaterial } from 'three';
import { type Case, CASES, run, score } from '../../data/project.ts';
import { Pick, ROW } from '../../parts/cards.ts';
import { Helper } from '../../parts/helper.ts';
import type { LandLife } from '../../parts/land-life.ts';
import { box } from '../../parts/parts.ts';
import { Buttons } from '../../parts/tools.ts';
import { PLOTS } from '../../places/openfield.ts';
import { text } from '../../text/lang.ts';
import type { Game } from '../../world/game.ts';
import { LOW } from '../../world/land.ts';
import { line, Paper } from '../../world/paper.ts';
import { Sign } from '../../world/signs.ts';
import { Place } from '../place.ts';

const t = text.six.track;
/** The cases for which the player writes down what a good answer is, and those the player judges. */
export const WRITTEN: readonly Case[] = ['plain', 'long', 'unknown'];
export const JUDGED: readonly Case[] = ['plain', 'long', 'steps', 'fact'];
const Z = -11;
const gateX = (i: number) => -9.1 + i * 2.6;
type Spot = 'left' | 'middle' | 'right';
const SPOTS: readonly Spot[] = ['left', 'middle', 'right'];
/** Where the sentence that can be checked lies, for each of the three questions. */
export const MUST: readonly Spot[] = ['middle', 'left', 'right'];

export class Track extends Place<LandLife> {
  override readonly pipAt = [-9.4, -2.4] as const;
  /** How many of eight in every run, also for the browser tests. */
  readonly runs: number[] = [];
  private readonly board: Paper;
  private readonly table: Paper;
  private readonly helper: Helper;
  private readonly lamps: Mesh<never, MeshLambertMaterial>[] = [];
  private readonly flags: Sign[] = [];
  private readonly pick: Pick<Spot>;
  private readonly buttons: Buttons<'good' | 'bad'>;
  private readonly start;
  private readonly once;

  constructor(game: Game, life: LandLife) {
    super(game, life, { id: 'track', name: t.name, card: text.six.cards.track, plot: PLOTS.track, steps: 4, say: t.first });
    const f = this.frame;
    // Rails through eight gates.
    f.box(0, 0.04, Z, 23.4, 0.08, 2.4, '#d3bd95');
    for (const dz of [-0.42, 0.42]) f.box(0, 0.16, Z + dz, 23, 0.1, 0.1, '#55616f');
    for (let i = 0; i < 28; i++) f.box(-11.3 + i * 0.84, 0.1, Z, 0.34, 0.08, 1.5, '#8d6247');
    CASES.forEach((_, i) => {
      const x = gateX(i);
      for (const s of [-1, 1]) f.box(x, 1.3, Z + s * 1.25, 0.24, 2.6, 0.24, i % 2 ? '#d0453a' : '#fbf4e6');
      f.box(x, 2.68, Z, 0.34, 0.24, 2.9, '#47525f');
      const lamp = box(0.62, 0.62, 0.62, '#8b95a1', 0.2) as unknown as Mesh<never, MeshLambertMaterial>;
      lamp.position.set(x, 3.14, Z + 0.9);
      this.lamps.push(lamp);
      const flag = new Sign(0.7, 0.5, String(i + 1), { back: '#26303a', color: '#fbf4e6', max: 0.8, weight: 700 }, 120);
      flag.position.set(x, 2.1, Z + 1.4);
      this.flags.push(flag);
      f.add(lamp, flag);
    });
    f.stop(-12, Z - 1.4, 11.9, Z + 1.3, 4);
    // Two big boards behind it: the question with its answer, and the results.
    const stand = (x: number, w: number, h: number, up: number) => {
      f.box(x, up, -14.9, w + 0.4, h + 0.4, 0.2, '#47525f');
      for (const s of [-1, 1]) f.box(x + s * (w / 2 - 0.4), up / 2 - h / 4, -15, 0.3, up - h / 2, 0.3, '#47525f');
    };
    stand(-3.3, 14.4, 3.7, 5.9);
    stand(8.3, 6.4, 3.7, 5.9);
    f.stop(-11.5, -15.4, 11.6, -14.8, 9);
    this.board = new Paper(14.4, 3.7, { back: '#26303a', color: '#fbf4e6', soft: '#9fb0bf', size: 0.16 }, 100);
    this.board.position.set(-3.3, 5.9, -14.78);
    this.table = new Paper(6.4, 3.7, { back: '#fbf4e6', size: 0.15 }, 110);
    this.table.position.set(8.3, 5.9, -14.78);
    f.add(this.board, this.table);
    // Bales of straw in front, for the audience.
    for (const x of [-10.6, 10.4]) {
      f.box(x, 0.35, -7.4, 1.6, 0.7, 1, '#dcb85c');
      f.box(x, 0.35, -6.1, 1.6, 0.7, 1, '#e3c46e');
      f.box(x, 1.02, -6.8, 1.6, 0.66, 1, '#dcb85c', [0, 0.2, 0]);
      f.stop(x - 0.8, -7.9, x + 0.7, -5.7, 2);
    }
    f.place();
    this.helper = new Helper(game, 0.95);
    this.helper.group.rotation.y = Math.PI / 2;
    f.add(this.helper.group);
    this.at(-11.2);
    this.pick = new Pick(f, ROW, 4.6, { left: '', middle: '', right: '' }, t.pick);
    const place = (x: number, label: string, color: string) => {
      const [a, b] = f.at(x, -6.6);
      return { x: a, z: b, label, color };
    };
    this.buttons = new Buttons(game, LOW, { good: place(-2.4, t.good, '#4fae6c'), bad: place(2.4, t.bad, '#d0453a') });
    this.start = this.knob(0, -6.6, text.six.start, '#edc35a');
    this.once = this.knob(0, -6.6, t.once, '#edc35a');
    this.results();
  }

  private at(x: number): void {
    this.helper.group.position.set(x, 0.14, Z);
  }
  private async drive(to: number, seconds: number): Promise<void> {
    const from = this.helper.group.position.x;
    let last = from;
    await this.game.tween(seconds, (k) => {
      const x = from + (to - from) * k;
      this.helper.roll(x - last);
      last = x;
      this.at(x);
    });
  }
  private lamp(i: number, on: boolean | null): void {
    const c = on === null ? '#8b95a1' : on ? '#57d977' : '#e0483c';
    const { material } = this.lamps[i]!;
    material.color.set(c);
    material.emissive.set(c);
    material.emissiveIntensity = on === null ? 0.2 : 0.95;
  }
  private results(): void {
    this.table.show([line(this.life.project.name, 'bold'), ...this.runs.map((n, i) => line(`${t.runs[i]}: ${t.score(n, CASES.length)}`, i ? 'bold' : 'plain', { above: 0.5, size: 1.1 }))]);
  }
  private show(i: number, c: Case, answer: string | null, must = true): void {
    const k = text.six.projects[this.life.project.kind].cases[c];
    this.board.show([
      line(t.gate(i + 1, CASES.length), 'soft', { size: 0.8 }),
      line(k.ask, 'bold', { above: 0.15 }),
      ...(answer === null ? [] : [line(answer, 'plain', { above: 0.35 })]),
      ...(must ? [{ runs: [{ text: `${t.must} `, ink: 'soft' as const }, { text: k.must, ink: 'gold' as const }], above: 0.45, size: 0.9 }] : []),
    ]);
  }

  /** All eight gates. The first ones are judged by the player. */
  private async round(luck: boolean, judge: boolean): Promise<void> {
    const { game, helper } = this;
    const all = run(new Set(), luck);
    const { cases } = text.six.projects[this.life.project.kind];
    CASES.forEach((_, i) => this.lamp(i, null));
    helper.light(null);
    this.at(-11.2);
    for (const [i, c] of CASES.entries()) {
      const mine = judge && JUDGED.includes(c);
      await this.drive(gateX(i), judge ? 0.8 : 0.45);
      const ok = all[c];
      this.show(i, c, null);
      await game.wait(mine ? 0.5 : judge ? 0.35 : 0.15);
      this.show(i, c, ok ? cases[c].good : cases[c].bad);
      game.sound.type();
      if (mine) {
        const names = ok ? 'good' : 'bad';
        for (;;) {
          const said = await this.buttons.press('good', 'bad');
          if (said === names) break;
          game.sound.no();
          void this.tellNow('track.look');
        }
      } else await game.wait(judge ? 1.5 : 0.75);
      this.lamp(i, ok);
      helper.light(ok);
      if (ok) game.sound.good();
      else game.sound.no();
      await game.wait(judge ? 0.35 : 0.2);
      if (mine && c === JUDGED.at(-1)) void this.tellNow('track.rest');
    }
    await this.drive(11, 0.6);
    this.runs.push(score(all));
    this.results();
  }

  protected override async lesson(): Promise<void> {
    const { game } = this;
    if (this.done) {
      const last = run(new Set(), false);
      CASES.forEach((c, i) => this.lamp(i, last[c]));
      this.runs.push(score(run(new Set(), true)), score(last));
      this.results();
      this.show(0, 'plain', text.six.projects[this.life.project.kind].cases.plain.good);
      return;
    }
    this.results();
    const { cases } = text.six.projects[this.life.project.kind];
    this.show(0, WRITTEN[0]!, null, false);
    void this.tell('track.intro');
    for (const [i, c] of WRITTEN.entries()) {
      this.show(CASES.indexOf(c), c, null, false);
      let vague = i;
      for (const at of SPOTS) this.pick.say(at, at === MUST[i] ? cases[c].must : t.vague[vague++ % t.vague.length]!);
      while ((await this.pick.next(...SPOTS)) !== MUST[i]) {
        game.sound.no();
        void this.tellNow('track.vague');
      }
      game.sound.good();
      this.show(CASES.indexOf(c), c, null);
      await game.wait(0.9);
    }
    this.pick.hide();
    this.next(2, t.begin);
    const ready = this.tellNow('track.ready');
    await this.pressed(this.start);
    void ready;
    this.say = t.judge;
    await this.round(true, true);
    this.next(3, t.again);
    await this.tellNow('track.three');
    await this.pressed(this.once);
    await this.round(false, false);
    await this.tellNow('track.two');
    this.next(4, t.name);
    await this.quiz(text.six.quiz.track);
    game.finish(this);
  }
}
