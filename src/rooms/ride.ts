/**
 * The way from one chapter to another. The train stands at the platform with its door open, and the map
 * at the front asks where to go. On the first ride to the next chapter, the radio plays the talk of the
 * two experts, passengers ask why something went wrong, and Pip shows its new part. Every other ride is
 * short. In the tunnel, begin.ts builds the next world around the wagon.
 */
import { chapterOf, finished, stops, throughWith } from '../chapters.ts';
import { isKnown, partsOf, wordsKnown } from '../data/expert-words.ts';
import { type MapStop, LineMap } from '../parts/line-map.ts';
import { box, boxAt, PushButton } from '../parts/parts.ts';
import { Figure, makePip, type Part } from '../parts/pip.ts';
import { askQuestion } from '../parts/quiz.ts';
import { DOOR, HALF, LONG, Wagon, Z } from '../parts/wagon.ts';
import { testing } from '../testing.ts';
import { pack, text, type VoiceId } from '../text/lang.ts';
import type { Card } from '../ui/ui.ts';
import type { Arrival, Game, RoomLike, Thing } from '../world/game.ts';
import { type Block, Paper, type Run } from '../world/paper.ts';
import { AHEAD, Room } from './room.ts';

const t = text.rides;

/** The chapter that has just been finished. */
export type RideNo = 1 | 2 | 3 | 4 | 5;
const PARTS: Record<RideNo, readonly Part[]> = { 1: ['voice'], 2: ['voice', 'ears'], 3: ['voice', 'ears', 'hands'], 4: ['voice', 'ears', 'hands', 'eyes'], 5: ['voice', 'ears', 'hands', 'eyes', 'compass'] };
const GUESTS = ['#6c86b8', '#a583b5'];
/** Seconds the train needs to come to a halt, and how far it gets in that time. */
const BRAKE = 6;
const PACE = 1.6;

export interface Seat { x: number; y: number; z: number; yaw: number; pitch: number }
export interface RideInfo {
  /** The back wall of the wagon, and the height of its floor. */
  x: number;
  floor: number;
  /** Where somebody stands who gets off. */
  out: RoomLike['spawn'];
  /** Somebody comes by train, so it has to stand outside as well. */
  came?: () => void;
}

export class Ride extends Room {
  readonly id: string;
  readonly name = t.name;
  readonly card: Card | null = null;
  override readonly around = 'train';
  readonly from: number;
  readonly to = Infinity;
  holds(x: number): boolean {
    return x >= this.from;
  }
  readonly spawn;
  readonly bridge = null;
  /** From the last stop there is no next chapter, so there is nothing to finish. */
  readonly passage: boolean;
  protected readonly lines: readonly string[] = ['train.'];
  protected readonly after = '';
  private readonly n: number;
  private readonly info: RideInfo;
  private readonly wagon: Wagon;
  private readonly map: LineMap;
  private readonly board: Paper;
  private readonly guests: Figure[];
  private readonly again: PushButton | null = null;
  private pip: Figure | null = null;
  /** Standing: the door is open, and the map can be used. */
  private mode: 'standing' | Arrival = 'standing';
  /** Counts rides. Whoever gets off through the menu ends a short one. */
  private trip = 0;
  private arrived = false;
  private speed = 0;
  private braking = false;
  private clack = 0;

  /** `n` is the chapter in which the train stands. */
  constructor(game: Game, n: number, info: RideInfo) {
    super(game);
    const { x, floor } = info;
    this.n = n;
    this.info = info;
    this.id = `ride${n}`;
    this.passage = n > 5;
    this.from = x - 8;
    this.spawn = { x: x + 5.6, y: floor, z: Z, yaw: AHEAD, pitch: 0.08 };
    this.steps = 4;
    this.say = t.listen;
    this.wagon = new Wagon(game, n, x, floor, text.chapters[n - 1]!);

    this.board = new Paper(8.2, 3.9, { back: '#26303a', color: '#fbf4e6', soft: '#6f7c88', size: 0.078 }, 130);
    this.board.rotation.y = -Math.PI / 2;
    this.board.position.set(x + LONG - 0.24, floor + 2.4, Z);
    this.map = new LineMap(game, x + LONG - 0.24, floor + 2.48, Z, (stop) => this.choose(stop));
    this.wagon.add(this.board, this.map);
    this.guests = GUESTS.map((color, i) => new Figure(game, { color, size: 0.95, speaks: 'guest' }).put(x + 8.3 + i * 1.9, floor + 0.62, Z + 3.55, Math.PI + 0.3));

    const door: Thing = {
      name: 'door', box: boxAt(x + DOOR.at, floor, Z - HALF + 0.1, DOOR.wide, 3.2, 0.4), reach: 10,
      hint: () => (this.mode === 'standing' ? t.door(text.chapters[n - 1]!) : null),
      use: () => {
        game.sound.door();
        game.goTo({ spawn: info.out });
      },
    };
    game.things.add(door);
    if (n <= 5) this.radio();
    if (n <= 5 && testing) this.again = new PushButton(game, x + 2.2, floor, Z + 2.2, t.whole, '#4a9c95', () => void this.leaveFor(n + 1, 'whole'));
    this.showBoard(false);
    this.show(false);
  }

  /** The menu leads into the train only when it goes on from here. */
  get closed(): boolean {
    return !testing && !finished(this.n, this.game.save.done);
  }
  override get goal(): { text: string; step: number; steps: number } {
    if (this.mode === 'whole') return { text: this.say, step: this.step, steps: this.steps };
    const standing = this.arrived ? t.out(text.chapters[this.n - 1]!) : t.choose;
    return { text: this.mode === 'standing' ? standing : t.next(text.chapters[this.target - 1]!), step: 1, steps: 1 };
  }
  private target = 1;

  private show(on: boolean): void {
    this.wagon.show(on);
    this.game.land.visible = !on;
    for (const f of this.guests) f.group.visible = on;
    if (this.pip) this.pip.group.visible = on;
  }
  /** Pip comes along on the whole ride only. Otherwise it waits outside. */
  private bringPip(parts: readonly Part[]): Figure {
    const { x, floor } = this.info;
    return (this.pip ??= makePip(this.game, parts, 0.95).put(x + 12.3, floor + 0.62, Z + 3.55, Math.PI + 0.35));
  }

  // --- at the platform -----------------------------------------------------------

  private showMap(to: number | null = null): void {
    const { done } = this.game.save;
    this.map.active = to === null;
    this.map.show(stops(done, this.n).map((s): MapStop => ({ ...s, done: throughWith(s.id, done) })), this.n, to);
  }
  /** At the front there is either the map or the talk. */
  private showBoard(on: boolean): void {
    this.board.visible = on;
    this.map.visible = !on;
  }
  private choose(stop: MapStop): void {
    if (stop.missing) {
      this.game.sound.no();
      void this.tellNow('train.closed');
      return;
    }
    const { done } = this.game.save;
    void this.leaveFor(stop.id, stop.id === this.n + 1 && finished(this.n, done) && !throughWith(this.n, done) ? 'whole' : 'short');
  }
  /** On the table in front: to hear the talk once more. */
  private radio(): void {
    const { game, info: { x, floor }, n } = this;
    const at = [x + 13, floor + 0.62, Z - HALF + 0.36] as const;
    const table = box(1.1, 0.62, 0.6, '#8d6247');
    table.position.set(at[0], floor + 0.31, at[2]);
    const parts = [box(0.9, 0.6, 0.4, '#c98a4b'), box(0.34, 0.34, 0.06, '#26303a'), box(0.24, 0.1, 0.06, '#ffe2a0', 0.8), box(0.05, 0.6, 0.05, '#55616f')];
    [[0, 0.3, 0], [-0.2, 0.3, 0.2], [0.22, 0.38, 0.2], [0.36, 0.8, 0]].forEach(([a, b, c], i) => parts[i]!.position.set(at[0] + a!, at[1] + b!, at[2] + c!));
    this.wagon.add(table, ...parts);
    game.things.add({
      name: 'radio', box: boxAt(at[0], at[1], at[2], 1.1, 0.9, 0.6), reach: 10,
      hint: () => (this.mode === 'standing' && throughWith(n, game.save.done) && !game.guide.talking ? t.radio : null),
      use: async () => {
        await this.listen();
        this.showBoard(false);
      },
    });
  }

  override enter(): void {
    super.enter();
    this.showMap(this.mode === 'standing' ? null : this.target);
  }
  protected override async lesson(): Promise<void> {
    if (!this.arrived && !this.done && this.mode === 'standing') await this.tell('train.choose');
  }

  // --- on the way ------------------------------------------------------------------

  private async leaveFor(to: number, how: Arrival): Promise<void> {
    if (this.mode !== 'standing') return;
    const { game, wagon } = this;
    const mine = ++this.trip;
    const here = () => (mine !== this.trip ? 'no' : game.room === this ? 'yes' : 'later');
    this.mode = how;
    this.target = to;
    this.arrived = false;
    this.again?.show(false);
    this.showMap(to);
    this.showBoard(false);
    wagon.open = false;
    // The next world is fetched while nobody has to wait for it yet. If that fails, it is tried again later.
    void chapterOf(to)!.load().catch(() => {});
    game.sound.door();
    game.sound.whistle();
    void game.tween(3, (k) => mine === this.trip && (this.speed = k));
    if (how === 'short') void this.tellNow('train.go');
    await game.wait(3);
    if (mine !== this.trip) return;
    this.into('tunnel');
    if (how === 'whole') await this.whole();
    else await game.wait(1.2);
    await game.guide.settled();
    if (mine !== this.trip || (await game.onward(to, how, here)) || here() === 'no') return;
    // No connection. The train has not left at all, and the door opens again.
    this.halt();
    game.ui.toast(t.stuck, 6);
    void this.tellNow('train.stuck');
  }
  /** Back at the platform of this chapter. */
  private halt(): void {
    this.trip++;
    this.speed = 0;
    this.mode = 'standing';
    this.wagon.way = this.wagon.stop = 0;
    this.into('station');
    this.wagon.open = true;
    this.again?.show(true);
    this.showBoard(false);
    this.showMap();
  }
  private into(where: 'tunnel' | 'station' | 'on'): void {
    this.wagon.goTo(where);
    if (this.game.room === this) this.game.ui.blink();
  }

  /** Where the player stands in the wagon, for the wagon in the next world. */
  get seat(): Seat {
    const { at, yaw, pitch } = this.game.player;
    return { x: at.x - this.info.x, y: at.y - this.info.floor, z: at.z, yaw, pitch };
  }
  /** Out of the tunnel, and into the station of this world. */
  arrive(how: Arrival, seat: Seat): void {
    const { info, game } = this;
    game.player.put(info.x + seat.x, info.floor + seat.y, seat.z, seat.yaw, seat.pitch);
    info.came?.();
    this.mode = 'short';
    this.target = this.n;
    this.speed = 1;
    this.wagon.open = false;
    this.wagon.goTo('tunnel');
    this.again?.show(false);
    const last = (this.n - 1) as RideNo;
    if (how === 'whole') this.bringPip(PARTS[last]);
    void this.comeIn(how === 'whole' ? (`ride${last}.end` as VoiceId) : 'train.there');
  }
  private async comeIn(line: VoiceId): Promise<void> {
    const { game, wagon } = this;
    const mine = ++this.trip;
    game.guide.prepare(line);
    await game.wait(1);
    if (mine !== this.trip) return;
    // It slows down evenly, so the last meters take the longest.
    const far = (PACE * BRAKE) / 2;
    wagon.stop = wagon.way + far;
    this.into('station');
    void this.tell(line);
    if (game.lessMovement) await game.wait(1);
    else {
      this.braking = true;
      await game.tween(BRAKE, (k) => {
        if (mine !== this.trip) return;
        this.speed = 1 - k;
        wagon.way = wagon.stop - far * (1 - k) ** 2;
      }, (k) => k);
      this.braking = false;
    }
    if (mine !== this.trip) return;
    game.sound.steam();
    wagon.way = wagon.stop = 0;
    this.speed = 0;
    this.mode = 'standing';
    this.arrived = true;
    wagon.open = true;
    this.again?.show(true);
    this.showMap();
  }

  // --- the whole ride, once after every chapter ----------------------------------------

  /** Known words are golden, and words from later chapters are noise. */
  private showTalk(now = -1): void {
    const { done } = this.game.save;
    const [from, to] = t[this.n as RideNo].lines as [number, number];
    const { known, of } = wordsKnown(done);
    const blocks: Block[] = [{ runs: [{ text: t.count(known.length, of), ink: 'gold' }], size: 0.9 }];
    for (let i = from; i <= to; i++) {
      const l = pack.expert.talk[i - 1]!;
      const runs: Run[] = partsOf(l.text).map((p) => ({ text: p.text, ink: p.word ? (isKnown(p.word, done) ? 'gold' : 'noise') : now === i ? 'bold' : 'plain' }));
      blocks.push({ runs: [{ text: `${t.who[l.who]}: `, ink: 'soft' }, ...runs], above: 0.45 });
    }
    this.board.show(blocks);
  }
  private async listen(): Promise<void> {
    const [from, to] = t[this.n as RideNo].lines as [number, number];
    this.showBoard(true);
    for (let i = from; i <= to; i++) {
      this.showTalk(i);
      await this.game.tell(this.id, i === from ? 'now' : 'say', `radio.${i}` as VoiceId);
    }
    this.showTalk();
  }

  private async whole(): Promise<void> {
    const { game } = this;
    const n = this.n as RideNo;
    const id = (s: string) => `ride${n}.${s}` as VoiceId;
    const pip = this.bringPip(n === 2 ? ['voice'] : PARTS[n]);
    for (const p of [`ride${n}.`, 'radio.']) game.guide.prepare(p);
    this.step = 1;
    this.say = t.listen;
    this.showTalk();
    this.showBoard(true);
    await this.tellNow(id('in'));
    await this.listen();
    await this.tell(id('heard'));

    this.next(2, t.translate);
    for (const q of t[n].questions) await askQuestion(game, this.id, q, 1.1);

    // Out of the tunnel, into the next land.
    this.next(3, t.guests);
    this.into('on');
    await this.tellNow(id('guests'));
    for (const [i, q] of t[n].guests.entries()) {
      const guest = this.guests[i]!;
      void guest.hop(2, 0.35);
      await askQuestion(game, this.id, q, 1.1);
      void guest.hop(1, 0.6);
    }

    this.next(4, t.pip);
    void pip.hop(2, 0.4);
    if (n === 1) await this.tellNow('ride1.pip.hello', 'ride1.pip.wish');
    else if (n === 2) {
      pip.give('ears');
      game.sound.win();
      await this.tellNow('ride2.pip.ears', 'ride2.pip.wish');
    } else if (n === 3) await this.tellNow('ride3.pip.sea', 'ride3.pip.wish');
    else if (n === 4) await this.tellNow('ride4.pip.eyes', 'ride4.pip.wish');
    else await this.tellNow('ride5.pip.compass', 'ride5.pip.wish');
    game.finish(this);
    this.into('tunnel');
    await game.wait(0.8);
  }

  override update(dt: number): void {
    this.show(true);
    const { game, wagon } = this;
    if (!game.lessMovement && !this.braking) wagon.way += dt * this.speed * PACE;
    wagon.update(game.time);
    this.map.update(game.time);
    this.clack += dt * this.speed;
    if (this.clack > 1.15) {
      this.clack = 0;
      game.sound.rail(game.guide.talking);
    }
  }
  /** Seen from elsewhere, there is no wagon. Whoever walks away through the menu has not left on a short ride. */
  leave(): void {
    if (this.mode === 'short') this.halt();
    this.arrived = false;
    this.show(false);
    // Pip gets off as well.
    if (this.mode !== 'standing') return;
    this.pip?.group.removeFromParent();
    this.pip = null;
  }
}
