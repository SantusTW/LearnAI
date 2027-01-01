/** All the parts in one machine. The player builds it, feeds it, and lets it write. */
import { Group, type Mesh, type MeshLambertMaterial, Vector3 } from 'three';
import { BOOK_IDS, type BookId } from '../data/books.ts';
import { Inside, type Way } from '../parts/inside.ts';
import { box, boxAt, makeBook } from '../parts/parts.ts';
import { Buttons, throwFromHand } from '../parts/tools.ts';
import { text, type VoiceId } from '../text/lang.ts';
import type { Game } from '../world/game.ts';
import { LOW, makeIsland, MID } from '../world/land.ts';
import { workshop } from '../places/workshop.ts';
import { Decor } from '../world/decor.ts';
import { floatingSign, Sign } from '../world/signs.ts';
import { AHEAD, Room } from './room.ts';

const t = text.build;
type Part = keyof typeof t.parts;
/** The order in which a text goes through the machine. */
export const ORDER: readonly Part[] = ['chopper', 'places', 'spots', 'knobs', 'chances'];
/** The order in which the parts lie around. */
const LYING: readonly Part[] = ['knobs', 'chopper', 'chances', 'spots', 'places'];
const COLORS: Record<Part, string> = { chopper: '#e4eaee', places: '#e6b657', spots: '#ffd766', knobs: '#cf9455', chances: '#d0714f' };
const COVERS: Record<BookId, string> = { farm: '#6d9159', pirate: '#b9532f', space: '#4a5f94', kitchen: '#c99433' };
const FLOOR = LOW;
const W = 447;
const Z = MID + 0.5;
/** Front of the machine. */
const FRONT = W + 24;
const STEP = 4.5;
/** At which part each stage in the window happens. */
const STATION = { chopper: 0, places: 1, spots: 2, knobs: 3, chances: 4 } as const;
const ROUNDS = [10, 40, 80, 150, 250, 300];
/** How daring it picks: from almost always the likeliest word to nearly anything. */
const DARING: Record<Way, number> = { careful: 0.02, write: 0.6, wild: 1.7 };
/** No sentence gets longer than this. */
const LONGEST: Record<Way, number> = { careful: 9, write: 9, wild: 8 };
/** Seconds per stage: the explained word, the second word, and all others. */
const PACE = [1.3, 0.8, 0.28] as const;

export class Build extends Room {
  readonly id = 'build';
  readonly name = t.name;
  readonly card = text.cards.build;
  override readonly around = 'workshop';
  readonly from = W - 3;
  readonly to = W + 51;
  readonly spawn = { x: W + 5, y: FLOOR, z: Z, yaw: AHEAD, pitch: 0.08 };
  readonly bridge = [W + 46, W + 57] as const;
  override readonly bridgeFloor = FLOOR;
  protected readonly lines = ['build.'];
  protected readonly after = t.done;
  private readonly screen: Sign;
  private readonly second: Sign;
  private readonly status: Sign;
  private readonly inside: Inside;
  private turn = 0;
  private readonly glows = new Map<Part, Mesh<never, MeshLambertMaterial>>();
  /** Shows which part is at work. */
  private readonly spark = box(0.3, 0.3, 3, '#ffd766', 1);
  private readonly buttons: Buttons<'learn' | 'write' | 'careful' | 'wild' | 'empty'>;
  private readonly put = new Set<Part>();
  private placed: (() => void) | null = null;
  private books: BookId[] = [];
  private hungry = false;
  private seed = 31;

  constructor(game: Game) {
    super(game);
    this.steps = 4;
    this.say = t.place(0);
    const { grid } = game;
    makeIsland(grid, { x0: W, x1: W + 47, z0: 21, z1: 76, floor: FLOOR, ground: 'plank', corner: 6, depth: 14, seed: 19, rim: 'walnut', under: ['copper', 'slate'] });
    grid.fill(W + 1, FLOOR - 1, MID - 1, W + 22, FLOOR - 1, MID + 1, 'path');
    grid.fill(W + 8, FLOOR - 1, 35, W + 23, FLOOR - 1, 62, 'cream');
    // Around the machine to the last bridge.
    for (const z of [31, 64]) grid.fill(W + 18, FLOOR - 1, z, W + 38, FLOOR - 1, z + 2, 'path');
    for (const x of [W + 18, W + 36]) grid.fill(x, FLOOR - 1, 31, x + 2, FLOOR - 1, 66, 'path');
    grid.fill(W + 36, FLOOR - 1, MID - 1, W + 46, FLOOR - 1, MID + 1, 'path');
    this.crew = workshop(new Decor(game, this, FLOOR));

    // The machine, with five dark places.
    const [z0, z1] = [MID - 12, MID + 12];
    grid.fill(FRONT, FLOOR, z0, FRONT + 5, FLOOR + 13, z1, 'slate');
    grid.fill(FRONT, FLOOR + 14, z0 + 1, FRONT + 5, FLOOR + 14, z1 - 1, 'copper');
    for (const z of [z0, z1]) grid.fill(FRONT, FLOOR, z, FRONT + 5, FLOOR + 13, z, 'copper');
    const flat = (s: Sign, y: number, z = Z, x = FRONT - 0.06) => {
      s.rotation.y = -Math.PI / 2;
      s.position.set(x, FLOOR + y, z);
      game.stage.scene.add(s);
      return s;
    };
    this.status = flat(new Sign(22, 0.7, t.notReady, { color: '#f0c875', max: 0.7 }, 70), 13.35);
    this.screen = flat(new Sign(22, 1.05, t.screen, { back: '#26303a', color: '#fbf4e6', max: 0.62, weight: 600 }, 70), 12.35);
    this.second = flat(new Sign(22, 1.05, '', { back: '#26303a', color: '#fbf4e6', max: 0.62, weight: 600 }, 70), 11.2);
    this.inside = new Inside(game, new Vector3(FRONT - 0.15, FLOOR + 7.95, Z));
    ORDER.forEach((part, i) => {
      const z = this.place(i);
      flat(new Sign(4.2, 1.02, `${i + 1}. ${t.clues[part]}`, { back: '#fbf4e6', max: 0.38, weight: 700 }, 110), 4.5, z);
      const hole = box(0.3, 3, 3.2, '#1d252d');
      hole.position.set(FRONT - 0.05, FLOOR + 2.4, z);
      game.stage.scene.add(hole);
      if (i) {
        const pipe = box(0.5, 0.5, STEP - 3.2, '#cf9455');
        pipe.position.set(FRONT - 0.2, FLOOR + 2.4, z - STEP / 2);
        game.stage.scene.add(pipe);
      }
      game.things.add({
        name: `place ${part}`,
        box: boxAt(FRONT - 0.3, FLOOR + 0.6, z, 1.2, 4.5, 4.2),
        reach: 18,
        hint: () => this.hintAt(part),
        use: () => void this.useAt(part, i),
      });
    });
    this.spark.visible = false;
    this.spark.castShadow = false;
    game.stage.scene.add(this.spark);
    const button = (z: number, label: string, color: string) => ({ x: W + 18, z, label, color });
    this.buttons = new Buttons(game, FLOOR, {
      learn: button(44.5, t.learnButton, '#d0714f'),
      careful: button(41, t.carefulButton, '#4a9c95'),
      write: button(44.5, t.writeButton, '#edc35a'),
      wild: button(52.5, t.wildButton, '#d0714f'),
      empty: button(57, t.emptyButton, '#8b95a1'),
    });
  }
  private place(i: number): number {
    return Z + (i - 2) * STEP;
  }

  // --- the lesson ------------------------------------------------------------

  protected override async lesson(): Promise<void> {
    const { game } = this;
    if (this.done) {
      for (const [i, part] of ORDER.entries()) this.mount(part, this.makePart(part), i);
      this.inside.clear();
      this.showBooks();
      return this.play();
    }
    // 1. Every part in its place.
    LYING.forEach((part, i) => this.layOut(part, i));
    void this.tellNow('build.intro');
    while (this.put.size < ORDER.length) await new Promise<void>((ok) => (this.placed = ok));
    await game.guide.settled();
    game.sound.win();

    // 2. Something to read, then learn.
    this.next(2, t.books);
    this.status.say(t.random);
    void this.tellNow('build.books');
    this.showBooks();
    await this.learn();

    // 3. Write, and see the loop.
    this.next(3, t.write);
    void this.tellNow('build.write');
    await this.buttons.press('write');
    game.guide.hush();
    await this.write('write', true);
    await this.tellNow('build.loop');

    // 4. Careful or wild?
    this.next(4, t.dial);
    void this.tellNow('build.dial');
    const tried = new Set<Way>();
    while (tried.size < 2) {
      const way = (await this.buttons.press('careful', 'wild')) as 'careful' | 'wild';
      game.guide.hush();
      await this.write(way);
      const fresh = !tried.has(way);
      tried.add(way);
      if (fresh) await this.tellNow(`build.${way}`);
    }
    game.finish(this);
    void this.tell('build.end');
    return this.play();
  }

  private async play(): Promise<void> {
    this.step = this.steps;
    if (!this.books.length) {
      this.status.say(t.random);
      await this.learn();
    }
    for (;;) {
      this.hungry = true;
      const what = await this.buttons.press('learn', 'careful', 'write', 'wild', 'empty');
      this.game.guide.hush();
      if (what === 'learn') await this.study();
      else if (what === 'empty') {
        // A book given in this moment would be lost.
        this.hungry = false;
        this.books = [];
        await this.game.brains.call('empty', { brain: 'mine', seed: this.seed++ });
        this.screen.say(t.screen);
        this.second.say('');
        this.inside.clear();
        this.status.say(t.random);
        this.game.sound.no();
      } else await this.write(what);
    }
  }

  // --- the parts ---------------------------------------------------------------

  /** Each part looks a little like the room it comes from. */
  private makePart(part: Part): Group {
    const g = new Group();
    const add = (w: number, h: number, d: number, color: string, x: number, y: number, z: number, glow = 0) => {
      const m = box(w, h, d, color, glow);
      m.position.set(x, y, z);
      g.add(m);
      return m as unknown as Mesh<never, MeshLambertMaterial>;
    };
    add(0.7, 2.3, 2.5, '#55616f', 0.2, 0, 0);
    let light: Mesh<never, MeshLambertMaterial>;
    if (part === 'chopper') {
      light = add(0.3, 1, 1.7, COLORS.chopper, -0.3, 0.25, 0, 0.2);
      add(0.4, 0.3, 1.9, '#b9532f', -0.3, 0.85, 0);
      for (const z of [-0.5, 0.5]) add(0.4, 0.4, 0.75, '#edc35a', -0.3, -0.75, z);
    } else if (part === 'places') {
      light = add(0.3, 0.9, 0.7, COLORS.places, -0.3, -0.3, -0.7, 0.2);
      add(0.3, 1.4, 0.6, '#4e9fb0', -0.3, -0.05, 0.05);
      add(0.3, 0.7, 0.6, '#d97b5a', -0.3, -0.4, 0.75);
    } else if (part === 'spots') {
      light = add(0.3, 0.5, 0.5, COLORS.spots, -0.3, 0.7, 0, 0.7);
      for (const z of [-0.7, 0, 0.7]) {
        const beam = add(0.16, 1.2, 0.16, COLORS.spots, -0.3, -0.15, z * 0.6, 0.5);
        beam.rotation.x = -z * 0.75;
      }
    } else if (part === 'knobs') {
      light = add(0.3, 0.7, 0.7, COLORS.knobs, -0.3, 0.5, -0.55, 0.2);
      for (const [y, z] of [[0.5, 0.55], [-0.5, -0.55], [-0.5, 0.55]]) add(0.3, 0.7, 0.7, COLORS.knobs, -0.3, y!, z!);
      for (const [y, z] of [[0.6, -0.55], [0.5, 0.7], [-0.4, -0.7], [-0.6, 0.55]]) add(0.36, 0.3, 0.12, '#26303a', -0.32, y!, z!);
    } else {
      light = add(0.3, 1.7, 0.4, COLORS.chances, -0.3, -0.05, 0, 0.2);
      for (const [h, z] of [[0.7, -0.85], [1.1, -0.42], [0.5, 0.42], [0.3, 0.85]]) add(0.3, h!, 0.32, '#e0a58c', -0.3, -0.9 + h! / 2, z!);
    }
    g.userData.light = light;
    return g;
  }

  private layOut(part: Part, i: number): void {
    const { game } = this;
    const [x, z] = [W + 11.5 + (i % 2) * 1.6, Z + [-10.5, -6.8, -3.6, 4.4, 8.2][i]!];
    const o = this.makePart(part);
    const label = floatingSign(t.parts[part], 0.62, { back: '#fbf4e6', weight: 700 }, 110);
    label.position.set(x, FLOOR + 2.85, z);
    const home = () => {
      o.position.set(x, FLOOR + 1.2, z);
      o.rotation.set(0, 0, 0);
      o.scale.setScalar(1);
      label.visible = true;
      game.stage.scene.add(o);
    };
    home();
    game.stage.scene.add(label);
    game.things.add({
      name: `part ${part}`,
      box: boxAt(x, FLOOR, z, 1.4, 3.2, 2.6),
      solid: true,
      reach: 11,
      hint: () => (this.put.has(part) || game.held?.id === part ? null : t.lift(t.parts[part])),
      use: () => {
        game.take({ kind: 'part', id: part, name: t.parts[part], object: o, size: 0.11, putBack: home });
        label.visible = false;
      },
    });
    this.lying.set(part, () => {
      for (const thing of game.things) if (thing.name === `part ${part}`) game.things.delete(thing);
      label.removeFromParent();
    });
  }
  private readonly lying = new Map<Part, () => void>();

  private hintAt(part: Part): string | null {
    const { held } = this.game;
    if (held?.kind === 'part' && !this.put.has(part)) return t.put(held.name);
    if (part === 'knobs' && this.hungry && held?.kind === 'book') return this.books.includes(held.id as BookId) ? t.already : t.feed;
    return null;
  }

  private async useAt(place: Part, i: number): Promise<void> {
    const { game } = this;
    const { held } = game;
    const to = new Vector3(FRONT - 0.3, FLOOR + 2.4, this.place(i));
    if (held?.kind === 'part' && !this.put.has(place)) {
      if (held.id !== place) {
        game.sound.no();
        game.ui.toast(t.wrong(held.name, lower(t.clues[place])), 7);
        return;
      }
      this.put.add(place);
      const item = await throwFromHand(game, to);
      this.lying.get(place)?.();
      this.mount(place, item!.object as Group, i);
      game.sound.clang();
      this.say = t.place(this.put.size);
      void this.tellNow(`build.${place}` as VoiceId);
      this.placed?.();
    } else if (place === 'knobs' && this.hungry && held?.kind === 'book') {
      const id = held.id as BookId;
      if (this.books.includes(id)) return;
      this.books.push(id);
      const item = await throwFromHand(game, to);
      game.sound.swallow();
      await game.brains.call('give', { brain: 'mine', book: id });
      this.status.say(t.stack(this.names()));
      await game.wait(0.4);
      item?.putBack();
    }
  }
  private mount(part: Part, o: Group, i: number): void {
    this.put.add(part);
    o.position.set(FRONT - 0.45, FLOOR + 2.4, this.place(i));
    o.rotation.set(0, 0, 0);
    o.scale.setScalar(1);
    this.glows.set(part, o.userData.light as Mesh<never, MeshLambertMaterial>);
    this.game.stage.scene.add(o);
    this.game.stage.shadowsChanged();
  }
  private names(): string {
    return this.books.map((b) => text.feed.books[b]).join(', ');
  }

  private showBooks(): void {
    const { game } = this;
    this.hungry = true;
    BOOK_IDS.forEach((id, i) => {
      const [x, z] = [W + 12.5, Z + [-10.5, -7.5, 6.5, 9.5][i]!];
      const stand = box(1.1, 1, 1.1, '#b48450');
      stand.position.set(x, FLOOR + 0.5, z);
      const book = makeBook(COVERS[id], text.feed.books[id]);
      const home = () => {
        book.position.set(x, FLOOR + 1.5, z);
        book.rotation.set(0, 0, 0);
        book.scale.setScalar(1);
        game.stage.scene.add(book);
      };
      home();
      const name = floatingSign(text.feed.books[id], 0.5, { back: '#fbf4e6' });
      name.position.set(x, FLOOR + 2.5, z);
      game.stage.scene.add(stand, name);
      game.things.add({
        name: `book ${id}`,
        box: boxAt(x, FLOOR, z, 1.1, 2.1, 1.1),
        solid: true,
        reach: 9,
        hint: () => (this.hungry && !this.books.includes(id) && game.held?.id !== id ? text.feed.take(text.feed.books[id]) : null),
        use: () => game.take({ kind: 'book', id, name: text.feed.books[id], object: book, size: 0.26, putBack: home }),
      });
    });
  }

  // --- learning and writing ------------------------------------------------------

  /** Until the player has given it a book and pressed "Learn". */
  private async learn(): Promise<void> {
    this.hungry = true;
    for (;;) {
      await this.buttons.press('learn');
      if (this.books.length) break;
      this.game.sound.no();
      this.game.ui.toast(t.noBook);
    }
    this.game.guide.hush();
    await this.study();
  }
  private async study(): Promise<void> {
    const { game } = this;
    if (!this.books.length) {
      game.sound.no();
      game.ui.toast(t.noBook);
      return;
    }
    this.hungry = false;
    game.dropHeld();
    const was = this.say;
    if (!this.done) this.say = t.learning;
    void this.tellNow('build.learn');
    let right = 0;
    // More books need more practice.
    for (const steps of ROUNDS) {
      const ticks = (async () => {
        for (let i = 0; i < 7; i++) {
          game.sound.tick(right / 100);
          this.glow('knobs', i % 2 ? 1 : 0.2);
          await game.wait(0.14);
        }
      })();
      await Promise.all([game.brains.call('study', { brain: 'mine', steps: steps * (this.books.length > 1 ? 2 : 1) }), ticks]);
      right = await game.brains.call('score', { brain: 'mine' });
      this.status.say(t.knows(this.names(), right));
      this.screen.say(await game.brains.call('say', { brain: 'mine', text: t.starts[this.books.at(-1)!], count: 9, boldness: 0.6 }));
    }
    this.glow('knobs', 0.2);
    await game.guide.settled();
    this.say = was;
    this.hungry = true;
  }
  private glow(part: Part, strong: number): void {
    const m = this.glows.get(part)?.material;
    if (!m) return;
    m.emissive.set(strong > 0.5 ? '#ffd766' : COLORS[part]);
    m.emissiveIntensity = strong;
  }

  /** One sentence, or two with the same beginning, so that they can be compared. */
  private async write(way: Way, explained = false): Promise<void> {
    this.hungry = false;
    this.game.dropHeld();
    this.screen.say(' ');
    this.second.say(' ');
    // Every book gets its turn.
    const start = t.starts[this.books[this.turn++ % this.books.length]!];
    await this.sentence(this.screen, start, way, explained);
    if (way !== 'write') await this.sentence(this.second, start, way, false);
    this.inside.clear();
    this.hungry = true;
  }
  /** Every new piece goes once through all five parts. */
  private async sentence(where: Sign, start: string, way: Way, explained: boolean): Promise<void> {
    const { game, spark } = this;
    let words = start;
    let added = 0;
    const show = (more: string) => where.say(big(words) + more, { accent: { words: added + (more ? 1 : 0), color: '#f0c875' } });
    show(' …');
    spark.visible = true;
    while (added < LONGEST[way]) {
      const look = await game.brains.call('look', { brain: 'mine', text: words, boldness: DARING[way] });
      const pace = PACE[way === 'write' ? Math.min(2, added + (explained ? 0 : 1)) : 2]!;
      await this.inside.play(look, way, pace, (stage) => {
        const i = STATION[stage];
        const z = this.place(i);
        const from = i ? this.place(i - 1) : z;
        for (const [n, part] of ORDER.entries()) this.glow(part, n === i ? 1 : 0.2);
        void game.tween(Math.min(0.35, pace), (k) => spark.position.set(FRONT - 0.35, FLOOR + 5.16, from + (z - from) * k));
        if (explained && added === 0) return this.tellNow(`build.see.${stage}`);
      });
      if (look.text === null) break;
      const piece = look.text.slice(words.length).trim();
      words = look.text;
      // Punctuation belongs to the word before it.
      if (/\p{L}/u.test(piece)) added++;
      const over = /[.!?]$/.test(words);
      show(over ? '' : ' …');
      const length = await game.sound.machineSays(piece);
      await game.wait(Math.max(pace * 0.6, length * 0.7));
      if (over) break;
    }
    for (const part of ORDER) this.glow(part, 0.2);
    spark.visible = false;
    show('');
    await game.wait(0.5);
  }
}
const big = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
/** Only the first letter: German nouns keep their capitals. */
const lower = (s: string) => s.charAt(0).toLowerCase() + s.slice(1);
