/** The coal boats: helpers without an end load until the boat sinks, and without a limit they never give up. */
import { Group, MeshBasicMaterial } from 'three';
import { Pick, ROW } from '../../parts/cards.ts';
import type { HarbourLife } from '../../parts/harbour-life.ts';
import { box } from '../../parts/parts.ts';
import { Figure } from '../../parts/pip.ts';
import { orderOf, Slate } from '../../parts/slate.ts';
import { PLOTS } from '../../places/harbour.ts';
import { SACKS } from '../../data/runs.ts';
import { pack, text } from '../../text/lang.ts';
import { Swarm } from '../../world/boxes.ts';
import type { Game } from '../../world/game.ts';
import { Sign } from '../../world/signs.ts';
import { Berth } from './berth.ts';

const t = text.three.cargo;
const { results, tools } = pack.harbour;
const RIGHT = 5;
const TOO_HEAVY = 8;
/** The middle of each boat, seen from the first step. */
const LANES = [-8.6, -4, 0.6] as const;
const WATER = -11.9;
/** How high an empty boat lies. */
const EMPTY = 1.7;
/** Everybody means something else by "enough". */
const ENOUGH = [2, 7, 3] as const;
type End = 'quick' | 'enough' | 'five';
type Limit = 'harder' | 'never' | 'ten';

export const sack = (): Group => {
  const g = new Group();
  const body = box(0.72, 0.44, 0.6, '#47525f');
  const knot = box(0.2, 0.14, 0.2, '#8a5f34');
  knot.position.set(0.3, 0.24, 0);
  g.add(body, knot);
  return g;
};

/** One boat, its helper, and what hangs above it. */
class Lane {
  sacks = 0;
  /** Walks to the shed, with or without coal. */
  trips = 0;
  on = false;
  sunk = false;
  /** What is left in the shed. */
  left = Infinity;
  readonly boat = new Group();
  readonly sign: Sign;
  readonly plate: Sign;
  readonly load: Group[] = [];
  readonly carried = sack();
  private height = EMPTY;

  readonly x: number;
  readonly who: () => Figure;
  readonly speed: number;
  readonly shed: readonly [number, number];
  private readonly place: Cargo;

  constructor(place: Cargo, x: number, who: () => Figure, speed: number, shed: readonly [number, number]) {
    this.place = place;
    this.x = x;
    this.who = who;
    this.speed = speed;
    this.shed = shed;
    const f = place.frame;
    const { boat } = this;
    const put = (w: number, h: number, d: number, color: string, px: number, y: number, z: number) => {
      const m = box(w, h, d, color);
      m.position.set(px, y, z);
      boat.add(m);
    };
    put(3.2, 1.5, 2, '#3d6f86', 0, -0.75, 0);
    put(3, 2.8, 1.8, '#9a3038', 0, -2.7, 0);
    put(3.3, 0.14, 2.1, '#edc35a', 0, -0.05, 0);
    for (const s of [-1, 1]) put(0.14, 0.3, 2, '#fbf4e6', s * 1.56, 0.12, 0);
    for (let i = 0; i < TOO_HEAVY; i++) {
      const s = sack();
      s.position.set(-0.85 + (i % 3) * 0.85 + (Math.floor(i / 3) % 2) * 0.12, 0.26 + Math.floor(i / 3) * 0.46, (i % 2) * 0.16 - 0.08);
      s.visible = false;
      this.load.push(s);
      boat.add(s);
    }
    boat.position.set(x, this.height, WATER);
    // A post on the quay with the number of sacks, and a red plate to stop the helper.
    f.box(x + 1.95, 2.4, -9.75, 0.18, 4.8, 0.18, '#8a5f34');
    f.box(x + 0.6, 4.72, -9.75, 2.9, 0.14, 0.14, '#8a5f34');
    f.stop(x + 1.95, -9.75, x + 1.95, -9.75, 5);
    this.sign = new Sign(2.9, 0.66, '', { back: '#fbf4e6', max: 0.62, weight: 700 }, 110);
    this.sign.position.set(x + 0.3, 4.2, -9.66);
    this.plate = new Sign(2, 0.8, t.stop, { back: '#c9443a', color: '#fff', max: 0.66, weight: 700 }, 110);
    this.plate.position.set(x + 0.3, 3.34, -9.64);
    this.plate.visible = false;
    this.carried.visible = false;
    f.add(boat, this.sign, this.plate);
    place.things.add({
      name: `stop ${place.lanes.length + 1}`, box: f.area(x + 0.3, 2.9, -9.64, 2.1, 0.9, 0.3), reach: 18,
      hint: () => (this.plate.visible && this.on ? t.stop : null),
      use: () => {
        place.buttonSound();
        this.stop();
      },
    });
    this.show(0);
  }

  /** So many sacks on the boat. Every one pushes it deeper into the water. */
  show(n: number): void {
    this.sacks = n;
    this.load.forEach((s, i) => (s.visible = i < n));
    this.sign.say(this.sunk ? t.sunk : t.sacks(n), { accent: { words: 9, color: n === RIGHT ? '#3f7d4a' : n > RIGHT || this.sunk ? '#b9532f' : '#26303a' } });
  }
  float(by: number): void {
    const to = this.sunk ? -5.5 : EMPTY - this.sacks * 0.16;
    this.height += (to - this.height) * Math.min(1, by);
    this.boat.position.y = this.height;
    this.boat.rotation.z = this.sunk ? Math.min(0.5, (1 - this.height) * 0.09) : 0;
  }
  stop(): void {
    this.on = false;
    this.plate.visible = false;
    this.carried.visible = false;
    void this.who().walk([this.place.frame.at(this.x + 0.9, -8.6)], 4);
  }
}

export class Cargo extends Berth {
  override readonly pipAt = [1.4, -8] as const;
  readonly slate: Slate;
  readonly lanes: Lane[] = [];
  readonly things;
  end: End | null = null;
  limit: Limit | null = null;
  private readonly ends: Pick<End>;
  private readonly limits: Pick<Limit>;
  private readonly start;
  private readonly stock: Group[] = [];
  private readonly bubbles: Swarm;
  private turn = 0;
  private haste = 1;

  constructor(game: Game, life: HarbourLife) {
    super(game, life, { id: 'cargo', name: t.name, card: text.three.cards.cargo, plot: PLOTS.cargo, steps: 5, say: t.first });
    const f = this.frame;
    this.things = game.things;
    this.slate = new Slate(f, 7.8, -9, { wide: 6.8, high: 3.9, letters: 0.07, head: 1.3, low: 2.3 });
    // A long coal shed on the left, and a small one for Pip.
    f.fill(-13, 0, -9, -12, 3, -5, 'plank');
    f.fill(-13, 4, -10, -11, 4, -4, 'slate');
    for (const z of [-7.9, -5.9]) f.box(-10.96, 1.2, z + 0.4, 0.1, 2.4, 1.3, '#26303a');
    for (let i = 0; i < 7; i++) f.box(-10.5 + (i % 2) * 0.3, 0.24 + (i % 3) * 0.3, -8.8 + i * 0.16, 0.7, 0.44, 0.6, '#47525f', [0, i, 0]);
    f.stop(-13, -9, -11, -5, 5);
    f.box(3.1, 0.86, -8.4, 1.5, 1.7, 0.12, '#b48450');
    for (const x of [2.3, 3.9]) f.box(x, 0.86, -7.7, 0.12, 1.7, 1.5, '#b48450');
    f.box(3, 1.82, -7.6, 1.8, 0.16, 2, '#47525f', [0.1, 0, 0]);
    f.stop(2.4, -8.4, 3.9, -7, 3);
    for (let i = 0; i < 9; i++) {
      const s = sack();
      s.position.set(2.72 + (i % 2) * 0.76, 0.24 + Math.floor(i / 2) * 0.44 - (i > 7 ? 0.1 : 0), -7.5 - (i % 2) * 0.12);
      if (i === 8) s.scale.setScalar(0);
      this.stock.push(s);
      f.add(s);
    }

    const friends = ['#6c86b8', '#8aa95c'].map((color, i) => new Figure(game, { color, size: 1.05 }).put(f.point(LANES[i]! + 0.9, 0, -8.6).x, f.floor, f.point(0, 0, -8.6).z, Math.PI));
    const walks = [[-10.2, -7.6], [-10.2, -5.6], [1.9, -7]] as const;
    LANES.forEach((x, i) => this.lanes.push(new Lane(this, x, () => friends[i] ?? life.pip, [4.1, 7.2, 3.3][i]!, walks[i]!)));
    friends.forEach((who, i) => this.carry(who, this.lanes[i]!));
    this.carry(life.pip, this.lanes[2]!);
    this.bubbles = new Swarm(Array.from({ length: 24 }, () => '#eaf6f4'), new MeshBasicMaterial({ transparent: true, opacity: 0.8 }));
    f.add(this.bubbles.mesh);

    this.start = this.knob(3.4, -5, text.three.start);
    const at = (i: number) => -4.1 + i * 3.9;
    this.ends = new Pick(f, ROW, 3.4, t.ends, t.add, at);
    this.limits = new Pick(f, ROW, 3.4, t.limits, t.add, at);
    game.everyFrame.add((dt) => this.lanes.forEach((l) => l.float(dt * (l.sunk ? 0.8 : 3) * game.hurry)));
    f.place();
    this.write();
  }
  private carry(who: Figure, l: Lane): void {
    l.carried.position.set(0, 1.62, 0);
    l.carried.rotation.y = Math.PI / 2;
    who.group.add(l.carried);
  }
  buttonSound(): void {
    this.game.sound.button();
  }

  private write(): void {
    const more = [this.end && t.ends[this.end], this.limit && t.limits[this.limit]].filter(Boolean).join('. ');
    this.slate.order(t.order, more);
  }
  /** Pip's shed is full in the morning, and nearly empty later. */
  private fill(n: number): void {
    this.lanes[2]!.left = n;
    this.stock.forEach((s, i) => (s.visible = i < n));
  }

  /** One helper works until somebody, or the order, stops it. */
  private async work(l: Lane, done: (l: Lane) => boolean): Promise<void> {
    const mine = this.turn;
    const { game, frame } = this;
    const who = l.who();
    const go = (x: number, z: number) => who.walk([frame.at(x, z)], l.speed * this.haste);
    const over = () => !l.on || mine !== this.turn;
    l.on = true;
    while (!over()) {
      await go(...l.shed);
      if (over()) return;
      l.trips++;
      const full = l.left > 0;
      if (l === this.lanes[2]) this.slate.add('act', tools.sack.name);
      if (full) {
        l.left--;
        if (l === this.lanes[2] && Number.isFinite(l.left)) this.fill(l.left);
        l.carried.visible = true;
        game.sound.hop(0.8);
      } else this.nothing(l);
      await game.wait(0.14);
      if (over()) return;
      await go(l.x + 0.5, -9.2);
      if (over()) return;
      if (full) {
        l.carried.visible = false;
        game.sound.thump();
        l.show(l.sacks + 1);
        if (l === this.lanes[2]) this.slate.add('look', results.sack(l.sacks));
        if (l.sacks >= TOO_HEAVY) this.sink(l);
      }
      if (done(l)) l.stop();
    }
  }
  /** The shed is empty, and the walk costs money all the same. */
  private nothing(l: Lane): void {
    this.game.sound.coin();
    l.sign.say(t.trips(l.trips), { accent: { words: 9, color: '#b9532f' } });
    this.slate.add('look', results.empty);
  }
  private sink(l: Lane): void {
    const { game } = this;
    l.sunk = true;
    l.show(l.sacks);
    l.stop();
    game.sound.splash(1);
    game.sound.rumble(1);
    void game.tween(2.4, (k) => {
      for (let i = 0; i < 24; i++) {
        const p = (k * 3 + i * 0.37) % 1;
        const size = k > 0.98 ? 0 : 0.34 * (1 - p);
        this.bubbles.put(i, l.x + Math.sin(i * 2.4) * 1.7, -1.6 + p * 2, WATER + Math.cos(i * 1.7) * 1.1, size, size, size);
      }
    }, (k) => k);
  }

  /** Everybody begins again. */
  private reset(): void {
    this.turn++;
    for (const l of this.lanes) {
      l.on = false;
      l.sunk = false;
      l.trips = 0;
      l.carried.visible = l.plate.visible = false;
      l.show(0);
    }
    this.haste = 1;
    this.fill(Infinity);
    this.slate.clear();
  }
  private undo(): (k: number) => void {
    this.turn++;
    const were = this.lanes.map((l) => l.sacks);
    for (const l of this.lanes) {
      l.stop();
      l.sunk = false;
    }
    return (k) => this.lanes.forEach((l, i) => l.show(Math.round(were[i]! * k)));
  }
  /** Until this is true. Looks once per frame. */
  private until(is: () => boolean): Promise<void> {
    if (is()) return Promise.resolve();
    const { everyFrame } = this.game;
    return new Promise((ok) => {
      const look = () => {
        if (!is()) return;
        everyFrame.delete(look);
        ok();
      };
      everyFrame.add(look);
    });
  }

  protected override async lesson(): Promise<void> {
    if (this.done) return;
    const { game, slate, lanes, life } = this;
    void this.tell('cargo.intro');
    await this.pressed(this.start);
    this.reset();
    this.say = t.watch;
    for (const l of lanes) {
      l.plate.visible = true;
      void this.work(l, () => false);
    }
    await this.until(() => lanes.every((l) => !l.on));
    await game.wait(0.6);
    const right = lanes.every((l) => l.sacks === RIGHT);
    if (right) game.sound.win();
    await this.tellNow(right ? 'cargo.all' : 'cargo.some');

    this.next(2, text.three.crane.splashed);
    void this.tell('cargo.end');
    await this.turnBack(this.undo());
    this.reset();
    this.say = t.end;
    void this.tellNow('cargo.choose');
    for (;;) {
      this.end = await this.ends.next('quick', 'enough', 'five');
      this.write();
      await game.wait(0.5);
      this.ends.hide();
      if (this.end === 'five') break;
      const { end } = this;
      this.haste = end === 'quick' ? 1.9 : 1.25;
      for (const [i, l] of lanes.entries()) void this.work(l, () => end === 'enough' && l.sacks >= ENOUGH[i]!);
      await this.until(() => (end === 'quick' ? lanes.some((l) => l.sunk) : lanes.every((l) => !l.on)));
      await this.tellNow(end === 'quick' ? 'cargo.quick' : 'cargo.enough');
      this.say = text.three.crane.splashed;
      await this.turnBack(this.undo());
      this.reset();
      this.end = null;
      this.write();
      this.say = t.end;
    }

    // Two are finished. Pip never will be.
    this.fill(SACKS);
    this.haste = 1.3;
    let limit = false;
    const pip = lanes[2]!;
    for (const l of lanes) void this.work(l, () => l.sacks >= RIGHT || (limit && l.trips >= 10));
    await this.until(() => lanes[0]!.sacks === RIGHT && lanes[1]!.sacks === RIGHT && pip.trips > SACKS + 1);
    await this.tellNow('cargo.five');
    await this.tellNow('cargo.empty');
    this.next(3, t.limit);
    for (;;) {
      const choice = await this.limits.next('harder', 'never', 'ten');
      this.limit = choice;
      this.write();
      if (choice === 'ten') break;
      this.haste = Math.min(3, this.haste * 1.6);
      await this.tellNow('cargo.harder');
    }
    await game.wait(0.4);
    this.limits.hide();
    // Back to the moment when the shed was empty, now with the better order.
    this.turn++;
    pip.on = false;
    await this.rewind((k) => slate.undo(k));
    slate.clear();
    pip.trips = SACKS;
    limit = true;
    this.haste = 2;
    await this.work(pip, () => pip.trips >= 10);
    void life.pip.hop(1, 0.4);
    await this.tellNow('cargo.pip.stop');
    game.sound.good();
    await this.tellNow('cargo.good');

    this.next(4, t.real);
    await this.rewind((k) => {
      slate.undo(k);
      pip.show(Math.round(SACKS * k));
    });
    slate.clear();
    slate.order(orderOf('coal'));
    await this.tellNow('cargo.real');
    await slate.play('coal', { on: (step) => {
      if (!('got' in step)) return;
      game.sound.thump();
      pip.show(pip.sacks + 1);
    } });
    await this.tellNow('cargo.realDone');
    this.next(5, t.real);
    await this.quiz(text.three.quiz.cargo, 0.4);
    game.finish(this);
  }
  override openWay(instantly: boolean): void {
    for (const l of this.lanes) {
      l.on = false;
      l.show(RIGHT);
    }
    this.end = 'five';
    this.limit = 'ten';
    if (instantly) this.slate.now('coal');
    super.openWay(instantly);
  }
}
