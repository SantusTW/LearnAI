/**
 * The way from one chapter to the next. In the train, the radio plays the talk of the two experts,
 * passengers ask why something went wrong, and Pip shows its new part. Outside, the land goes by.
 */
import { BackSide, BoxGeometry, Color, Group, Mesh, MeshBasicMaterial, MeshLambertMaterial } from 'three';
import { makeRng } from '../ai/rng.ts';
import { isKnown, partsOf, wordsKnown } from '../data/expert-words.ts';
import { box, boxAt } from '../parts/parts.ts';
import { Figure, makePip, type Part } from '../parts/pip.ts';
import { askQuestion } from '../parts/quiz.ts';
import { pack, text, type VoiceId } from '../text/lang.ts';
import type { Card } from '../ui/ui.ts';
import { Swarm } from '../world/boxes.ts';
import type { Game, Thing } from '../world/game.ts';
import { MID } from '../world/land.ts';
import { type Block, Paper, type Run } from '../world/paper.ts';
import { AHEAD, Room } from './room.ts';

const t = text.rides;
/** Inside of the wagon. */
const LONG = 15;
const HALF = 4.5;
const HIGH = 4.6;
const Z = MID + 0.5;
const TREES = 46;

/** The chapter that has just been finished. */
export type RideNo = 1 | 2 | 3 | 4 | 5;
const PARTS: Record<RideNo, readonly Part[]> = { 1: ['voice'], 2: ['voice', 'ears'], 3: ['voice', 'ears', 'hands'], 4: ['voice', 'ears', 'hands', 'eyes'], 5: ['voice', 'ears', 'hands', 'eyes', 'compass'] };
/** What the land looks like on the way: day, evening, early morning, winter. */
interface Land { sky: string; ground: string; hills: readonly string[]; crowns: readonly string[]; sea?: string }
const DAY: Land = { sky: '#bfe0e2', ground: '#9dbb78', hills: ['#a9c79a', '#9abf9a', '#b5cfa0'], crowns: ['#7ba067', '#6d9159', '#eab7ae', '#8aa95c'] };
const LANDS: Record<RideNo, Land> = {
  1: DAY,
  2: { ...DAY, sea: '#63b0c2' },
  3: { sky: '#eaa88f', ground: '#6f7c63', hills: ['#8a7f86', '#7d7685', '#96848a'], crowns: ['#56704f', '#4c6348', '#9a6f74', '#617650'], sea: '#7d8fa6' },
  4: { sky: '#f8dcc0', ground: '#a8bd84', hills: ['#c9b9a6', '#bdb5a8', '#d3c3a8'], crowns: ['#8aa870', '#7c9a62', '#eab7ae', '#98b068'] },
  5: { sky: '#cfdfe8', ground: '#eef3f4', hills: ['#dde7ec', '#d0dde4', '#e6edf0'], crowns: ['#f4f8f9', '#dfe9ec', '#5f8a6a', '#e8eff1'] },
};
const GUESTS = ['#6c86b8', '#a583b5'];

export class Ride extends Room {
  readonly id: string;
  readonly name: string;
  readonly card: Card | null = null;
  override readonly around = 'train';
  readonly from: number;
  readonly to = Infinity;
  holds(x: number): boolean {
    return x >= this.from;
  }
  readonly spawn;
  readonly bridge = null;
  protected readonly lines: readonly string[];
  protected readonly after: string;
  private readonly n: RideNo;
  private readonly x: number;
  private readonly floor: number;
  private readonly inside = new Group();
  private readonly outside = new Group();
  private readonly tunnel: Group;
  private readonly board: Paper;
  private readonly pip: Figure;
  private readonly guests: Figure[] = [];
  private readonly door: Thing;
  private readonly radio: Thing;
  private readonly doorLight: Mesh;
  private moving: ((time: number) => void)[] = [];
  private way = 0;
  private speed = 1;
  private clack = 0;

  /** `n` is the chapter that has just been finished. `x` is the back wall of the wagon. */
  constructor(game: Game, n: RideNo, { x, floor }: { x: number; floor: number }) {
    super(game);
    this.n = n;
    this.x = x;
    this.floor = floor;
    this.id = `ride${n}`;
    this.name = t.name;
    this.from = x - 8;
    this.spawn = { x: x + 5.2, y: floor, z: Z, yaw: AHEAD };
    this.lines = [`ride${n}.`, 'radio.'];
    this.steps = 4;
    this.say = t.listen;
    this.after = t.out(text.chapters[n]!);

    // What can be walked on is unseen, so that the wagon does not show from other rooms.
    const { grid } = game;
    grid.fill(x, floor - 1, MID - 5, x + LONG, floor - 1, MID + 5, 'boards');
    for (const z of [MID - 5, MID + 5]) grid.fill(x - 1, floor, z, x + LONG, floor + 5, z, 'barrier');
    for (const at of [x - 1, x + LONG]) grid.fill(at, floor, MID - 5, at, floor + 5, MID + 5, 'barrier');
    grid.fill(x - 1, floor + 5, MID - 5, x + LONG, floor + 5, MID + 5, 'barrier');

    this.board = new Paper(8.2, 3.9, { back: '#26303a', color: '#fbf4e6', soft: '#6f7c88', size: 0.078 }, 130);
    this.build();
    this.tunnel = this.buildTunnel();
    this.buildLand();
    game.stage.scene.add(this.inside, this.outside);

    const pipAt = [x + 10.4, floor + 0.62, Z + 3.55] as const;
    this.pip = makePip(game, n === 2 ? ['voice'] : PARTS[n], 0.95).put(...pipAt, Math.PI + 0.3);
    GUESTS.forEach((color, i) => {
      this.guests.push(new Figure(game, { color, size: 0.95, speaks: 'guest' }).put(x + 8.2 + i * 2.2, floor + 0.62, Z - 3.55, 0.25));
    });

    const wide = 1.7;
    this.doorLight = new Mesh(new BoxGeometry(wide - 0.3, 2.9, 0.1), new MeshBasicMaterial({ color: '#fff6d8', fog: false }));
    this.doorLight.position.set(x + 3.6, floor + 1.55, Z - HALF + 0.06);
    this.doorLight.visible = false;
    this.inside.add(this.doorLight);
    this.door = {
      name: 'door', box: boxAt(x + 3.6, floor, Z - HALF + 0.1, wide, 3.2, 0.4), reach: 9,
      hint: () => (this.done ? t.door(text.chapters[n]!) : null),
      use: () => {
        game.sound.door();
        game.travel(n + 1);
      },
    };
    this.radio = {
      name: 'radio', box: boxAt(x + LONG - 0.3, floor + 0.4, Z, 0.5, 4, 8.4), reach: 12,
      hint: () => (this.done && !game.guide.talking ? t.radio : null),
      use: () => void this.listen(),
    };
    game.things.add(this.door);
    game.things.add(this.radio);
    this.showTalk();
    this.show(false);
  }

  // --- the wagon ---------------------------------------------------------------

  private build(): void {
    const { x, floor, inside } = this;
    const put = (w: number, h: number, d: number, color: string, px: number, up: number, pz: number, glow = 0) => {
      const m = box(w, h, d, color, glow);
      m.castShadow = false;
      m.position.set(x + px, floor + up, Z + pz);
      inside.add(m);
    };
    for (let i = 0; i < 9; i++) put(LONG, 0.2, 1, i % 2 ? '#b48450' : '#c99a63', LONG / 2, -0.1, i - 4);
    put(LONG, 0.02, 1.9, '#9a3038', LONG / 2, 0.02, 0);
    put(LONG + 0.4, 0.3, HALF * 2 + 0.6, '#f3e8d2', LONG / 2, HIGH + 0.15, 0);
    for (const s of [-1, 1]) {
      put(LONG, 1.5, 0.2, '#7c543b', LONG / 2, 0.75, s * (HALF + 0.1));
      put(LONG, 0.14, 0.4, '#edc35a', LONG / 2, 1.52, s * HALF);
      put(LONG, 0.9, 0.2, '#7c543b', LONG / 2, HIGH - 0.45, s * (HALF + 0.1));
      for (let i = 0; i <= 5; i++) put(0.34, 2.4, 0.3, '#8d6247', (i * LONG) / 5, 2.6, s * (HALF + 0.05));
      // A bench below the windows, but not where the door is.
      put(s < 0 ? LONG - 7 : LONG - 1, 0.55, 1.5, '#9a3038', s < 0 ? 7 + (LONG - 7) / 2 - 0.4 : LONG / 2, 0.34, s * (HALF - 0.85));
      put(s < 0 ? LONG - 7 : LONG - 1, 0.9, 0.3, '#86262f', s < 0 ? 7 + (LONG - 7) / 2 - 0.4 : LONG / 2, 0.95, s * (HALF - 0.16));
    }
    // The door fills the second window on the left.
    put(1.9, HIGH, 0.24, '#8d6247', 3.6, HIGH / 2, -HALF - 0.02);
    put(1.1, 1.3, 0.1, '#9fd0d6', 3.6, 2.5, -HALF + 0.12, 0.3);
    for (const px of [-0.1, LONG + 0.1]) put(0.2, HIGH, HALF * 2, '#8d6247', px, HIGH / 2, 0);
    for (const px of [3, 7.5, 12]) {
      put(0.9, 0.16, 0.9, '#c98a4b', px, HIGH - 0.1, 0);
      put(0.6, 0.2, 0.6, '#ffe2a0', px, HIGH - 0.26, 0, 0.9);
    }
    // The radio: a big board with a loudspeaker on each side.
    put(0.24, 4.2, 8.6, '#47525f', LONG - 0.1, 2.35, 0);
    this.board.rotation.y = -Math.PI / 2;
    this.board.position.set(x + LONG - 0.24, floor + 2.4, Z);
    inside.add(this.board);
  }

  // --- what goes by outside -------------------------------------------------------

  private buildTunnel(): Group {
    const g = new Group();
    const wall = new Mesh(new BoxGeometry(60, 16, 17), new MeshBasicMaterial({ color: '#3a3038', side: BackSide, fog: false }));
    wall.position.set(this.x + LONG / 2, this.floor + 2, Z);
    const lamps = new Swarm(Array.from({ length: 14 }, () => '#ffd98a'), new MeshBasicMaterial({ fog: false }));
    this.moving.push((way) => {
      for (let i = 0; i < 14; i++) lamps.put(i, this.x + LONG / 2 + 28 - ((way * 9 + (i >> 1) * 8) % 56), this.floor + 3.2, Z + (i % 2 ? 7.9 : -7.9), 1.1, 0.5, 0.2);
    });
    g.add(wall, lamps.mesh);
    this.outside.add(g);
    return g;
  }

  private buildLand(): void {
    const { x, floor, outside } = this;
    const look = LANDS[this.n];
    const mid = x + LONG / 2;
    const flat = (color: string) => new MeshBasicMaterial({ color, fog: false });
    const sky = new Mesh(new BoxGeometry(220, 120, 200), new MeshBasicMaterial({ color: look.sky, side: BackSide, fog: false }));
    sky.position.set(mid, floor + 20, Z);
    const ground = new Mesh(new BoxGeometry(220, 1, 200), flat(look.ground));
    ground.position.set(mid, floor - 2.6, Z);
    outside.add(sky, ground);
    // To the harbour and away from it, the sea lies on the left. The land stays on the right.
    const coast = look.sea !== undefined;
    if (look.sea) {
      const sea = new Mesh(new BoxGeometry(220, 1, 100), flat(look.sea));
      sea.position.set(mid, floor - 2.5, Z - 62);
      const sand = new Mesh(new BoxGeometry(220, 1, 3), flat('#e3d0ab'));
      sand.position.set(mid, floor - 2.45, Z - 13);
      outside.add(sea, sand);
      const foam = Array.from({ length: 26 }, (_, i) => ({ at: i * 8.3, z: -17 - ((i * 37) % 70), w: 3 + (i % 4) * 2 }));
      const white = new Swarm(foam.map(() => '#eaf6f4'), new MeshBasicMaterial({ fog: false }));
      this.moving.push((way) => foam.forEach((f, i) => white.put(i, wrap(f.at, way * 3.4, 216), floor - 1.96, Z + f.z, f.w, 0.06, 0.3)));
      outside.add(white.mesh);
    }
    const side = (near: number) => (coast || rng() > 0.5 ? 1 : -1) * near;
    const rng = makeRng(77 + this.n);
    // Far hills go by slowly, trees in the middle faster, and poles at the track very fast.
    const hills = Array.from({ length: 22 }, () => ({ at: rng() * 220, z: side(60 + rng() * 25), w: 26 + rng() * 30, h: 10 + rng() * 16 }));
    const far = new Swarm(hills.map((_, i) => look.hills[i % 3]!), new MeshBasicMaterial({ fog: false }));
    const trees = Array.from({ length: TREES }, () => ({ at: rng() * 180, z: side(13 + rng() * 32), h: 2.5 + rng() * 2.5 }));
    const crowns = new Swarm(trees.map((_, i) => look.crowns[i % 4]!), new MeshLambertMaterial());
    const trunks = new Swarm(trees.map(() => '#a5784a'), new MeshLambertMaterial());
    const poles = new Swarm(Array.from({ length: 8 }, () => '#8d6247'), new MeshLambertMaterial());
    const wrap = (at: number, way: number, long: number) => mid + long / 2 - ((((way - at) % long) + long) % long);
    this.moving.push((way) => {
      hills.forEach((h, i) => far.put(i, wrap(h.at, way * 1.2, 220), floor - 3 + h.h / 2, Z + h.z, h.w, h.h, 20));
      trees.forEach((tree, i) => {
        const at = wrap(tree.at, way * 6, 180);
        trunks.put(i, at, floor - 2 + tree.h / 2, Z + tree.z, 0.9, tree.h, 0.9);
        crowns.put(i, at, floor - 2 + tree.h + 1.2, Z + tree.z, 4, 3.4, 4);
      });
      for (let i = 0; i < 8; i++) poles.put(i, wrap(i * 11, way * 9, 88), floor + 1.5, Z + 8.5, 0.3, 8, 0.3);
    });
    outside.add(far.mesh, trunks.mesh, crowns.mesh, poles.mesh);
  }

  private show(on: boolean): void {
    this.inside.visible = this.outside.visible = on;
    this.game.land.visible = !on;
    for (const f of [this.pip, ...this.guests]) f.group.visible = on;
  }

  // --- the talk ------------------------------------------------------------------

  /** Known words are golden, and words from later chapters are noise. */
  private showTalk(now = -1): void {
    const { done } = this.game.save;
    const [from, to] = t[this.n].lines as [number, number];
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
    const [from, to] = t[this.n].lines as [number, number];
    for (let i = from; i <= to; i++) {
      this.showTalk(i);
      await this.game.tell(this.id, i === from ? 'now' : 'say', `radio.${i}` as VoiceId);
    }
    this.showTalk();
  }

  protected override async lesson(): Promise<void> {
    if (this.done) return;
    const { game, n } = this;
    const id = (s: string) => `ride${n}.${s}` as VoiceId;
    game.sound.whistle();
    await this.tellNow(id('in'));
    await this.listen();
    await this.tell(id('heard'));

    this.next(2, t.translate);
    for (const q of t[n].questions) await askQuestion(game, this.id, q, 1.1);

    // Out of the tunnel, into the next land.
    this.next(3, t.guests);
    this.daylight();
    await this.tellNow(id('guests'));
    for (const [i, q] of t[n].guests.entries()) {
      const guest = this.guests[i]!;
      void guest.hop(2, 0.35);
      await askQuestion(game, this.id, q, 1.1);
      void guest.hop(1, 0.6);
    }

    this.next(4, t.pip);
    void this.pip.hop(2, 0.4);
    if (n === 1) await this.tellNow('ride1.pip.hello', 'ride1.pip.wish');
    else if (n === 2) {
      this.pip.give('ears');
      game.sound.win();
      await this.tellNow('ride2.pip.ears', 'ride2.pip.wish');
    } else if (n === 3) await this.tellNow('ride3.pip.sea', 'ride3.pip.wish');
    else if (n === 4) await this.tellNow('ride4.pip.eyes', 'ride4.pip.wish');
    else await this.tellNow('ride5.pip.compass', 'ride5.pip.wish');
    void this.tell(id('end'));
    await game.tween(3, (k) => (this.speed = 1 - k));
    game.sound.steam();
    game.finish(this);
  }
  override openWay(instantly: boolean): void {
    if (this.n === 2 && instantly) this.pip.give('ears');
    this.daylight();
    this.speed = 0;
    this.doorLight.visible = true;
  }
  private daylight(): void {
    if (!this.tunnel.visible) return;
    this.tunnel.visible = false;
    if (this.game.room === this) this.game.ui.blink();
  }

  override update(dt: number): void {
    this.show(true);
    const { game } = this;
    if (!game.lessMovement) this.way += dt * this.speed * 1.6;
    for (const m of this.moving) m(this.way);
    this.clack += dt * this.speed;
    if (this.clack > 1.15) {
      this.clack = 0;
      game.sound.rail(game.guide.talking);
    }
    (this.doorLight.material as MeshBasicMaterial).color.copy(new Color('#fff6d8')).multiplyScalar(0.85 + Math.sin(game.time * 3) * 0.15);
  }
  /** Seen from elsewhere, there is no wagon. */
  leave(): void {
    this.show(false);
  }
}
