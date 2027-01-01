/** The power station: every job needs lamps. Large for what is difficult, small for what is easy, and nothing at all for a sum. */
import { Group, type Mesh, type BoxGeometry, type MeshLambertMaterial } from 'three';
import { ALL_LAMPS, type Engine, fits, JOB_IDS, type Job, LAMPS } from '../../data/town.ts';
import { box } from '../../parts/parts.ts';
import { Buttons } from '../../parts/tools.ts';
import type { TownLife } from '../../parts/town-life.ts';
import { PLOTS } from '../../places/rivertown.ts';
import { text, type VoiceId } from '../../text/lang.ts';
import type { Game } from '../../world/game.ts';
import { LOW } from '../../world/land.ts';
import { line, Paper } from '../../world/paper.ts';
import { Sign } from '../../world/signs.ts';
import { Place } from '../place.ts';

const t = text.five.power;
type Size = keyof typeof t.sizes;
const SIZES = Object.keys(t.sizes) as Size[];
const TOWN = { x: 6, up: 5.3, z: -10 } as const;
const COLS = 8;
const DARK = '#3b434e';
const LIT = '#ffd86b';

export class Power extends Place<TownLife> {
  /** Lamps that are still on, also for the browser tests. */
  lamps = ALL_LAMPS;
  private readonly windows: Mesh<BoxGeometry, MeshLambertMaterial>[] = [];
  private readonly left: Sign;
  private readonly head: Sign;
  private readonly sheet: Paper;
  private readonly wheel = new Group();
  private readonly little = new Group();
  private readonly begin;
  private readonly engines: Buttons<Engine>;
  private readonly sizes: Buttons<Size>;
  /** How fast both engines turn right now. */
  private turning = { large: 0, small: 0 };

  constructor(game: Game, life: TownLife) {
    super(game, life, { id: 'power', name: t.name, card: text.five.cards.power, plot: PLOTS.power, steps: 5, say: t.first });
    const f = this.frame;
    f.fill(-12, 0, -16, 11, 8, -15, 'h0');
    f.fill(-12, 9, -16, 11, 9, -15, 'slate');
    life.land.cap(90, LOW + 10, 19, 24, 2);
    for (const x of [-11, -8.6]) {
      f.fill(x, 9, -16, x + 1, 15, -15, 'clay');
      life.land.cap(90 + x + 1, LOW + 16, 19, 2, 2);
    }
    // The large engine: a wheel as high as a house, with pistons.
    f.box(-6.6, 0.5, -11.6, 9, 1, 3.4, '#47525f');
    f.box(-3, 2.6, -12, 2, 4.2, 2.4, '#cf9455');
    f.box(-3, 4.9, -12, 2.4, 0.4, 2.8, '#edc35a');
    for (const s of [-1, 1]) f.round(-3 + s * 0.5, 5.7, -12, 0.5, 1.4, '#55616f');
    f.box(-5.4, 3.2, -12, 4, 0.4, 0.4, '#8b95a1');
    f.stop(-11, -13.4, -2, -9.9, 8);
    const rim = (g: Group, r: number, thick: number, color: string, spoke: string) => {
      for (let i = 0; i < 16; i++) {
        const a = (i / 16) * Math.PI * 2;
        const m = box(r * 0.41, thick, thick, color);
        m.position.set(Math.cos(a) * r, Math.sin(a) * r, 0);
        m.rotation.z = a + Math.PI / 2;
        g.add(m);
      }
      for (let i = 0; i < 4; i++) {
        const m = box(r * 2, thick * 0.6, thick * 0.6, spoke);
        m.rotation.z = (i * Math.PI) / 4;
        g.add(m);
      }
      g.add(box(r * 0.3, r * 0.3, thick * 1.5, '#edc35a'));
    };
    rim(this.wheel, 2.7, 0.5, '#9a3038', '#c06444');
    this.wheel.position.set(-8.2, 3.5, -11);
    // The small one fits on a table.
    rim(this.little, 0.55, 0.14, '#3d8a84', '#4a9c95');
    this.little.position.set(-0.4, 1.9, -9.6);
    f.box(-0.4, 0.5, -10, 2.2, 1, 1.6, '#8d6247');
    f.box(0.3, 1.5, -10.1, 0.6, 1, 0.7, '#cf9455');
    f.stop(-1.5, -10.8, 0.7, -9.2, 4);
    f.add(this.wheel, this.little);
    for (const [x, up, z, words, w] of [[-6.6, 7.3, -11, t.engines.large, 3.6], [-0.4, 3, -9.9, t.engines.small, 2.6]] as const) {
      const s = new Sign(w, 0.6, words, { back: '#26303a', color: '#fbf4e6', max: 0.62, weight: 700 }, 120);
      s.position.set(x, up, z);
      f.add(s);
    }

    // The town as a model: a window for every lamp.
    f.box(TOWN.x, TOWN.up, TOWN.z - 0.2, 10.4, 5.4, 0.3, '#26303a');
    for (const s of [-1, 1]) f.box(TOWN.x + s * 5, 2.4, TOWN.z - 0.3, 0.3, 4.8, 0.3, '#47525f');
    f.stop(TOWN.x - 5.2, TOWN.z - 0.6, TOWN.x + 5.2, TOWN.z, 9);
    for (let i = 0; i < ALL_LAMPS; i++) {
      const [x, up] = [TOWN.x - 4.4 + (i % COLS) * 1.26, TOWN.up + 1.35 - Math.floor(i / COLS) * 1.55];
      const wall = ['#e7c79c', '#d9a08a', '#a9c0cf', '#c8d3c0', '#eed9b0'][(i * 3) % 5]!;
      f.box(x, up - 0.1, TOWN.z + 0.02, 1, 0.9, 0.2, wall);
      f.box(x, up + 0.46, TOWN.z + 0.02, 1.16, 0.24, 0.26, '#9c4a38');
      f.box(x, up + 0.64, TOWN.z + 0.02, 0.7, 0.16, 0.26, '#9c4a38');
      const window = box(0.5, 0.44, 0.08, LIT, 0.7);
      window.castShadow = false;
      window.position.set(x, up - 0.08, TOWN.z + 0.14);
      this.windows.push(window);
      f.add(window);
    }
    this.left = new Sign(8, 0.7, t.lamps(ALL_LAMPS), { back: '#edc35a', max: 0.62, weight: 700 }, 110);
    this.left.position.set(TOWN.x, TOWN.up + 3.1, TOWN.z);
    this.sheet = new Paper(8.6, 1.9, { back: '#fbf4e6', size: 0.17, middle: true }, 120);
    this.sheet.position.set(TOWN.x, 1.55, TOWN.z + 0.3);
    this.head = new Sign(4.2, 0.56, '', { back: '#3d8a84', color: '#fbf4e6', max: 0.64, weight: 700 }, 120);
    this.head.position.set(TOWN.x - 2.2, 2.72, TOWN.z + 0.34);
    this.head.visible = false;
    f.box(TOWN.x, 1.5, TOWN.z + 0.18, 8.9, 2.2, 0.14, '#8d6247');
    f.add(this.left, this.sheet, this.head);
    f.tree(11, -3, 'hedge', 3);
    f.place();
    game.everyFrame.add((dt) => {
      this.turning.large *= 1 - Math.min(1, dt * 0.8);
      this.turning.small *= 1 - Math.min(1, dt * 0.8);
      this.wheel.rotation.z -= dt * this.turning.large * 4;
      this.little.rotation.z -= dt * this.turning.small * 9;
    });

    this.begin = this.knob(-0.4, -5.6, text.five.start);
    // All on the left: the sheet with the job is on the right.
    const at = (x: number, label: string, color: string) => {
      const [a, b] = f.at(x, -7.2);
      return { x: a, z: b, label, color, reach: 10 };
    };
    this.engines = new Buttons(game, f.floor, { none: at(-6.6, t.engines.none, '#8b95a1'), small: at(-3.9, t.engines.small, '#4a9c95'), large: at(-1.2, t.engines.large, '#c06444') });
    this.sizes = new Buttons(game, f.floor, { one: at(-6.6, t.sizes.one, '#4a9c95'), town: at(-3.9, t.sizes.town, '#edc35a'), world: at(-1.2, t.sizes.world, '#6c86b8') });
  }

  private shine(n: number): void {
    this.lamps = Math.max(0, n);
    this.windows.forEach((w, i) => {
      const on = i < this.lamps;
      w.material.color.set(on ? LIT : DARK);
      w.material.emissive.set(on ? LIT : '#000000');
    });
    this.left.say(t.lamps(this.lamps));
  }
  /** One job on one engine. The lamps go out one after the other. */
  private async run(job: Job, engine: Engine): Promise<void> {
    const { game } = this;
    const from = this.lamps;
    const cost = Math.min(from, LAMPS[engine]);
    if (engine !== 'none') {
      this.turning[engine] = 1;
      game.sound.motor(engine === 'large' ? 1.3 : 0.5);
    }
    await game.tween(Math.max(0.4, cost * 0.16), (k) => this.shine(from - Math.round(k * cost)), (k) => k);
    const fit = fits(job, engine);
    const says = fit === 'small' ? t.fails[engine as 'none' | 'small'][job]! : t.done[engine][job]!;
    await this.sheet.write(game, [line(t.jobs[job], 'bold'), line(says, 'plain', { above: 0.3 })], 18, [line(says)]);
  }
  private show(job: Job, i: number): void {
    this.head.visible = true;
    this.head.say(t.job(i + 1, JOB_IDS.length));
    this.sheet.show([line(t.jobs[job], 'bold')]);
  }

  protected override async lesson(): Promise<void> {
    if (this.done) return;
    const { game } = this;
    void this.tell('power.intro');
    await this.pressed(this.begin);
    for (const [i, job] of JOB_IDS.slice(0, 3).entries()) {
      this.show(job, i);
      await this.run(job, 'large');
      await game.wait(0.7);
    }
    game.sound.no();
    await this.tellNow('power.dark');

    this.next(2, t.choose);
    this.shine(ALL_LAMPS);
    void this.tell('power.choose');
    await this.sixJobs();
    game.sound.win();
    await this.tellNow('power.done');

    this.next(3, t.how);
    this.head.visible = false;
    this.sheet.show([line(t.estimate, 'soft')]);
    void this.tell('power.numbers');
    const seen: Size[] = [];
    while (seen.length < SIZES.length) {
      const size = await this.sizes.press(...SIZES.filter((s) => !seen.includes(s)));
      seen.push(size);
      this.sheet.show([line(t.sizes[size], 'bold'), line(t.means[size], 'plain', { above: 0.2 }), line(t.estimate, 'soft', { size: 0.62, above: 0.3 })]);
      await this.tellNow(`power.${size}` as VoiceId);
    }
    this.next(4, t.how);
    await this.tellNow('power.both');
    this.next(5, t.how);
    await this.quiz(text.five.quiz.power, 0.4);
    game.finish(this);
  }
  private async sixJobs(): Promise<void> {
    const { game } = this;
    let praised = false;
    for (let i = 0; i < JOB_IDS.length; ) {
      const job = JOB_IDS[i]!;
      this.show(job, i);
      const engine = await this.engines.press('none', 'small', 'large');
      if (LAMPS[engine] > this.lamps) {
        this.shine(0);
        game.sound.no();
        await this.tellNow('power.out');
        this.shine(ALL_LAMPS);
        i = 0;
        continue;
      }
      await this.run(job, engine);
      const fit = fits(job, engine);
      if (fit === 'small') {
        game.sound.no();
        await this.tellNow('power.tooSmall');
        continue;
      }
      if (fit === 'large') await this.tellNow('power.tooLarge');
      else {
        game.sound.good();
        if (!praised) await this.tellNow('power.right');
        praised = true;
        await game.wait(0.8);
      }
      i++;
    }
  }
  /** Without lamps, it gets dark here. */
  override update(dt: number): void {
    super.update(dt);
    if (this.lamps === 0) this.game.stage.mood(0, 0.5, 0);
  }
  override openWay(instantly: boolean): void {
    if (instantly) this.sheet.show([line(t.sizes.world, 'bold'), line(t.means.world, 'plain', { above: 0.2 }), line(t.estimate, 'soft', { size: 0.62, above: 0.3 })]);
    this.shine(ALL_LAMPS);
    super.openWay(instantly);
  }
}
