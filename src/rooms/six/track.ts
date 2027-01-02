/** The test track: first write down what a good answer is, then let the helper drive through eight gates. Twice. Its answers are recorded. */
import { type Mesh, type MeshLambertMaterial } from 'three';
import { allRuns, answer, differs, HELPED_BY, HELPED_ON, lamps, shown } from '../../data/helper.ts';
import { type Case, CASES, type Fix, score } from '../../data/project.ts';
import { Pick, ROW } from '../../parts/cards.ts';
import { Helper } from '../../parts/helper.ts';
import type { LandLife } from '../../parts/land-life.ts';
import { box } from '../../parts/parts.ts';
import { Buttons } from '../../parts/tools.ts';
import { PLOTS } from '../../places/openfield.ts';
import { text } from '../../text/lang.ts';
import type { Game } from '../../world/game.ts';
import { LOW } from '../../world/land.ts';
import { type Block, blocksOf, line, Paper } from '../../world/paper.ts';
import { Sign } from '../../world/signs.ts';
import { Place } from '../place.ts';

const t = text.six.track;
/** The cases for which the player writes down what a good answer is, and those the player judges. */
export const WRITTEN: readonly Case[] = ['plain', 'long', 'unknown'];
export const JUDGED: readonly Case[] = ['plain', 'long', 'steps', 'fact'];
const NOTHING: ReadonlySet<Fix> = new Set();
/** The two boards behind the gates: the results on the left, and the answers on the right, where nothing on the screen covers them. */
const RESULTS = -8.3;
const BOARD = { x: 3.3, wide: 14.4, up: 7.25, high: 5.5, z: -13.3 } as const;
const Z = -11;
const gateX = (i: number) => -9.1 + i * 2.6;
type Spot = 'left' | 'middle' | 'right';
const SPOTS: readonly Spot[] = ['left', 'middle', 'right'];
/** Where the sentence that can be checked lies, for each of the three questions. */
export const MUST: readonly Spot[] = ['middle', 'left', 'right'];

/** About how many lines these blocks need on half of the board. */
const linesOf = (blocks: readonly Block[]) => blocks.reduce((n, b) => n + Math.ceil(b.runs.reduce((m, r) => m + r.text.length, 0) / 52) + (b.above ?? 0), 0);
/** Where a long text is cut, so that both columns are about the same. 0 if it is short enough for one. */
function half(blocks: readonly Block[]): number {
  if (blocks.length < 7) return 0;
  const high = (i: number) => Math.max(linesOf(blocks.slice(0, i)), linesOf(blocks.slice(i)));
  return blocks.map((_, i) => i).slice(2).reduce((best, i) => (high(i) < high(best) ? i : best));
}

export class Track extends Place<LandLife> {
  override readonly pipAt = [-9.4, -2.4] as const;
  /** How many of eight in every run, also for the browser tests. */
  readonly runs: number[] = [];
  private readonly board: Paper;
  /** The same question in both runs, side by side. */
  private readonly pair: readonly [Paper, Paper];
  private readonly credit: Sign;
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
      f.box(x, up, BOARD.z - 0.12, w + 0.4, h + 0.4, 0.2, '#47525f');
      for (const s of [-1, 1]) f.box(x + s * (w / 2 - 0.4), up / 2 - h / 4, BOARD.z - 0.2, 0.3, up - h / 2, 0.3, '#47525f');
    };
    stand(BOARD.x, BOARD.wide, BOARD.high, BOARD.up);
    stand(RESULTS, 6.4, BOARD.high, BOARD.up);
    f.stop(-11.6, BOARD.z - 0.6, 11.5, BOARD.z, 10);
    const sheet = (x: number, w: number) => {
      const p = new Paper(w, BOARD.high, { back: '#26303a', color: '#fbf4e6', soft: '#9fb0bf', size: 0.12 }, 130);
      p.position.set(x, BOARD.up, BOARD.z);
      f.add(p);
      return p;
    };
    this.board = sheet(BOARD.x, BOARD.wide);
    this.pair = [sheet(BOARD.x - BOARD.wide / 4 - 0.04, BOARD.wide / 2 - 0.08), sheet(BOARD.x + BOARD.wide / 4 + 0.04, BOARD.wide / 2 - 0.08)];
    this.table = new Paper(6.4, BOARD.high, { back: '#fbf4e6', size: 0.095 }, 110);
    this.table.position.set(RESULTS, BOARD.up, BOARD.z);
    const top = BOARD.up + BOARD.high / 2 + 0.42;
    f.box(BOARD.x, top, BOARD.z - 0.12, 9, 0.5, 0.2, '#47525f');
    this.credit = new Sign(8.8, 0.42, t.recorded(HELPED_BY, HELPED_ON), { color: '#f0d9a8', max: 0.72 }, 110);
    this.credit.position.set(BOARD.x, top, BOARD.z);
    f.add(this.table, this.credit);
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
    this.table.show([
      line(this.life.project.name, 'bold'),
      ...this.runs.map((n, i) => line(`${t.runs[i]}: ${t.score(n, CASES.length)}`, i ? 'bold' : 'plain', { above: 0.5, size: 1.1 })),
      ...(this.runs.length > 1 ? [line(t.all(allRuns(this.life.project.kind).join('\u00a0·\u00a0')), 'soft', { above: 0.7, size: 0.8 })] : []),
    ]);
  }
  /** One question, in one of the two runs its answer, and what a good one must have. */
  private show(c: Case, run: number | null, must = true): void {
    const { kind } = this.life.project;
    const k = text.six.projects[kind].cases[c];
    const a = run === null ? null : answer(kind, c, NOTHING, run);
    this.credit.visible = a !== null;
    const blocks = [
      line(t.gate(CASES.indexOf(c) + 1, CASES.length), 'soft', { size: 0.8 }),
      line(k.ask, 'bold', { above: 0.15 }),
      ...(a ? blocksOf(a.says).map((b, i) => (i ? b : { ...b, above: 0.35 })) : []),
      ...(must ? [{ runs: [{ text: `${t.must} `, ink: 'soft' as const }, { text: k.must, ink: 'gold' as const }], above: 0.45, size: 0.9 }] : []),
    ];
    // A long answer stands in two columns, so that its letters can be large.
    const at = a ? half(blocks) : 0;
    this.only(!at);
    this.board.show(blocks);
    if (at) this.pair.forEach((p, i) => p.show(i ? blocks.slice(at) : blocks.slice(0, at)));
  }
  private only(one: boolean): void {
    this.board.visible = one;
    for (const p of this.pair) p.visible = !one;
  }
  /** Both answers to the same question, which was asked in exactly the same way. */
  private compare(): void {
    const { kind } = this.life.project;
    const c = differs(kind);
    this.only(false);
    this.credit.visible = true;
    shown(kind).forEach((run, i) => this.pair[i]!.show([
      line(`${t.runs[i]}: ${lamps(kind, NOTHING, run)[c] ? t.good : t.bad}`, 'soft', { size: 0.8 }),
      line(text.six.projects[kind].cases[c].ask, 'bold', { above: 0.15 }),
      ...blocksOf(answer(kind, c, NOTHING, run).says).map((b, j) => (j ? b : { ...b, above: 0.35 })),
    ]));
  }

  /** All eight gates. In the first run, the player judges some of them. */
  private async round(nr: 0 | 1): Promise<void> {
    const { game, helper } = this;
    const run = shown(this.life.project.kind)[nr];
    const judge = nr === 0;
    const all = lamps(this.life.project.kind, NOTHING, run);
    CASES.forEach((_, i) => this.lamp(i, null));
    helper.light(null);
    this.at(-11.2);
    for (const [i, c] of CASES.entries()) {
      const mine = judge && JUDGED.includes(c);
      await this.drive(gateX(i), judge ? 0.8 : 0.45);
      const ok = all[c];
      this.show(c, null);
      await game.wait(mine ? 0.5 : judge ? 0.35 : 0.15);
      this.show(c, run);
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
      const [first, last] = shown(this.life.project.kind).map((run) => lamps(this.life.project.kind, NOTHING, run));
      CASES.forEach((c, i) => this.lamp(i, last![c]));
      this.runs.push(score(first!), score(last!));
      this.results();
      this.compare();
      return;
    }
    this.results();
    const { cases } = text.six.projects[this.life.project.kind];
    this.show(WRITTEN[0]!, null, false);
    void this.tell('track.intro');
    for (const [i, c] of WRITTEN.entries()) {
      this.show(c, null, false);
      let vague = i;
      for (const at of SPOTS) this.pick.say(at, at === MUST[i] ? cases[c].must : t.vague[vague++ % t.vague.length]!);
      while ((await this.pick.next(...SPOTS)) !== MUST[i]) {
        game.sound.no();
        void this.tellNow('track.vague');
      }
      game.sound.good();
      this.show(c, null);
      await game.wait(0.9);
    }
    this.pick.hide();
    this.next(2, t.begin);
    const ready = this.tellNow('track.ready');
    await this.pressed(this.start);
    void ready;
    this.say = t.judge;
    await this.round(0);
    this.next(3, t.again);
    await this.tellNow('track.three');
    await this.pressed(this.once);
    await this.round(1);
    this.compare();
    await this.tellNow('track.two');
    this.next(4, t.name);
    await this.quiz(text.six.quiz.track);
    game.finish(this);
  }
}
