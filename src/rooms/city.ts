import { BoxGeometry, CylinderGeometry, DoubleSide, Group, Mesh, MeshBasicMaterial, type Sprite, Vector3 } from 'three';
import { box, boxAt } from '../parts/parts.ts';
import { askQuestion } from '../parts/quiz.ts';
import { pack, text } from '../text/lang.ts';
import type { BlockName } from '../world/blocks.ts';
import type { Game } from '../world/game.ts';
import { FLOOR, LOW, makeIsland, MID } from '../world/land.ts';
import { cityMap, districts, streetSigns } from '../places/streets.ts';
import { garden, town, windows } from '../places/town.ts';
import { Decor } from '../world/decor.ts';
import { floatingSign, Sign } from '../world/signs.ts';
import { AHEAD, Room } from './room.ts';

const t = text.city;
const data = pack.city;
const HOUSES = data.words;
type House = (typeof HOUSES)[number];
/** The words the player brings home, and what the guide says about each. */
const { lost: STORIES, riddle: RIDDLE, streets: STREETS } = pack.props;
const LOST = data.lost.filter((l) => l.w in STORIES);
/** Well below the entrance, so the coloured districts can be seen from there. */
const GROUND = LOW;
/** West end of the island. */
const W = 207;
const LOT = 4;
const X0 = W + 24;
const Z0 = MID - Math.floor((data.lots * LOT) / 2) + 1;
/** A house counts as a neighbour if it is one of the five closest words. */
const CLOSE = 5;
const SIGN_RANGE = 30;
/** The names of the streets lead the way, so they can be read from farther away. */
const STREET_RANGE = 62;
const HINT_AFTER = 45;
/** Houses are low, so that the names of the next streets can be read over the roofs. */
const TALL = 1;
const BEAD = new MeshBasicMaterial({ color: '#b9532f' });

export class City extends Room {
  readonly id = 'city';
  protected readonly lines = ['city.', 'quiz.search.'];
  readonly name = t.name;
  readonly card = text.cards.city;
  override readonly around = 'city';
  readonly from = W - 3;
  readonly to = W + 103;
  readonly spawn = { x: W + 4.5, y: FLOOR, z: MID + 0.5, yaw: AHEAD, pitch: -0.2 };
  readonly bridge = [W + 98, W + 109] as const;
  override readonly bridgeFloor = GROUND;
  protected readonly after = t.done;
  private readonly signs = new Map<string, Sprite>();
  private readonly streets: Sprite[];
  private readonly links = new Group();
  private readonly beacon: Mesh;
  private homeless = LOST.length;
  private tries = 0;
  private searching = 0;

  constructor(game: Game) {
    super(game);
    this.steps = LOST.length + 2;
    this.say = t.take;
    const { grid } = game;
    makeIsland(grid, { x0: W, x1: W + 98, z0: 9, z1: 88, floor: GROUND, ground: 'path', corner: 7, depth: 9, seed: 33, rim: 'cream', under: ['copper', 'slate'] });
    const decor = new Decor(game, this, GROUND);
    this.buildEntrance();
    for (const h of HOUSES) {
      this.addHouse(h);
      if (LOST.some((l) => l.w === h.w)) continue;
      this.raiseHouse(h);
      windows(decor, ...this.corner(h));
    }
    // Gardens on the lots nobody lives on.
    const taken = new Set(HOUSES.map((h) => `${h.x},${h.z}`));
    for (let x = 0; x < data.lots; x++) for (let z = 0; z < data.lots; z++) {
      if (taken.has(`${x},${z}`)) continue;
      garden(decor, X0 + x * LOT, Z0 + z * LOT, (x * 5 + z * 3) % 7);
    }
    const list = districts(data, STREETS);
    this.streets = streetSigns(decor, list, X0, Z0, LOT);
    // On the hedge, to the right of the stairs.
    const map = cityMap(data, list, 3.9, t.map, t.here);
    map.position.set(W + 9.2, FLOOR, MID + 7);
    map.rotation.y = Math.atan2(-1, -0.75);
    grid.fill(W + 8, FLOOR, MID + 7, W + 8, FLOOR + 3, MID + 8, 'barrier');
    game.stage.scene.add(map);
    this.crew = town(decor);
    this.beacon = new Mesh(new CylinderGeometry(0.7, 0.7, 40, 12, 1, true), new MeshBasicMaterial({ color: '#fff3c4', transparent: true, opacity: 0.45, side: DoubleSide, depthWrite: false, fog: false }));
    this.beacon.visible = false;
    game.stage.scene.add(this.links, this.beacon);
  }

  private buildEntrance(): void {
    const { game } = this;
    const { grid } = game;
    // A raised square to see the whole city from, then stairs down into it.
    grid.fill(W, GROUND, 39, W + 9, FLOOR - 1, 57, 'cream');
    for (let x = W; x <= W + 9; x++) for (let z = 39; z <= 57; z++) for (let h = 0; h <= 4; h++) {
      const edge = z === 39 || z === 57 || ((x === W || x === W + 9) && Math.abs(z - MID) > 4);
      if (edge) grid.set(x, FLOOR + h, z, h === 0 ? 'hedge' : 'barrier');
    }
    grid.fill(W, FLOOR, MID - 4, W, FLOOR + 4, MID + 4, 'barrier');
    grid.fill(W, FLOOR, MID - 4, W, FLOOR, MID + 4, 'hedge');
    for (let i = 0; i < FLOOR - GROUND; i++) {
      const x = W + 10 + i;
      grid.fill(x, GROUND, MID - 4, x, FLOOR - 2 - i, MID + 4, 'path');
      for (const z of [MID - 5, MID + 5]) grid.fill(x, GROUND, z, x, FLOOR - 1 - i, z, 'cream');
    }
    const sign = new Sign(4.6, 1.5, t.sign, { back: '#fbf4e6', max: 0.24 });
    sign.rotation.y = -Math.PI / 2 - 0.9;
    sign.position.set(W + 2, FLOOR + 1.9, MID + 7);
    const leg = box(0.2, 1.2, 0.2, '#b48450');
    leg.position.set(W + 2.1, FLOOR + 0.6, MID + 7);
    game.stage.scene.add(sign, leg);

    LOST.forEach((l, i) => {
      // Two beside the stairs, one to the left. The map to the right stays free.
      const x = W + [8.6, 8.6, 7.4][i]!;
      const z = MID + 0.5 + [-3.3, 3.3, -6][i]!;
      const stand = box(1, 1, 1, '#55616f');
      stand.position.set(x, FLOOR + 0.5, z);
      const cube = new Group();
      const body = box(0.62, 0.62, 0.62, '#edc35a', 0.25);
      const label = floatingSign(l.w, 0.42, { back: '#fbf4e6', weight: 700 });
      label.position.y = 0.62;
      cube.add(body, label);
      const home = () => {
        cube.position.set(x, FLOOR + 1.45, z);
        cube.rotation.set(0, 0, 0);
        game.stage.scene.add(cube);
      };
      home();
      game.stage.scene.add(stand);
      let there = true;
      const thing = {
        name: l.w,
        box: boxAt(x, FLOOR, z, 1.1, 2.3, 1.1),
        solid: true,
        hint: () => (there && game.held?.id !== l.w ? t.lift(l.w) : null),
        use: () => {
          game.take({ kind: 'word', id: l.w, name: text.quote(l.w), object: cube, size: 0.22, putBack: () => { home(); if (!this.done) this.say = this.step === 1 ? t.take : t.left(this.homeless); } });
          this.tries = 0;
          this.searching = 0;
          if (this.done) return;
          this.say = t.find(l.w);
          if (!this.explained) void this.tellNow('city.find');
          this.explained = true;
        },
      };
      game.things.add(thing);
      this.settled.set(l.w, () => (there = false));
    });
  }
  private explained = false;
  private readonly settled = new Map<string, () => void>();

  private corner(h: House): [number, number] {
    return [X0 + h.x * LOT, Z0 + h.z * LOT];
  }
  private spot(h: House, up = 0.4): Vector3 {
    const [x, z] = this.corner(h);
    return new Vector3(x + 1, GROUND + TALL + up, z + 1);
  }

  private addHouse(h: House): void {
    const [x, z] = this.corner(h);
    const sign = floatingSign(h.w, 0.62, { back: '#fbf4e6', weight: 700 }, 100);
    // Three heights, so that signs in a row cover each other less.
    sign.position.copy(this.spot(h, 0.42 + ((h.x + h.z * 2) % 3) * 0.4));
    sign.visible = false;
    this.signs.set(h.w, sign);
    this.game.stage.scene.add(sign);
    this.game.things.add({
      name: h.w,
      box: boxAt(x + 1, GROUND, z + 1, 2, TALL + 1.6, 2),
      reach: 18,
      hint: () => {
        const lost = this.lostInHand();
        if (!this.stands(h.w)) return null;
        return lost ? t.ask(lost.w, h.w, lost.like[h.w]!) : t.look(h.w);
      },
      use: () => this.visit(h),
    });
  }

  private readonly standing = new Set<string>();
  private stands(w: string): boolean {
    return this.standing.has(w);
  }

  private raiseHouse(h: House): void {
    const [x, z] = this.corner(h);
    this.game.grid.fill(x, GROUND, z, x + 1, GROUND + TALL - 1, z + 1, `h${h.g % 8}` as BlockName);
    // Nobody should walk over the roofs by accident.
    this.game.grid.fill(x, GROUND + TALL, z, x + 1, GROUND + TALL + 2, z + 1, 'barrier');
    this.standing.add(h.w);
  }

  private lostInHand(): (typeof LOST)[number] | undefined {
    const { held } = this.game;
    return held?.kind === 'word' ? LOST.find((l) => l.w === held.id) : undefined;
  }

  private visit(h: House): void {
    const { game } = this;
    const lost = this.lostInHand();
    if (lost) {
      const home = HOUSES.find((o) => o.w === lost.w)!;
      if (home.near.slice(0, CLOSE).includes(h.w)) void this.settle(home);
      else {
        this.tries++;
        game.sound.no();
        this.game.ui.toast(t.wrong(lost.w, h.w, lost.like[h.w]!));
      }
      return;
    }
    const near = h.near.filter((w) => this.stands(w)).slice(0, 3);
    this.connect(h, near);
    game.sound.tap();
    if (h.w === RIDDLE && this.riddle) void this.solve(near);
    else game.ui.toast(t.near(h.w, near));
  }

  /** The word with two meanings is found. Explain, ask one question, done. */
  private async solve(near: string[]): Promise<void> {
    this.riddle = false;
    this.beacon.visible = false;
    this.game.sound.good();
    this.game.ui.toast(t.appleFound(near), 8);
    await this.tellNow('city.appleFound');
    this.next(this.steps, t.question);
    await askQuestion(this.game, this.id, text.quiz.search);
    this.game.finish(this);
    await this.tell('city.end');
  }
  /** The player is looking for the word with two meanings. */
  private riddle = false;

  protected override async lesson(): Promise<void> {
    if (!this.done) await this.tellNow('city.intro', 'city.streets');
  }

  private async settle(home: House): Promise<void> {
    const { game } = this;
    game.release();
    this.settled.get(home.w)?.();
    this.homeless--;
    this.beacon.visible = false;
    // The house comes down from the sky onto its lot.
    const [x, z] = this.corner(home);
    const tall = TALL;
    const falling = new Mesh(new BoxGeometry(2, tall, 2), box(1, 1, 1, '#edc35a', 0.2).material);
    game.stage.scene.add(falling);
    await game.tween(0.8, (k) => falling.position.set(x + 1, GROUND + tall / 2 + (1 - k) * 16, z + 1), (k) => k * k);
    game.stage.scene.remove(falling);
    this.raiseHouse(home);
    const lit = new Decor(game, this, GROUND);
    windows(lit, ...this.corner(home));
    lit.place();
    game.sound.good();
    const near = home.near.filter((w) => this.stands(w)).slice(0, 3);
    this.connect(home, near);
    game.ui.toast(t.right(home.w, near), 6);
    if (this.done) return;
    const why = this.tellNow(STORIES[home.w]!);
    if (this.homeless > 0) this.next(LOST.length + 1 - this.homeless, t.left(this.homeless));
    else {
      await why;
      this.next(LOST.length + 1, t.apple);
      this.searching = 0;
      this.tries = 0;
      this.riddle = true;
      await this.tell('city.apple');
    }
  }

  /** Glowing lines from a house to its closest words. */
  private connect(from: House, to: string[]): void {
    this.links.traverse((o) => {
      if (o instanceof Mesh) o.geometry.dispose();
    });
    this.links.clear();
    const a = this.spot(from, 1.4);
    for (const w of to) {
      const b = this.spot(HOUSES.find((h) => h.w === w)!, 1.4);
      const mid = a.clone().lerp(b, 0.5).add(new Vector3(0, 1.5 + a.distanceTo(b) * 0.12, 0));
      const pts = Array.from({ length: 25 }, (_, i) => {
        const k = i / 24;
        return a.clone().multiplyScalar((1 - k) ** 2).addScaledVector(mid, 2 * k * (1 - k)).addScaledVector(b, k * k);
      });
      const tube = new Group();
      for (let i = 0; i + 1 < pts.length; i++) {
        const bead = new Mesh(new BoxGeometry(0.14, 0.14, pts[i]!.distanceTo(pts[i + 1]!) * 0.7), BEAD);
        bead.position.copy(pts[i]!).lerp(pts[i + 1]!, 0.5);
        bead.lookAt(pts[i + 1]!);
        tube.add(bead);
      }
      this.links.add(tube);
    }
  }

  override update(dt: number): void {
    const { at } = this.game.player;
    for (const [w, s] of this.signs) {
      s.visible = this.stands(w) && Math.hypot(s.position.x - at.x, s.position.z - at.z) < SIGN_RANGE;
    }
    for (const s of this.streets) s.visible = Math.hypot(s.position.x - at.x, s.position.z - at.z) < STREET_RANGE;
    // After a while, or after three wrong tries, a light shows the way.
    const lost = this.lostInHand();
    const wanted = lost?.w ?? (this.riddle ? RIDDLE : null);
    if (!wanted) {
      this.beacon.visible = false;
      return;
    }
    this.searching += dt;
    if (this.searching > HINT_AFTER || this.tries >= 3) {
      const h = HOUSES.find((o) => o.w === wanted)!;
      const p = this.spot(h);
      this.beacon.position.set(p.x, GROUND + 20, p.z);
      this.beacon.visible = true;
    }
  }
}
