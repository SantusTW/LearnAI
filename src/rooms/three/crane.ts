/** The crane: think, act, look, and again. Without looking, a small gust of wind ruins everything. */
import { Group, type Mesh, MeshBasicMaterial } from 'three';
import type { HarbourLife } from '../../parts/harbour-life.ts';
import { box } from '../../parts/parts.ts';
import { orderOf, Slate } from '../../parts/slate.ts';
import { CRATE, DECK, SHIP } from '../../parts/steamer.ts';
import { Buttons } from '../../parts/tools.ts';
import { PLOTS } from '../../places/harbour.ts';
import { MARK, WIND } from '../../data/runs.ts';
import { pack, text } from '../../text/lang.ts';
import { Swarm } from '../../world/boxes.ts';
import type { Game } from '../../world/game.ts';
import { Sign } from '../../world/signs.ts';
import { Berth } from './berth.ts';

const t = text.three.crane;
/** One metre on the ruler, and where it begins, seen from the first step. */
const METRE = 0.9;
const ZERO = CRATE.x - MARK * METRE;
const xOf = (p: number) => ZERO + p * METRE;
/** Nearer than this, the crane does not go to the ends of its rail. */
const ENDS = [0, 9] as const;
const SIDE = SHIP.z + CRATE.z - PLOTS.crane.z;
const HIGH = 3.5;
type Act = 'think' | 'act' | 'look';

export class Crane extends Berth {
  override readonly pipAt = [-0.3, -7.6] as const;
  protected override readonly backAt = [3.4, -6.2] as const;
  readonly slate: Slate;
  /** Where the crate really hangs, and what Pip knows about it, also for the browser tests. */
  real = 0;
  seen: number | null = 0;
  plan: number | 'down' | null = null;
  /** What the wind does after every move. */
  private winds: number[] = [];
  private readonly crane = new Group();
  private readonly load = new Group();
  private readonly cable: Mesh;
  private readonly ruler = new Group();
  private readonly air: Swarm;
  private readonly water: Swarm;
  private readonly steps3: Buttons<Act>;
  private readonly gusts: Buttons<'left' | 'right'>;
  private swing = 0;

  constructor(game: Game, life: HarbourLife) {
    super(game, life, { id: 'crane', name: t.name, card: text.three.cards.crane, plot: PLOTS.crane, steps: 6, say: t.first });
    const f = this.frame;
    this.slate = new Slate(f, 6.4, -9, { wide: 8.4, high: 3.9, letters: 0.07, low: 2, head: 0.8 });
    // The rail on the quay, and the crane that runs on it.
    for (const z of [-8.3, -9.5]) f.box(-5.4, 0.08, z, 12.6, 0.16, 0.2, '#55616f');
    f.stop(-12, -10, 0, -8.6, 5);
    const { crane } = this;
    const put = (w: number, h: number, d: number, color: string, x: number, y: number, z: number, turn: readonly [number, number, number] = [0, 0, 0]) => {
      const m = box(w, h, d, color);
      m.position.set(x, y, z);
      m.rotation.set(...turn);
      crane.add(m);
      return m;
    };
    // The mast stands on the left of the crate, so that nothing hides it.
    const [mx, mz] = [-1.7, -8.9];
    put(2.2, 0.5, 1.9, '#47525f', mx, 0.35, mz);
    for (const dx of [-0.34, 0.34]) for (const dz of [-0.34, 0.34]) put(0.16, 6.2, 0.16, '#edc35a', mx + dx, 3.6, mz + dz);
    for (let i = 0; i < 5; i++) for (const dz of [-0.34, 0.34]) put(0.95, 0.1, 0.1, '#d8a94a', mx, 1.3 + i * 1.15, mz + dz, [0, 0, i % 2 ? 0.75 : -0.75]);
    put(1.5, 1.3, 1.5, '#d0714f', mx, 7.2, mz);
    put(1, 0.7, 0.1, '#d9eef0', mx, 7.3, mz - 0.76);
    const turn = Math.atan2(-mx, SIDE - mz);
    const long = Math.hypot(mx, SIDE - mz);
    for (const s of [-0.2, 0.2]) put(0.16, 0.2, long + 1.1, '#edc35a', mx / 2 + s, 6.9, (mz + SIDE) / 2, [0, turn, 0]);
    put(0.8, 0.34, 0.8, '#47525f', 0, 6.9, SIDE);
    this.cable = put(0.07, 1, 0.07, '#26303a', 0, 5, SIDE);
    crane.position.x = xOf(0);
    f.add(crane);
    const { load } = this;
    for (const [y, h, w, c] of [[0.5, 1, 1, '#c9a06a'], [0.14, 0.14, 1.05, '#8a5f34'], [0.86, 0.14, 1.05, '#8a5f34']] as const) {
      const m = box(w, h, w, c);
      m.position.y = y;
      load.add(m);
    }
    for (const a of [-0.6, 0.6]) {
      const m = box(0.06, 1, 0.06, '#26303a');
      m.position.set(a * 0.42, 1.34, 0);
      m.rotation.z = a;
      load.add(m);
    }
    crane.add(load);
    this.hang(HIGH);

    // A ruler on the side of the ship, with the red mark at seven.
    for (let p: number = ENDS[0]; p <= ENDS[1]; p++) {
      const red = p === MARK;
      const s = new Sign(METRE - 0.1, 0.72, String(p), { back: red ? '#d0453a' : '#fbf4e6', color: red ? '#fff' : '#26303a', max: 0.74, weight: 700 }, 90);
      s.position.set(CRATE.x + (p - MARK) * METRE, 0.96, 3.06);
      this.ruler.add(s);
    }
    const arrow = box(0.5, 0.5, 0.05, '#d0453a', 0.3);
    arrow.rotation.z = Math.PI / 4;
    arrow.position.set(CRATE.x, 1.5, 3.05);
    this.ruler.add(arrow);
    life.steamer.body.add(this.ruler);

    const white = () => new MeshBasicMaterial({ transparent: true, opacity: 0.75 });
    this.air = new Swarm(Array.from({ length: 22 }, () => '#fffdf6'), white());
    this.water = new Swarm(Array.from({ length: 16 }, (_, i) => (i % 3 ? '#eaf6f4' : '#9fd6d8')), white());
    f.add(this.air.mesh, this.water.mesh);

    const at = (x: number, label: string, color: string) => {
      const [a, b] = f.at(x, -6.4);
      return { x: a, z: b, label, color, reach: 11 };
    };
    this.steps3 = new Buttons(game, f.floor, { think: at(1.7, t.buttons.think, '#a583b5'), act: at(4.2, t.buttons.act, '#d0714f'), look: at(6.7, t.buttons.look, '#4a9c95') });
    this.gusts = new Buttons(game, f.floor, { left: at(3, t.gusts.left, '#6c86b8'), right: at(6.6, t.gusts.right, '#6c86b8') });
    game.everyFrame.add(() => {
      this.swing *= 0.97;
      this.load.rotation.z = game.lessMovement ? 0 : this.swing * Math.sin(game.time * 3.2) + Math.sin(game.time * 1.3) * 0.02;
    });
    f.place();
  }

  /** How high the crate hangs above the floor. */
  private hang(up: number): void {
    this.load.position.set(0, up, SIDE);
    const top = 6.9;
    const from = up + 1.7;
    this.cable.scale.y = Math.max(0.05, top - from);
    this.cable.position.y = (top + from) / 2;
  }
  private async drive(to: number, seconds = 0.9): Promise<void> {
    const from = this.crane.position.x;
    await this.game.tween(seconds, (k) => (this.crane.position.x = from + (xOf(to) - from) * k));
  }
  private async blow(by: number): Promise<void> {
    const { game, air } = this;
    game.sound.gust();
    const way = Math.sign(by);
    void game.tween(1.1, (k) => {
      for (let i = 0; i < 22; i++) {
        const at = ((k * 1.6 + i * 0.29) % 1) * 15 - 7.5;
        const size = k > 0.98 ? 0 : Math.sin(k * Math.PI);
        air.put(i, -5.5 + at * way, 2.2 + ((i * 0.73) % 5), SIDE - 1.6 + (i % 5) * 0.8, 1.7 * size, 0.05, 0.05);
      }
    }, (k) => k);
    this.swing = 0.3;
    await game.wait(0.25);
    this.real = Math.max(ENDS[0], Math.min(ENDS[1], this.real + by));
    await this.drive(this.real, 0.6);
  }
  /** Moves as Pip wants, and then as the wind wants. */
  private async move(by: number): Promise<void> {
    this.game.sound.motor(0.8);
    this.real = Math.max(ENDS[0], Math.min(ENDS[1], this.real + by));
    this.seen = null;
    this.plan = null;
    await this.drive(this.real);
    this.swing = 0.12;
    const wind = this.winds.shift() ?? 0;
    if (wind) await this.blow(wind);
  }
  /** Down it goes. True if it stands on the mark. */
  private async lower(): Promise<boolean> {
    const { game } = this;
    this.plan = null;
    const bottom = DECK + 0.07;
    game.sound.motor(0.9);
    await game.tween(1, (k) => this.hang(HIGH + (bottom - HIGH) * k));
    game.sound.thump();
    if (this.real === MARK) return true;
    // It tips over, hops along the deck and goes over the stern.
    const { load } = this;
    const from = this.crane.position.x;
    const far = -13.9 - from;
    this.cable.visible = false;
    await game.tween(1.5, (k) => {
      const hop = k < 0.4 ? Math.sin((k / 0.4) * Math.PI) * 0.9 : k < 0.72 ? Math.sin(((k - 0.4) / 0.32) * Math.PI) * 0.7 : 0;
      const down = k < 0.72 ? 0 : ((k - 0.72) / 0.28) ** 2 * (bottom + 2.6);
      load.position.set(far * k, bottom + hop - down, SIDE);
      load.rotation.y = k * 5;
    }, (k) => k);
    load.visible = false;
    game.sound.splash(1);
    void game.tween(1.1, (k) => {
      for (let i = 0; i < 16; i++) {
        const a = i * 2.4;
        const size = k > 0.97 ? 0 : 0.34 * (1 - k * 0.6);
        this.water.put(i, from + far + Math.cos(a) * k * 1.7, -1.5 + Math.sin(k * Math.PI) * (2.6 + (i % 4) * 0.7), SIDE + Math.sin(a) * k * 1.4, size, size, size);
      }
    }, (k) => k);
    return false;
  }
  /** Everything back to the beginning. `k` goes from 1 to 0. */
  private again(): (k: number) => void {
    const { load, slate } = this;
    const at = this.crane.position.x;
    const [x, y] = [load.position.x, load.position.y];
    load.visible = this.cable.visible = true;
    return (k) => {
      slate.undo(k);
      this.crane.position.x = xOf(0) + (at - xOf(0)) * k;
      this.hang(HIGH + (y - HIGH) * k);
      load.position.x = x * k;
      load.rotation.y = 0;
    };
  }
  private reset(winds: readonly number[]): void {
    this.real = 0;
    this.seen = 0;
    this.plan = null;
    this.winds = [...winds];
    this.slate.clear();
    this.slate.order(t.order);
    this.slate.add('look', t.where(0, MARK));
  }

  // --- the loop, one step at a time ------------------------------------------------

  private think(): void {
    const { seen, slate } = this;
    this.game.sound.type();
    if (seen === null) {
      this.plan = 'down';
      slate.add('think', t.belief);
    } else {
      this.plan = seen === MARK ? 'down' : MARK - seen;
      slate.add('think', this.plan === 'down' ? t.put : t.plan(MARK - seen));
    }
  }
  /** What Pip has decided. Returns how it ended, or null if the crate is still in the air. */
  private async act(): Promise<boolean | null> {
    const { plan, slate } = this;
    if (plan === null) {
      slate.add('say', t.nothing);
      return null;
    }
    slate.add('act', plan === 'down' ? t.down : t.move(plan));
    if (plan !== 'down') {
      await this.move(plan);
      return null;
    }
    const good = await this.lower();
    slate.add('look', good ? t.hit : t.splash);
    return good;
  }
  private look(): void {
    this.seen = this.real;
    this.game.sound.lamp();
    this.slate.add('look', t.where(this.real, MARK));
  }
  /** The player presses the buttons until the crate is down. */
  private async byHand(...buttons: Act[]): Promise<boolean> {
    let warned = false;
    for (;;) {
      const b = await this.steps3.press(...buttons);
      if (b === 'look') this.look();
      else if (b === 'think') {
        if (this.seen === null && buttons.length > 2 && !warned) {
          warned = true;
          void this.tellNow('crane.blind');
        }
        this.think();
      } else {
        const end = await this.act();
        if (end !== null) return end;
      }
    }
  }

  protected override async lesson(): Promise<void> {
    if (this.done) return;
    const { game, slate, life } = this;
    this.reset([-2]);
    void this.tell('crane.intro');
    await this.byHand('think', 'act');
    void life.pip.hop(1, 0.3);
    await this.tellNow('crane.splash');

    this.next(2, t.splashed);
    void this.tell('crane.back');
    await this.turnBack(this.again());
    this.reset([-2]);
    this.next(3, t.three);
    void this.tellNow('crane.three');
    while (!(await this.byHand('think', 'act', 'look'))) {
      void this.tellNow('crane.splash');
      this.say = t.splashed;
      await this.turnBack(this.again());
      this.reset([-2]);
      this.say = t.three;
    }
    game.sound.win();
    void life.pip.hop(3, 0.5);
    await this.tellNow('crane.good');

    // Now Pip does it alone, and the player is the wind.
    this.next(4, t.wind);
    await this.rewind(this.again());
    this.reset([]);
    const told = this.tellNow('crane.wind');
    await told;
    for (const line of ['crane.gust1', 'crane.gust2', null] as const) {
      this.think();
      await game.wait(0.9);
      await this.act();
      await game.wait(0.3);
      if (!line) break;
      const way = await this.gusts.press('left', 'right');
      // At the end of the rail, the wind has to come from the other side.
      const by = way === 'left' ? -2 : 2;
      await this.blow(this.real + by > ENDS[1] ? -2 : by);
      await game.wait(0.3);
      const said = this.tellNow(line);
      await game.wait(0.6);
      this.look();
      await said;
    }
    this.look();
    await game.wait(0.9);
    this.think();
    await game.wait(0.9);
    await this.act();
    game.sound.good();
    await this.tellNow('crane.calm');

    // And the same with a real AI, exactly as it happened.
    this.next(5, t.real);
    await this.rewind(this.again());
    slate.clear();
    this.real = 0;
    slate.order(orderOf('crate'));
    this.winds = [...WIND];
    await this.tellNow('crane.real');
    await slate.play('crate', { on: async (step) => {
      if (!('use' in step)) return;
      const by = Object.values(step.with)[0];
      if (typeof by === 'number') await this.move(by);
      else if (step.use === pack.harbour.tools.lower.name) await this.lower();
    } });
    await this.tellNow('crane.realDone');
    this.next(6, t.real);
    await this.quiz(text.three.quiz.crane, 0.4);
    game.finish(this);
  }
  override openWay(instantly: boolean): void {
    if (instantly) {
      this.slate.now('crate');
      this.crane.position.x = xOf(MARK);
    }
    // The crate belongs to the ship now.
    this.load.visible = this.cable.visible = this.ruler.visible = false;
    super.openWay(instantly);
  }
}
