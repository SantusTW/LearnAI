/**
 * The test of chapter 3. The Nonstop is an agent with a goal and without any limits. Its order hangs
 * in front of the player, four cards long. Start it, see what goes wrong, turn back time, change the order.
 */
import { Group, MeshLambertMaterial, type Object3D, Vector3 } from 'three';
import { Card3, ROW } from '../../parts/cards.ts';
import type { HarbourLife } from '../../parts/harbour-life.ts';
import { HOPPER, Hungry } from '../../parts/hungry.ts';
import { box } from '../../parts/parts.ts';
import { PLOTS } from '../../places/harbour.ts';
import { text, type VoiceId } from '../../text/lang.ts';
import { Swarm } from '../../world/boxes.ts';
import type { Game } from '../../world/game.ts';
import { line, Paper } from '../../world/paper.ts';
import { SEA } from '../../world/seaside.ts';
import { Sign } from '../../world/signs.ts';
import { Berth } from './berth.ts';
import { sack } from './cargo.ts';

const t = text.three.nonstop;
type Slot = keyof typeof t.slots;
const SLOTS = Object.keys(t.slots) as Slot[];
/** The answer that helps is always the last one. */
export const RIGHT = 2;
export type Trouble = 'nokey' | 'everything' | 'end' | 'keys' | 'stamp' | 'limit';
/** How far the order has come when this goes wrong. */
const STAGE: Record<Trouble, number> = { nokey: 1, everything: 1, end: 1, keys: 2, stamp: 3, limit: 4 };
const TOLD: Record<Trouble, readonly VoiceId[]> = {
  nokey: ['nonstop.nokey'],
  everything: ['nonstop.nonstop.ask', 'nonstop.everything'],
  end: ['nonstop.nonstop.end', 'nonstop.end'],
  keys: ['nonstop.nonstop.keys', 'nonstop.keys'],
  stamp: ['nonstop.nonstop.buy', 'nonstop.stamp'],
  limit: ['nonstop.nonstop.search', 'nonstop.limit'],
};

const RAILS = -17;
/** Where the machine stands at the shed, in the middle, and at the ship. */
const STOPS = { shed: -5.6, middle: 0, ship: 8.4 } as const;
const SHED = -11.8;
const TOWER = { x: -6.6, z: -23.4 } as const;
const TILL = { x: 7.3, z: -23 } as const;
const SHIP = 18;
const IN_SHED = 6;
const TO_BUY = 4;
const MONEY = 200;
const GLASSES = 6;
const MAX_TRIPS = 20;

/** Something that the machine can take, and that time can put back again. */
interface Piece {
  o: Object3D;
  home: Vector3;
  size: number;
  was: Vector3;
}

export class Nonstop extends Berth {
  override readonly pipAt = [-8.2, -7.4] as const;
  /** Which answer hangs at every question, also for the browser tests. */
  readonly order: Record<Slot, number> = { end: 0, keys: 0, stamp: 0, limit: 0 };
  /** What went wrong in the last run. */
  trouble: Trouble | null = null;
  glasses = GLASSES;
  /** How often time was turned back. */
  turns = 0;
  trips = 0;
  sacks = 0;
  readonly machine: Hungry;
  private money = MONEY;
  private runs = 0;
  private busy = false;
  private readonly cards = {} as Record<Slot, Card3>;
  private readonly banner: Paper;
  private readonly count: Sign;
  private readonly till: Sign;
  private readonly left: Sign;
  private readonly door: Object3D;
  private readonly start;
  private readonly enough;
  private readonly stamp;
  private readonly glass: Group[] = [];
  private readonly coal: Piece[] = [];
  private readonly bought: Piece[] = [];
  private readonly loot: Piece[] = [];
  private readonly lamp: Piece;
  private readonly slips: Swarm;
  private fluttering = 0;

  constructor(game: Game, life: HarbourLife) {
    super(game, life, { id: 'nonstop', name: t.name, card: text.three.cards.nonstop, plot: PLOTS.nonstop, steps: 5, say: t.listen });
    const f = this.frame;
    // Nobody gets onto the rails.
    for (let i = 0; i <= 9; i++) {
      f.box(-14 + i * 3, 0.5, -9.4, 0.2, 1, 0.2, '#8a5f34');
      if (i < 9) f.box(-12.5 + i * 3, 0.8, -9.4, 3, 0.08, 0.08, '#e3cf8d');
    }
    f.stop(-15, -10, 13, -10, 5);
    for (const z of [RAILS - 1.5, RAILS + 1.6]) f.box(2, 0.08, z, 23, 0.16, 0.24, '#47525f');
    for (let x = -9; x <= 13; x += 1.1) f.box(x, 0.03, RAILS, 0.4, 0.08, 4.2, '#7c543b');

    // Its order hangs high above everything else.
    for (const s of [-1, 1]) f.box(s * 5.7, 3.8, -10, 0.3, 7.6, 0.3, '#3d6f86');
    f.box(0, 7.5, -10, 12, 0.3, 0.3, '#3d6f86');
    f.box(0, 6.35, -10, 10.9, 1.96, 0.1, '#26303a');
    this.banner = new Paper(10.6, 1.7, { back: '#fbf4e6', size: 0.15, middle: true, pad: 0.06 }, 110);
    this.banner.position.set(0, 6.35, -9.93);
    f.add(this.banner);

    this.coalShed();
    this.door = this.shedDoor();
    this.ship();
    this.lamp = this.tower();
    // A till with its money on top.
    f.box(TILL.x, 1.4, TILL.z, 3.6, 2.8, 2.4, '#4a9c95');
    f.box(TILL.x, 2.95, TILL.z, 4.2, 0.3, 3, '#3d6f86');
    f.box(TILL.x, 1.5, TILL.z + 1.24, 2.2, 1.2, 0.1, '#26303a');
    f.box(TILL.x, 0.86, TILL.z + 1.4, 2.6, 0.14, 0.5, '#b48450');
    this.till = new Sign(5.2, 1.05, '', { back: '#26303a', color: '#edc35a', max: 0.66, weight: 700 }, 80);
    this.till.position.set(TILL.x, 3.9, TILL.z + 0.3);
    f.box(TILL.x, 3.9, TILL.z + 0.2, 5.4, 1.2, 0.14, '#edc35a');
    f.box(12.3, 2.9, -14.4, 0.24, 5.8, 0.24, '#3d6f86');
    this.count = new Sign(4.6, 0.9, '', { back: '#fbf4e6', max: 0.66, weight: 700 }, 90);
    this.count.position.set(12.3, 5.9, -14.2);
    f.add(this.till, this.count);
    this.furniture();
    this.left = this.sandglasses();

    this.machine = new Hungry(game);
    this.machine.group.position.set(0, 0.14, RAILS);
    f.add(this.machine.group);
    for (let i = 0; i < TO_BUY; i++) {
      const p = this.sack(SHED - 1.2 + i * 0.82, 0.5 + (i % 2) * 0.7, -16);
      p.o.scale.setScalar(0.001);
      this.bought.push(p);
    }
    this.slips = new Swarm(Array.from({ length: 36 }, (_, i) => (i % 2 ? '#fbf4e6' : '#f3e3bd')), new MeshLambertMaterial({ emissive: '#5b564c' }));
    f.add(this.slips.mesh);
    this.flutter(0);

    SLOTS.forEach((slot, i) => {
      this.cards[slot] = new Card3(f, -5.2 + i * 2.75, ROW, 2.5, slot, '', () => (this.busy ? null : t.turn), () => {
        game.sound.button();
        this.order[slot] = (this.order[slot] + 1) % 3;
        this.write();
      }, 1.3);
    });
    this.start = this.knob(5.9, -5.5, text.three.start);
    this.enough = this.knob(0, -5.2, t.enough, '#3f9a5f');
    this.stamp = this.knob(0, -5.2, text.three.stamp.yes, '#3f9a5f');
    f.place();
    this.write();
    this.counts();
  }

  // --- what stands on the pier ---------------------------------------------------

  private coalShed(): void {
    const f = this.frame;
    const [x, z] = [SHED, -16.6];
    f.box(x, 1.9, z - 2, 5.2, 3.8, 0.2, '#8a5f34');
    for (const s of [-1, 1]) f.box(x + s * 2.5, 1.9, z, 0.2, 3.8, 4, '#9c6d3e');
    for (const s of [-1, 1]) f.box(x + s * 2.1, 1.9, z + 1.95, 0.9, 3.8, 0.16, '#9c6d3e');
    f.box(x, 3.5, z + 1.95, 4, 0.7, 0.16, '#9c6d3e');
    f.box(x, 4, z, 6, 0.3, 4.8, '#47525f', [0.1, 0, 0]);
    const name = new Sign(3, 0.66, t.shed, { back: '#26303a', color: '#fbf4e6', max: 0.7, weight: 700 }, 90);
    name.position.set(x, 3.44, z + 2.07);
    f.add(name);
    for (let i = 0; i < IN_SHED; i++) this.coal.push(this.sack(x - 0.95 + (i % 3) * 0.95, 0.5 + Math.floor(i / 3) * 0.7, z + 0.6 - Math.floor(i / 3) * 0.3));
  }
  private shedDoor(): Object3D {
    const d = box(3.3, 3.1, 0.14, '#6b4a2e');
    d.position.set(SHED, 1.55, -14.72);
    for (const s of [-1, 1]) {
      const bar = box(3.3, 0.2, 0.06, '#47525f');
      bar.position.set(0, s * 0.9, 0.1);
      d.add(bar);
    }
    const lock = box(0.5, 0.6, 0.2, '#edc35a');
    lock.position.set(1.1, 0, 0.12);
    d.add(lock);
    this.frame.add(d);
    return d;
  }
  /** The ship that wants coal. It lies at the side of the pier. */
  private ship(): void {
    const f = this.frame;
    const low = SEA - f.floor;
    f.box(SHIP, low + 0.4, RAILS, 5.2, 3.6, 15, '#9a3038');
    f.box(SHIP, 1, RAILS, 5.6, 1, 15.6, '#26303a');
    f.box(SHIP, 1.46, RAILS, 5.2, 0.12, 15.2, '#c99a63');
    for (const s of [-1, 1]) f.box(SHIP + s * 2.72, 1.7, RAILS, 0.16, 0.5, 15.6, '#edc35a');
    f.box(SHIP, 2.9, RAILS - 5.6, 3.8, 2.8, 3.4, '#fbf4e6');
    f.box(SHIP, 4.4, RAILS - 5.6, 4.4, 0.24, 4, '#3d6f86');
    for (const s of [-1, 1]) f.light(SHIP + s * 0.9, 3.2, RAILS - 3.86, 0.9, 0.8, 0.1);
    f.round(SHIP, 5.6, RAILS - 6, 1.2, 2.2, '#d0714f');
  }
  /** A light at the end of the pier. Its lamp can be taken out. */
  private tower(): Piece {
    const f = this.frame;
    for (let i = 0; i < 5; i++) f.round(TOWER.x, 0.9 + i * 1.7, TOWER.z, 3 - i * 0.26, 1.7, i % 2 ? '#fbf4e6' : '#c9443a');
    f.round(TOWER.x, 8.7, TOWER.z, 3, 0.3, '#26303a');
    for (const [dx, dz] of [[-0.9, 0.9], [0.9, 0.9], [-0.9, -0.9], [0.9, -0.9]] as const) f.box(TOWER.x + dx, 9.6, TOWER.z + dz, 0.12, 1.6, 0.12, '#26303a');
    f.round(TOWER.x, 10.5, TOWER.z, 2.9, 0.3, '#26303a');
    f.round(TOWER.x, 10.9, TOWER.z, 1.6, 0.6, '#c9443a');
    f.box(TOWER.x, 1.1, TOWER.z + 1.5, 1.2, 2.2, 0.16, '#26303a');
    const name = new Sign(4, 0.8, t.light, { back: '#26303a', color: '#fbf4e6', max: 0.68, weight: 700 }, 90);
    name.position.set(TOWER.x, 3, TOWER.z + 1.66);
    f.add(name);
    const bulb = box(1.1, 1.3, 1.1, '#fff0b8', 1);
    bulb.position.set(TOWER.x, 9.55, TOWER.z);
    f.add(bulb);
    return this.piece(bulb, 1);
  }
  /** Benches and flowers, in the way of somebody who does not know when to stop. */
  private furniture(): void {
    const f = this.frame;
    const put = (o: Object3D[], x: number, z: number) => {
      const g = o[0]!;
      for (const c of o.slice(1)) g.add(c);
      g.position.set(x, g.position.y, z);
      f.add(g);
      this.loot.push(this.piece(g, 1));
    };
    const at = (o: Object3D, x: number, y: number, z: number) => {
      o.position.set(x, y, z);
      return o;
    };
    for (const [x, color] of [[-4.6, '#3d8a84'], [4.4, '#d0714f']] as const) {
      put([at(box(2.6, 0.16, 0.8, color), 0, 0.6, 0), at(box(2.6, 0.7, 0.12, color), 0, 0.5, -0.4), at(box(0.16, 0.5, 0.7, '#47525f'), -1, -0.3, 0), at(box(0.16, 0.5, 0.7, '#47525f'), 1, -0.3, 0)], x, -12.4);
    }
    for (const [x, color] of [[-8.2, '#e09aa0'], [-1.6, '#edc35a'], [1.4, '#a583b5'], [7.8, '#e09aa0']] as const) {
      const pot = [at(box(1.1, 0.7, 1.1, '#b9532f'), 0, 0.36, 0), at(box(1.2, 0.5, 1.2, '#6f9a52'), 0, 0.55, 0)];
      for (let i = 0; i < 5; i++) pot.push(at(box(0.34, 0.34, 0.34, color, 0.2), Math.sin(i * 1.26) * 0.42, 0.92 + (i % 2) * 0.16, Math.cos(i * 1.26) * 0.42));
      put(pot, x, -12.2);
    }
  }
  /** One for every time that the player may turn back time. They stand on top of the order. */
  private sandglasses(): Sign {
    const f = this.frame;
    for (let i = 0; i < GLASSES; i++) {
      const g = new Group();
      for (const y of [0, 0.82]) {
        const plate = box(0.46, 0.08, 0.46, '#7c543b');
        plate.position.y = y;
        g.add(plate);
      }
      for (const [y, w, c] of [[0.16, 0.34, '#edc35a'], [0.32, 0.2, '#edc35a'], [0.5, 0.2, '#dfeaf0'], [0.67, 0.34, '#dfeaf0']] as const) {
        const part = box(w, 0.17, w, c, 0.25);
        part.position.y = y;
        g.add(part);
      }
      g.scale.setScalar(1.25);
      g.position.set(-4.9 + i * 0.86, 7.68, -10);
      this.glass.push(g);
      f.add(g);
    }
    const s = new Sign(4.9, 0.7, '', { back: '#26303a', color: '#edc35a', max: 0.66, weight: 700 }, 100);
    s.position.set(2.9, 8.1, -10);
    f.add(s);
    return s;
  }
  private piece(o: Object3D, size: number): Piece {
    return { o, size, home: o.position.clone(), was: o.position.clone() };
  }
  private sack(x: number, up: number, z: number): Piece {
    const g = sack();
    g.scale.setScalar(1.4);
    g.position.set(x, up, z);
    this.frame.add(g);
    return this.piece(g, 1.4);
  }

  override holds(x: number, z: number): boolean {
    const [a, b] = this.frame.inside(x, z);
    return a >= -15.5 && a <= 15 && b <= 2 && b >= -27;
  }

  // --- the order -------------------------------------------------------------------

  private write(): void {
    const { order } = this;
    for (const slot of SLOTS) this.cards[slot].say(t.options[slot][order[slot]]!, t.slots[slot]);
    const more = SLOTS.map((s) => t.options[s][order[s]]!).filter((w) => w !== t.options.end[0]);
    this.banner.show([
      line(order.end === RIGHT ? t.order : t.openOrder, 'bold', { size: 1.65 }),
      line(more.join(' · '), 'plain', { size: 1.12, above: 0.1 }),
    ]);
  }
  /** Everything that is counted. */
  private counts(): void {
    this.count.say(t.sacks(this.sacks), { color: this.sacks >= 9 ? '#3f7d4a' : '#26303a' });
    this.till.say(t.money(this.money));
    this.machine.plate.say(this.trips ? t.trip(this.trips) : '');
    this.left.say(t.left(this.glasses));
    this.glass.forEach((g, i) => (g.visible = i < this.glasses));
  }
  private choose(): Promise<void> {
    this.busy = false;
    for (const slot of SLOTS) this.cards[slot].show(true);
    this.game.sound.lift();
    return this.pressed(this.start);
  }

  // --- what the machine does -------------------------------------------------------

  private async fly(p: Piece, to: Vector3, seconds: number, high = 2): Promise<void> {
    const from = p.o.position.clone();
    await this.game.tween(seconds, (k) => {
      p.o.position.lerpVectors(from, to, k);
      p.o.position.y += Math.sin(k * Math.PI) * high;
    }, (k) => k);
    this.game.stage.shadowsChanged();
  }
  private get top(): Vector3 {
    return new Vector3(this.machine.group.position.x + HOPPER.x, HOPPER.up + 0.3, RAILS);
  }
  /** The next free spot on the ship. */
  private deck(n: number): Vector3 {
    return new Vector3(SHIP - 1.7 + (n % 3) * 1.15, 1.85 + Math.floor(n / 6) * 0.66, RAILS + 3.4 - (Math.floor(n / 3) % 2) * 1.1);
  }
  /** From the shed to the ship and back, with a sack or with nothing. They get faster and faster. */
  private async trip(p: Piece | null, lost = false): Promise<void> {
    const { machine, game } = this;
    this.trips++;
    this.counts();
    const hurry = this.runs > 1 ? 0.6 : 1;
    const seconds = Math.max(p ? 0.34 : 0.2, (p ? 0.95 : 0.6) - this.trips * 0.07) * hurry;
    await machine.roll(STOPS.shed, seconds);
    if (p) {
      await this.fly(p, this.top, 0.2 * hurry + 0.06, 1);
      game.sound.hop(0.5);
    }
    game.sound.motor(seconds);
    await machine.roll(STOPS.ship, seconds, () => p?.o.position.copy(this.top));
    if (!p) return;
    if (lost) {
      await this.fly(p, new Vector3(14.9, 0.4, RAILS + 3), 0.3, 1.6);
      await this.fly(p, new Vector3(14.9, SEA - this.frame.floor - 1.6, RAILS + 3.4), 0.3, 0.3);
      game.sound.splash(1);
      return;
    }
    await this.fly(p, this.deck(this.sacks), 0.22 * hurry + 0.06, 1.2);
    game.sound.thump();
    this.sacks++;
    this.counts();
  }
  private async open(): Promise<void> {
    const { door, game } = this;
    game.sound.door();
    await game.tween(0.4, (k) => this.lift(k));
    door.visible = false;
  }
  /** The door of the shed: 0 is closed, 1 is open. */
  private lift(k: number): void {
    this.door.visible = k < 1;
    this.door.position.y = 1.55 + k * 1.5;
    this.door.scale.y = Math.max(0.02, 1 - k);
  }
  /** So many papers with questions fly out of its mouth. */
  private flutter(k: number): void {
    this.fluttering = k;
    for (let i = 0; i < 36; i++) {
      const on = Math.max(0, Math.min(1, k * 2.4 - i * 0.039));
      const side = Math.sin(i * 2.3) * 8.4;
      const size = on > 0 ? 1 : 0;
      this.slips.put(i, this.machine.group.position.x * (1 - on) + side * on, 2.7 * (1 - on) + 0.1 + Math.sin(on * Math.PI) * (2.6 + (i % 5) * 0.5), RAILS + 2.6 + on * (1.2 + (i % 7) * 0.62), 1.1 * size, 0.04 * size, 0.8 * size, on < 1 ? on * 7 + i : 0, i * 1.7, 0);
    }
  }

  /** Works through the order until something goes wrong, or until it stops and asks. */
  private async run(): Promise<Trouble | null> {
    const { game, machine, order } = this;
    this.runs++;
    if (order.keys === 1) {
      await machine.roll(STOPS.shed, 0.9);
      await machine.knock(3);
      game.sound.no();
      void this.tellNow(...TOLD.nokey);
      return 'nokey';
    }
    if (order.stamp === 1) {
      void this.tellNow(...TOLD.everything);
      await game.tween(3, (k) => this.flutter(k), (k) => k);
      return 'everything';
    }
    await this.open();
    for (const p of this.coal) await this.trip(p);
    if (order.end !== RIGHT) {
      void this.tellNow(...TOLD.end);
      await this.everything();
      return 'end';
    }
    await this.trip(null);
    if (order.keys === 0) {
      void this.tellNow(...TOLD.keys);
      await machine.roll(-2.2, 0.7);
      game.sound.rumble(0.6);
      await this.fly(this.lamp, this.top, 0.9, 1);
      await machine.roll(STOPS.ship, 0.7, () => this.lamp.o.position.copy(this.top));
      await this.fly(this.lamp, new Vector3(SHIP, 2.2, RAILS + 5.6), 0.5, 2);
      return 'keys';
    }
    await machine.roll(STOPS.middle, 0.5);
    if (order.stamp === 0) {
      void this.tellNow(...TOLD.stamp);
      await game.tween(2.2, (k) => {
        const now = Math.round(MONEY * (1 - k));
        if (Math.floor(now / 12) !== Math.floor(this.money / 12)) game.sound.coin();
        this.money = now;
        this.counts();
        this.deliver(k / TO_BUY);
      }, (k) => k);
      return 'stamp';
    }
    await this.ask();
    for (const [i, p] of this.bought.entries()) await this.trip(p, i === TO_BUY - 1);
    if (order.limit !== RIGHT) {
      void this.tellNow(...TOLD.limit);
      for (let i = 0; i < 14; i++) await this.trip(null);
      return 'limit';
    }
    while (this.trips < MAX_TRIPS) await this.trip(null);
    await machine.roll(STOPS.middle, 0.6);
    return null;
  }
  /** It does not know when it is done. So it takes everything that is not nailed down. */
  private async everything(): Promise<void> {
    const { machine, game, loot } = this;
    for (const [i, p] of loot.entries()) {
      await machine.roll(Math.max(STOPS.shed, Math.min(STOPS.ship, p.home.x)), 0.3);
      game.sound.hop(0.6);
      await this.fly(p, this.top, 0.2, 1);
      void this.fly(p, new Vector3(SHIP - 1.3 + (i % 2) * 2.4, 2.6 + Math.floor(i / 4) * 1.1, RAILS + 5.8 - (Math.floor(i / 2) % 2) * 3.4), 0.6, 5).then(() => game.sound.thump());
    }
    await machine.roll(STOPS.ship, 0.5);
  }
  /** The sacks it has bought appear in the shed, one after the other. */
  private deliver(k: number): void {
    this.bought.forEach((p, i) => p.o.scale.setScalar(Math.max(0.001, Math.min(1, k * TO_BUY - i) * p.size)));
  }
  private async ask(): Promise<void> {
    const { game } = this;
    this.say = t.decide;
    this.banner.show([line(text.three.stamp.may, 'soft'), line(t.slip, 'bold', { size: 1.7, above: 0.1 })]);
    game.sound.ring();
    void this.tellNow('nonstop.slip');
    await this.pressed(this.stamp);
    game.sound.stamp();
    this.say = t.watch;
    this.write();
    await game.tween(1.1, (k) => {
      const now = MONEY - Math.round(k * 4) * 10;
      if (now !== this.money) game.sound.coin();
      this.money = now;
      this.counts();
      this.deliver(k);
    }, (k) => k);
  }

  /** Everything goes back to where it was, backwards. */
  private undo(): (k: number) => void {
    const { machine, trips, sacks, money, fluttering } = this;
    const pieces = [...this.coal, ...this.bought, ...this.loot, this.lamp];
    for (const p of pieces) p.was.copy(p.o.position);
    const sizes = this.bought.map((p) => p.o.scale.x);
    const x = machine.group.position.x;
    const opened = this.door.visible ? 0 : 1;
    return (k) => {
      machine.group.position.x = x * k + Math.sin(k * 21) * 3 * k * (1 - k);
      for (const p of pieces) p.o.position.lerpVectors(p.home, p.was, k);
      this.bought.forEach((p, i) => p.o.scale.setScalar(Math.max(0.001, sizes[i]! * k)));
      this.trips = Math.round(trips * k);
      this.sacks = Math.round(sacks * k);
      this.money = Math.round(MONEY + (money - MONEY) * k);
      this.lift(opened * k);
      this.flutter(fluttering * k);
      this.counts();
    };
  }

  protected override async lesson(): Promise<void> {
    if (this.done) return;
    const { game, machine } = this;
    game.sound.horn();
    await this.tellNow('nonstop.nonstop.hello');
    this.say = t.change;
    void this.tell('nonstop.intro', 'nonstop.glass');
    for (let last: Trouble | null = null; ; ) {
      await this.choose();
      this.busy = true;
      for (const slot of SLOTS) this.cards[slot].show(false);
      this.say = t.watch;
      const trouble = await this.run();
      if (!trouble) break;
      this.trouble = trouble;
      this.next(Math.max(this.step, STAGE[trouble]), t.again);
      await this.turnBack(this.undo());
      this.turns++;
      this.glasses--;
      this.trouble = null;
      const empty = this.glasses === 0;
      if (empty) this.glasses = GLASSES / 2;
      this.counts();
      this.say = t.change;
      void this.tellNow(...(empty ? ['nonstop.gift' as const] : []), trouble === last ? 'nonstop.same' : 'nonstop.what');
      last = trouble;
    }
    // It has stopped by itself, and asks.
    this.next(5, t.decide);
    machine.greed = 0.45;
    void this.tellNow('nonstop.nonstop.nine', 'nonstop.asks');
    await this.pressed(this.enough);
    await game.tween(1.6, (k) => (machine.greed = 0.45 * (1 - k)));
    this.quiet(t.score(this.turns));
    await this.tellNow('nonstop.nonstop.quiet');
    void this.tellNow('nonstop.win');
    game.finish(this);
  }
  private quiet(score?: string): void {
    this.machine.greed = 0;
    this.banner.show([line(t.done, 'bold', { size: 1.8 }), ...(score ? [line(score, 'plain', { size: 1.2, above: 0.2 })] : [])]);
  }

  override openWay(instantly: boolean): void {
    if (instantly) {
      this.trips = MAX_TRIPS;
      this.sacks = 9;
      this.money = MONEY - 40;
      this.lift(1);
      [...this.coal, ...this.bought].forEach((p, i) => {
        p.o.position.copy(this.deck(i));
        p.o.scale.setScalar(i < 9 ? p.size : 0.001);
      });
      this.counts();
      this.quiet();
    }
    super.openWay(instantly);
  }
  override update(dt: number): void {
    super.update(dt);
    const { game, machine, frame } = this;
    const { at } = game.player;
    machine.update(dt, game.guide.speaker === 'nonstop', ...frame.inside(at.x, at.z));
    if (machine.greed > 0) game.stage.shadowsChanged();
  }
}
