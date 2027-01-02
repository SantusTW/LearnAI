/** The repair shop: one part after the other is built into the helper, and after each one, all eight tests run again. */
import { Group, type Mesh, type MeshLambertMaterial } from 'three';
import { answer, FULL, HELPED_BY, HELPED_ON, lamps } from '../../data/helper.ts';
import { build, type Case, CASES, type Fix, score } from '../../data/project.ts';
import { Helper } from '../../parts/helper.ts';
import type { LandLife } from '../../parts/land-life.ts';
import { box } from '../../parts/parts.ts';
import { PLOTS } from '../../places/openfield.ts';
import { text, type VoiceId } from '../../text/lang.ts';
import type { Game, Thing } from '../../world/game.ts';
import { blocksOf, line, Paper } from '../../world/paper.ts';
import { Sign } from '../../world/signs.ts';
import { Place } from '../place.ts';

const t = text.six.repair;
/** The parts on the wall. The second version of the first rule appears when the first one is built in. */
const WALL: readonly Fix[] = ['short', 'page', 'tool', 'human', 'example', 'tuning'];
/** The question that shows best what a part has done. Every answer was recorded with it. */
const SHOWS: Partial<Record<Fix, Case>> = { short: 'steps', list: 'steps', page: 'fact', tool: 'today', human: 'decide', example: 'style' };
const COLORS: Record<Fix, string> = { short: '#d0453a', list: '#4a9c95', page: '#c99a63', tool: '#6c86b8', human: '#d0714f', example: '#edc35a', tuning: '#9a3038' };
const LAMPS = { x: -7.3, up: 3.2, z: -12.6 } as const;
const PARTS = { x: 7.3, up: 3.2, z: -12.6 } as const;
const STEP = 0.66;

export class Repair extends Place<LandLife> {
  override readonly pipAt = [-9.8, -4.6] as const;
  /** What is built in, and how every run went. Also for the browser tests. */
  has: ReadonlySet<Fix> = new Set();
  readonly runs: number[] = [];
  private now = lamps(this.life.project.kind, this.has);
  private readonly helper: Helper;
  private readonly lift = new Group();
  private readonly paper: Paper;
  private readonly credit: Sign;
  private readonly history: Paper;
  private readonly lamps: Record<Case, Mesh<never, MeshLambertMaterial>>;
  private readonly labels: Partial<Record<Fix, { sign: Sign; group: Group; thing: Thing }>> = {};
  private looked = false;
  private busy = true;
  private tried = false;
  private ended: (() => void) | null = null;

  constructor(game: Game, life: LandLife) {
    super(game, life, { id: 'repair', name: t.name, card: text.six.cards.repair, plot: PLOTS.repair, steps: 3, say: t.first });
    const f = this.frame;
    // A workshop, open to the front.
    f.box(0, 3.6, -15.8, 24, 7.2, 0.3, '#e9dcc2');
    for (let i = 0; i < 13; i++) f.box(-12 + i * 2, 3.6, -15.6, 0.14, 7.2, 0.1, '#c9b48a');
    for (const s of [-1, 1]) f.box(s * 12, 3.6, -14, 0.3, 7.2, 3.6, '#d9c9a5');
    f.box(0, 7.4, -13.6, 25, 0.3, 5, '#d0714f', [0.06, 0, 0]);
    f.stop(-12.4, -16, 12.3, -15.4, 9);
    f.stop(-12.4, -15.4, -11.6, -12.2, 9);
    f.stop(11.6, -15.4, 12.3, -12.2, 9);
    for (const s of [-1, 1]) for (const z of [-11.6]) f.box(s * 12, 3.6, z, 0.4, 7.2, 0.4, '#8d6247');
    // The lift with the helper on it.
    f.box(0, 0.06, -11.6, 4.6, 0.12, 4, '#edc35a');
    f.box(0, 0.08, -11.6, 4.2, 0.12, 3.6, '#8b95a1');
    f.stop(-2.2, -13.4, 2.1, -9.8, 7);
    const plate = box(3, 0.2, 2.6, '#47525f');
    plate.position.y = 0;
    const pole = box(0.7, 3, 0.7, '#9aa4b0');
    pole.position.y = -1.6;
    this.helper = new Helper(game, 1.25);
    this.helper.group.position.y = 0.1;
    this.helper.group.rotation.y = -0.35;
    this.lift.add(plate, pole, this.helper.group);
    this.lift.position.set(0, 0.9, -11.6);
    f.add(this.lift);

    // The eight lamps on the left.
    const wall = (at: { x: number; up: number; z: number }, w: number, name: string, rows: number) => {
      const h = rows * STEP + 1;
      f.box(at.x, at.up, at.z - 0.12, w + 0.4, h + 0.4, 0.2, '#47525f');
      f.box(at.x, at.up, at.z, w, h, 0.06, '#26303a');
      const s = new Sign(w - 0.4, 0.62, name, { color: '#f2c84b', max: 0.72, weight: 700, align: 'left' }, 110);
      s.position.set(at.x, at.up + h / 2 - 0.45, at.z + 0.06);
      f.add(s);
      for (const k of [-1, 1]) f.box(at.x + k * (w / 2 - 0.3), (at.up - h / 2) / 2, at.z - 0.1, 0.24, at.up - h / 2, 0.24, '#47525f');
      f.stop(at.x - w / 2, at.z - 0.3, at.x + w / 2 - 0.1, at.z + 0.2, 8);
      return (i: number) => at.up + h / 2 - 1.1 - i * STEP;
    };
    const lampAt = wall(LAMPS, 6.4, text.six.track.name, CASES.length);
    this.lamps = Object.fromEntries(CASES.map((c, i) => {
      const y = lampAt(i);
      const lamp = box(0.44, 0.44, 0.3, '#8b95a1', 0.2) as unknown as Mesh<never, MeshLambertMaterial>;
      lamp.position.set(LAMPS.x - 2.75, y, LAMPS.z + 0.16);
      const label = new Sign(4.9, 0.54, `${i + 1}. ${t.cases[c]}`, { color: '#fbf4e6', max: 0.7, align: 'left' }, 110);
      label.position.set(LAMPS.x + 0.1, y, LAMPS.z + 0.06);
      f.add(lamp, label);
      game.things.add({ name: `lamp ${c}`, box: f.area(LAMPS.x, y - STEP / 2 + 0.03, LAMPS.z + 0.1, 6.2, STEP - 0.06, 0.4), reach: 16, hint: () => (this.now[c] || this.busy ? null : t.see), use: () => this.look(c) });
      return [c, lamp];
    })) as unknown as typeof this.lamps;

    // The parts on the right.
    const partAt = wall(PARTS, 6.4, t.wall, CASES.length);
    const row = (fix: Fix, i: number) => {
      const y = partAt(i) - i * 0.18;
      const group = new Group();
      const icon = box(0.5, 0.5, 0.3, COLORS[fix], 0.15);
      icon.position.set(-2.7, 0, 0.14);
      const sign = new Sign(5, 0.7, text.six.projects[this.life.project.kind].parts[fix], { color: '#fbf4e6', max: 0.56, weight: 600, align: 'left' }, 110);
      sign.position.set(0.16, 0, 0.06);
      group.add(icon, sign);
      group.position.set(PARTS.x, y, PARTS.z);
      f.add(group);
      const thing: Thing = {
        name: `part ${fix}`, box: f.area(PARTS.x, y - 0.38, PARTS.z + 0.1, 6.2, 0.76, 0.4), reach: 16,
        hint: () => (this.busy || !this.looked ? null : this.has.has(fix) ? t.isIn : t.build),
        use: () => {
          if (!this.busy && this.looked && !this.has.has(fix)) void this.fit(fix);
        },
      };
      game.things.add(thing);
      this.labels[fix] = { sign, group, thing };
    };
    WALL.forEach((fix, i) => row(fix, i));
    row('list', 0);
    this.hang('list', false);

    // What went wrong, above the helper, and all runs so far.
    f.box(0, 5.4, -11.7, 7.4, 3.3, 0.16, '#8d6247');
    this.paper = new Paper(7.1, 2.7, { back: '#fbf4e6', size: 0.11 }, 160);
    this.paper.position.set(0, 5.6, -11.6);
    this.credit = new Sign(6.9, 0.3, t.recorded(HELPED_BY, HELPED_ON), { color: '#f0d9a8', max: 0.76 }, 120);
    this.credit.position.set(0, 4, -11.6);
    f.add(this.credit);
    f.box(0, 0.75, -7.1, 5, 1.1, 0.14, '#8d6247', [-0.4, 0, 0]);
    this.history = new Paper(4.8, 0.95, { back: '#26303a', color: '#fbf4e6', size: 0.26, middle: true }, 120);
    this.history.position.set(0, 0.78, -7);
    this.history.rotation.x = -0.4;
    f.add(this.paper, this.history);
    f.stop(-2.5, -7.4, 2.4, -6.9, 3);
    f.place();
    this.show();
  }

  /** The two versions of the first rule share one row: only the one that hangs there can be used. */
  private hang(fix: Fix, on: boolean): void {
    const { group, thing } = this.labels[fix]!;
    group.visible = on;
    if (on) this.game.things.add(thing);
    else this.game.things.delete(thing);
  }
  private light(c: Case, on: boolean | null): void {
    const color = on === null ? '#8b95a1' : on ? '#57d977' : '#e0483c';
    const { material } = this.lamps[c];
    material.color.set(color);
    material.emissive.set(color);
    material.emissiveIntensity = on === null ? 0.15 : 0.95;
  }
  private show(): void {
    for (const c of CASES) this.light(c, this.now[c]);
    this.history.show([line(this.runs.length ? this.runs.map((n, i) => `${t.run(i + 1)}: ${n}`).slice(-3).join('   ') : text.six.track.score(score(this.now), CASES.length), 'bold')]);
  }
  /** One question, and what the helper says to it with all that is built in now. */
  private answers(c: Case): void {
    const { kind } = this.life.project;
    const k = text.six.projects[kind].cases[c];
    const { says, used } = answer(kind, c, this.has);
    this.credit.visible = true;
    this.paper.show([
      line(k.ask, 'bold'),
      ...(used ? [line(t.used(used.join(', ')), 'soft', { above: 0.25, size: 0.85 })] : []),
      ...blocksOf(says).map((b, i) => (i ? b : { ...b, above: 0.25 })),
      { runs: [{ text: `${text.six.track.must} `, ink: 'soft' }, { text: k.must, ink: 'gold' }], above: 0.4, size: 0.9 },
    ]);
  }
  private note(...blocks: Parameters<Paper['show']>[0]): void {
    this.credit.visible = false;
    this.paper.show(blocks);
  }
  private look(c: Case): void {
    this.game.sound.button();
    this.answers(c);
    if (this.looked) return;
    this.looked = true;
    this.next(2, t.part);
  }

  /** Builds one part in, and lets all eight tests run again. */
  private async fit(fix: Fix): Promise<void> {
    const { game, helper } = this;
    this.busy = true;
    game.sound.clang();
    const before = this.now;
    if (fix === 'tuning') {
      this.tried = true;
      this.note(line(t.weeks, 'bold'));
      game.ui.blink();
      await game.wait(1.2);
    }
    const { group } = this.labels[fix]!;
    const from = group.position.clone();
    await game.tween(0.7, (k) => {
      group.position.set(from.x * (1 - k), from.y + Math.sin(k * Math.PI) * 1.2, from.z + k * 1.6);
      group.scale.setScalar(Math.max(0.05, 1 - k * 0.9));
    });
    group.position.copy(from);
    group.scale.setScalar(1);
    this.has = build(this.has, fix);
    helper.wear(this.has);
    this.hang('short', !this.has.has('short') && !this.has.has('list'));
    this.hang('list', !this.labels.short!.group.visible);
    for (const f of [...WALL, 'list'] as const) if (f !== 'short') this.labels[f]!.sign.say(text.six.projects[this.life.project.kind].parts[f], { color: this.has.has(f) ? '#8dffb0' : '#fbf4e6' });
    this.say = t.driving;
    this.now = lamps(this.life.project.kind, this.has);
    for (const c of CASES) this.light(c, null);
    for (const c of CASES) {
      await game.wait(0.22);
      this.light(c, this.now[c]);
      helper.light(this.now[c]);
      if (this.now[c] !== before[c]) (this.now[c] ? game.sound.good : game.sound.no).call(game.sound);
      else game.sound.tick(Number(this.now[c]));
    }
    this.runs.push(score(this.now));
    this.show();
    const c = SHOWS[fix];
    if (c) this.answers(c);
    helper.light(null);
    const all = score(this.now) === CASES.length;
    if (all) game.sound.win();
    const said = this.tellNow(`repair.${fix}` as VoiceId);
    this.busy = all;
    if (!all) {
      this.say = t.part;
      return;
    }
    await said;
    this.ended?.();
  }

  protected override async lesson(): Promise<void> {
    const { game } = this;
    if (this.done) {
      this.has = new Set(FULL);
      this.now = lamps(this.life.project.kind, this.has);
      this.helper.wear(this.has);
      this.hang('short', false);
      this.hang('list', true);
      for (const f of [...WALL, 'list'] as const) if (this.has.has(f)) this.labels[f]!.sign.say(text.six.projects[this.life.project.kind].parts[f], { color: '#8dffb0' });
      this.note(line(text.six.track.score(score(this.now), CASES.length), 'bold'));
      this.show();
      return;
    }
    for (const f of [...WALL, 'list'] as const) this.labels[f]!.sign.say(text.six.projects[this.life.project.kind].parts[f]);
    // The project may have been chosen after this place was built.
    this.now = lamps(this.life.project.kind, this.has);
    this.show();
    this.note(line(this.life.project.name, 'bold'), line(`${t.inside} ${t.nothing}`, 'soft', { above: 0.3 }));
    void game.tween(1.6, (k) => (this.lift.position.y = 0.2 + k * 0.7));
    game.sound.motor(1.5);
    const end = new Promise<void>((ok) => (this.ended = ok));
    void this.tell('repair.intro');
    this.busy = false;
    await end;
    if (!this.tried) await this.tellNow('repair.spare');
    await this.tell('repair.done');
    this.next(3, t.name);
    await this.quiz(text.six.quiz.repair);
    game.finish(this);
  }
}
