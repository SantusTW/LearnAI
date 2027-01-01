import { CylinderGeometry, Group, Mesh, MeshLambertMaterial } from 'three';
import { KNOBS } from '../ai/brain.ts';
import { BOOK_IDS, linesOf, storiesOf, type BookId } from '../data/books.ts';
import { box, boxAt, makeBook, PushButton } from '../parts/parts.ts';
import { askQuestion } from '../parts/quiz.ts';
import { text } from '../text/en.ts';
import type { Place } from '../ui/sound.ts';
import { Boxes } from '../world/boxes.ts';
import type { Game, Item } from '../world/game.ts';
import { FLOOR, makeIsland, MID } from '../world/land.ts';
import { armchair, bookPile, bookshelf, hangingLamp, ladder, table } from '../world/props.ts';
import { floatingSign, Sign } from '../world/signs.ts';
import { Crew } from '../world/workers.ts';
import { AHEAD, Room } from './room.ts';

const t = text.feed;
const COVERS: Record<BookId, string> = { farm: '#6d9159', pirate: '#b9532f', space: '#4a5f94', kitchen: '#c99433' };
/** Learning steps per round. Short rounds first, because that is where it changes most. */
const ROUNDS = [4, 6, 10, 20, 30, 50, 80, 120, 180, 250];
/** Guesses in one learning step. */
const BATCH = 32;
const LAMPS = 10;
const SLOW_GUESSES = 3;
const COVERED = '▆▆▆▆';
/** The front of the machine. */
const FRONT = 90;
/** The lines on which the shelves stand. */
const LEFT = 30;
const RIGHT = 66;

type ButtonName = 'talk' | 'ask' | 'guess' | 'fast' | 'empty';

export class Feed extends Room {
  readonly id = 'feed';
  protected readonly lines = ['feed.', 'quiz.inside.'];
  readonly name = t.name;
  readonly card = text.cards.feed;
  readonly from = 62;
  readonly to = 104;
  readonly spawn = { x: 72, y: FLOOR, z: MID + 0.5, yaw: AHEAD, pitch: 0.1 };
  readonly bridge = [100, 109] as const;
  protected readonly after = t.done;
  override readonly around: Place = 'library';
  private readonly crew: Crew;
  private readonly screen: Sign;
  private readonly status: Sign;
  private readonly count: Sign;
  private readonly lamps: Mesh<never, MeshLambertMaterial>[] = [];
  private readonly knobs: Group[] = [];
  private readonly mouth = new Group();
  private readonly buttons: Record<ButtonName, PushButton>;
  private readonly waiting = new Map<ButtonName, () => void>();
  private fed: ((book: BookId) => void) | null = null;
  private read: BookId[] = [];
  private busy = false;
  private hungry = false;
  private seed = 11;

  constructor(game: Game) {
    super(game);
    this.steps = 6;
    this.say = t.talk;
    const { grid } = game;
    makeIsland(grid, { x0: 66, x1: 101, z0: 28, z1: 68, floor: FLOOR, ground: 'parquet', corner: 6, depth: 12, seed: 21, rim: 'walnut', under: ['copper', 'slate'] });
    grid.fill(67, FLOOR - 1, MID - 1, 88, FLOOR - 1, MID + 1, 'carpet');
    grid.fill(83, FLOOR - 1, 39, 97, FLOOR - 1, 57, 'cream');
    this.buildMachine();
    this.crew = this.furnish();

    const flat = (s: Sign, y: number, z: number) => {
      s.rotation.y = -Math.PI / 2;
      s.position.set(FRONT - 0.06, FLOOR + y, z);
      game.stage.scene.add(s);
      return s;
    };
    this.screen = flat(new Sign(10, 3.4, t.screenEmpty, { back: '#26303a', color: '#f5e6bf', max: 0.19, weight: 600 }, 110), 6.05, MID + 0.5);
    this.status = flat(new Sign(10, 0.85, t.screenEmpty, { color: '#fbf4e6', max: 0.62 }), 3.8, MID + 0.5);
    flat(new Sign(2.3, 0.5, t.right, { color: '#fbf4e6', max: 0.75 }), 7.55, MID + 7.3);
    this.count = flat(new Sign(2.3, 0.62, '', { color: '#f0c875', max: 0.8, weight: 700 }), 7, MID + 7.3);
    for (let i = 0; i < LAMPS; i++) {
      const lamp = box(0.5, 0.5, 1.1, '#39454f') as unknown as Mesh<never, MeshLambertMaterial>;
      lamp.position.set(FRONT - 0.2, FLOOR + 0.8 + i * 0.6, MID + 7.3);
      this.lamps.push(lamp);
      game.stage.scene.add(lamp);
    }
    this.showRight(null);
    this.buildKnobs();

    const press = (name: ButtonName) => () => this.waiting.get(name)?.();
    this.buttons = {
      talk: new PushButton(game, 86, FLOOR, 43.5, t.talkButton, '#4a9c95', press('talk')),
      ask: new PushButton(game, 86, FLOOR, 53.5, t.askButton, '#edc35a', press('ask')),
      guess: new PushButton(game, 86, FLOOR, 43.5, t.guessButton, '#d0714f', press('guess')),
      fast: new PushButton(game, 86, FLOOR, 43.5, t.fastButton, '#d0714f', press('fast')),
      empty: new PushButton(game, 86, FLOOR, 56.2, t.emptyButton, '#8b95a1', press('empty')),
    };
    // Only what can be used right now is visible.
    for (const b of Object.values(this.buttons)) b.show(false);
    this.buildMouth();
    this.buildShelf();
  }

  // --- the lesson --------------------------------------------------------------

  protected override async lesson(): Promise<void> {
    const { game } = this;
    const brain = 'fresh' as const;
    if (this.done) return this.play();

    await this.turnKnobs(await game.brains.call('knobs', { brain }));

    // 1. Never read anything.
    void this.tellNow('feed.intro');
    await this.press('talk');
    game.guide.hush();
    await this.speakAloud(await this.speech('', 9));

    // 2. A book.
    this.next(2, t.carry);
    void this.tellNow('feed.babble');
    const book = await this.nextBook();

    // 3. Three guesses in slow motion.
    this.next(3, t.guess);
    this.status.say(t.slow);
    const lines = linesOf(book, SLOW_GUESSES);
    void this.tellNow('feed.slow');
    for (const [i, { start, word }] of lines.entries()) {
      this.screen.say(`${upper(start)} ${COVERED}`);
      await this.press('guess');
      game.guide.hush();
      const r = await game.brains.call('tryLine', { brain, start, word });
      this.screen.say(`${upper(start)} ${r.guess}?`, { accent: { words: 1, color: '#f0a184' } });
      await game.wait(Math.max(0.7, await game.sound.machineSays(r.guess)));
      game.sound.no();
      if (i === 0) void this.tellNow('feed.wrong');
      await game.wait(1.1);
      // The cover comes off, the knobs turn, the chance goes up.
      this.screen.say(`${upper(start)} ${word}`, { accent: { words: 1, color: '#b9e08f' } });
      await game.wait(0.9);
      void this.turnKnobs(r.knobs);
      this.status.say(t.chance(word, tiny(r.before), tiny(r.after)));
      await game.wait(1.4);
      if (i === 0) await game.guide.settled();
    }

    // 4. The same, thousands of times.
    this.next(4, t.fast);
    void this.tellNow('feed.more');
    await this.press('fast');
    void this.tellNow('feed.run');
    this.say = t.learning;
    await this.study(SLOW_GUESSES);
    await game.guide.settled();
    await this.speakAloud(await this.speech('', 16));
    await this.tellNow('feed.learned');

    // 5. What is inside now?
    this.next(5, t.question);
    await askQuestion(game, this.id, text.quiz.inside);

    // 6. What does it do when it does not know?
    this.next(6, t.predict);
    const answer = await askQuestion(game, this.id, text.quiz.predict);
    const question = this.unknown(book);
    this.say = t.ask(question);
    void this.tellNow('feed.check');
    await this.press('ask');
    game.guide.hush();
    const said = await this.askFor(question);
    game.ui.toast(answer === MADE_UP ? t.predicted : t.surprised, 7);
    this.say = t.asked(said);
    await this.tellNow('feed.madeUp');
    game.finish(this);
    void this.tell('feed.end');
    return this.play();
  }

  /** After the lesson: any book, any order, always at full speed. */
  private async play(): Promise<void> {
    const { game } = this;
    this.step = this.steps;
    for (;;) {
      const what = await Promise.race([this.press('talk'), this.press('empty'), this.press('ask'), this.nextBook()]);
      this.busy = true;
      if (what === 'talk') await this.speakAloud(await this.speech('', this.read.length ? 16 : 9));
      else if (what === 'ask') await this.askFor(this.unknown(this.read[0] ?? 'pirate'));
      else if (what === 'empty') {
        await game.brains.call('empty', { brain: 'fresh', seed: this.seed++ });
        this.read = [];
        this.showRight(null);
        this.status.say(t.screenEmpty);
        this.screen.say(t.screenEmpty);
        void this.turnKnobs(await game.brains.call('knobs', { brain: 'fresh' }));
      } else await this.study(0);
      this.busy = false;
    }
  }

  // --- its parts ---------------------------------------------------------------

  /** Shows a button and waits until it is pressed. Several can wait at once. */
  private press(name: ButtonName): Promise<ButtonName> {
    this.buttons[name].show(true);
    return new Promise((ok) => this.waiting.set(name, () => {
      this.stopWaiting();
      ok(name);
    }));
  }
  private stopWaiting(): void {
    this.waiting.clear();
    for (const b of Object.values(this.buttons)) b.show(false);
    this.fed = null;
    this.hungry = false;
  }

  private nextBook(): Promise<BookId> {
    this.hungry = true;
    return new Promise((ok) => {
      this.fed = (book) => {
        this.stopWaiting();
        void this.swallow(book).then(() => ok(book));
      };
    });
  }

  /** The book flies into the mouth. */
  private async swallow(book: BookId): Promise<void> {
    const { game } = this;
    game.guide.hush();
    const item = game.release() as Item;
    const o = item.object;
    this.mouth.add(o);
    await game.tween(0.6, (k) => {
      o.position.set(-3.4 + k * 4, 0.9 * (1 - k), 0);
      o.rotation.set(0, 0, -k * 2);
      o.scale.setScalar(1 - 0.75 * k);
    });
    this.mouth.remove(o);
    o.scale.setScalar(1);
    game.sound.swallow();
    this.read.push(book);
    await game.brains.call('give', { brain: 'fresh', book });
    await game.wait(0.5);
    item.putBack();
  }

  private async study(already: number): Promise<void> {
    const { game } = this;
    const brain = 'fresh' as const;
    let guesses = already;
    for (const steps of ROUNDS) {
      const [score] = await Promise.all([
        game.brains.call('study', { brain, steps }).then(() => game.brains.call('score', { brain })),
        this.ticking(1.15),
      ]);
      guesses += steps * BATCH;
      this.showRight(score);
      this.status.say(t.guesses(guesses));
      void this.turnKnobs(await game.brains.call('knobs', { brain }));
      this.screen.say(await this.speech('', 14));
    }
    this.status.say(t.hasRead(this.read.map((b) => t.books[b]).join(', ')));
  }
  private async ticking(seconds: number): Promise<void> {
    for (let i = 0; i < 9; i++) {
      this.game.sound.tick(this.rightNow / 100);
      await this.game.wait(seconds / 9);
    }
  }

  private speech(start: string, count: number): Promise<string> {
    return this.game.brains.call('say', { brain: 'fresh', text: start, count, boldness: this.read.length ? 0.6 : 1 });
  }
  /** Word by word, on the screen and as sound. */
  private async speakAloud(said: string): Promise<void> {
    this.busy = true;
    const words = said.split(' ');
    for (let i = 1; i <= words.length; i++) {
      this.screen.say(words.slice(0, i).join(' '), { accent: { words: 1, color: '#f0c875' } });
      await this.game.wait((await this.game.sound.machineSays(words[i - 1]!)) + 0.07);
    }
    this.screen.say(said);
    await this.game.wait(0.6);
    this.busy = false;
  }
  /** Something that is in none of the pages it has read. */
  private unknown(book: BookId): string {
    return book === 'pirate' ? t.questions.space : t.questions.pirate;
  }
  private async askFor(question: string): Promise<string> {
    const said = (await this.speech(question, 10)).replace(/([.!?]).*$/, '$1');
    this.status.say(t.askedFor(upper(question)));
    await this.speakAloud(said);
    return said;
  }

  // --- what it looks like --------------------------------------------------------

  private rightNow = 0;
  private showRight(score: number | null): void {
    this.rightNow = score ?? 0;
    this.count.say(score === null ? '–' : t.of100(score));
    this.lamps.forEach((l, i) => {
      const on = this.rightNow >= (i + 1) * 10 - 5;
      l.material.color.set(on ? '#a9d67a' : '#39454f');
      l.material.emissive.set(on ? '#a9d67a' : '#000000');
      l.material.emissiveIntensity = on ? 0.45 : 0;
    });
  }

  private buildKnobs(): void {
    for (let i = 0; i < KNOBS; i++) {
      const g = new Group();
      const disc = new Mesh(new CylinderGeometry(0.42, 0.46, 0.24, 20), new MeshLambertMaterial({ color: '#cf9455' }));
      disc.rotation.z = Math.PI / 2;
      const mark = box(0.08, 0.36, 0.1, '#26303a');
      mark.position.set(-0.13, 0.19, 0);
      g.add(disc, mark);
      // Two rows of two on each side of the mouth.
      const side = i < KNOBS / 2 ? -1 : 1;
      g.position.set(FRONT - 0.13, FLOOR + 1 + (i % 2) * 1.15, MID + 0.5 + side * (3.5 + (Math.floor(i / 2) % 2) * 1.2));
      this.knobs.push(g);
      this.game.stage.scene.add(g);
    }
    const note = new Sign(2.8, 0.4, t.knobs, { color: '#fbf4e6', max: 0.7 });
    note.rotation.y = -Math.PI / 2;
    note.position.set(FRONT - 0.05, FLOOR + 3.0, MID - 3.6);
    this.game.stage.scene.add(note);
  }
  /** Each knob shows one real setting of the model, and turns when that setting changes. */
  private async turnKnobs(values: number[]): Promise<void> {
    const was = this.settings;
    this.settings = values;
    if (!was) return;
    // A single guess changes the settings by tiny amounts. Made larger so that it can be seen.
    const zoom = this.rightNow === 0 ? 120 : 9;
    const from = this.knobs.map((k) => k.rotation.x);
    this.game.sound.knob(0);
    this.game.sound.knob(3);
    await this.game.tween(0.7, (k) => this.knobs.forEach((g, i) => (g.rotation.x = from[i]! + (values[i]! - was[i]!) * zoom * k)));
  }
  private settings: number[] | null = null;

  /** A library, because this is the room about reading. All of it stays away from what the player has to do. */
  private furnish(): Crew {
    const { game } = this;
    const { grid } = game;
    const { scene } = game.stage;
    const boxes = new Boxes();
    const glow = new Boxes();
    // Shelves along both sides, with windows between them that look out into the hall.
    [[71, 77], [81, 87], [91, 97]].forEach(([from, to], i) => {
      bookshelf(grid, boxes, { along: 'x', from: from!, to: to!, at: LEFT, side: 1, floor: FLOOR, rows: 7, seed: 40 + i });
      bookshelf(grid, boxes, { along: 'x', from: from!, to: to!, at: RIGHT, side: -1, floor: FLOOR, rows: 7, seed: 50 + i });
    });
    for (const z of [LEFT, RIGHT]) for (const x of [78, 88]) {
      grid.fill(x, FLOOR, z, x + 2, FLOOR + 8, z, 'barrier');
      grid.fill(x, FLOOR, z, x + 2, FLOOR, z, 'walnut');
      grid.fill(x, FLOOR + 7, z, x + 2, FLOOR + 7, z, 'copper');
    }
    for (const [from, to, seed] of [[34, 43, 61], [54, 62, 62]] as const) bookshelf(grid, boxes, { along: 'z', from, to, at: 99, side: -1, floor: FLOOR, rows: 5, seed });
    ladder(boxes, 74.5, LEFT + 2.75, -1, FLOOR, 8);
    ladder(boxes, 85.5, RIGHT - 1.75, 1, FLOOR, 8);
    ladder(boxes, 94.5, LEFT + 2.75, -1, FLOOR, 8);
    for (const x of [76, 92]) for (const z of [36.5, 60.5]) hangingLamp(boxes, glow, x, FLOOR + 9, z, 94);

    // Left of the entrance somebody puts stamps into new books, on the right is a corner for reading.
    table(grid, boxes, glow, 72, FLOOR, 38, 3, 1.1, 1.2);
    bookPile(boxes, 70.9, FLOOR + 0.9, 38, 5, 3);
    armchair(grid, scene, 72.5, FLOOR, 59.5, 2.5, '#4a9c95');
    table(grid, boxes, glow, 74.5, FLOOR, 60.5, 0.9, 0.9, 0);
    for (const [x, z, n] of [[70.6, 60.9, 7], [71.3, 62.2, 4], [82.6, 34.6, 6], [89.4, 62.7, 8], [96.4, 33.4, 5]] as const) bookPile(boxes, x, FLOOR, z, n, Math.round(x * 7));
    scene.add(boxes.build(), glow.build(game.hall.glowing()));

    return new Crew(game, this, FLOOR, [
      // Brings books to the shelves and climbs up with each of them.
      { color: '#4a9c95', way: [
        { x: 79.5, z: 35.2, wait: 2.5, face: [79.5, 30], load: 'book' }, { x: 74.5, z: 34.6 }, { x: 74.5, z: LEFT + 3.1, face: [74.5, 30], wait: 0.3 },
        { x: 74.5, z: LEFT + 2.72, y: 5.2, face: [74.5, 30], wait: 3.5, doing: 'sort' }, { x: 74.5, z: LEFT + 3.1, face: [74.5, 30], load: null, wait: 0.3 }, { x: 76, z: 34.8 },
      ] },
      // Pushes a cart full of books along the left shelves.
      { color: '#d0714f', speed: 0.9, way: [{ x: 84, z: 36.4, wait: 4, face: [84, 30], load: 'cart' }, { x: 94, z: 36.4, wait: 5, face: [94, 30] }, { x: 89, z: 34.4, wait: 3 }] },
      { color: '#edc35a', sits: true, way: [{ x: 72.5, z: 59.45, y: 0.16, face: [75, 56], wait: Infinity, doing: 'read' }] },
      { color: '#6c86b8', way: [{ x: 72, z: 36.8, face: [72, 42], wait: Infinity, doing: 'stamp' }] },
      // Sweeps the floor on the right.
      { color: '#8aa95c', speed: 0.8, way: [{ x: 78, z: 62.4, wait: 1.5, load: 'broom' }, { x: 84, z: 61.2 }, { x: 93, z: 62.4, wait: 1.5 }, { x: 86, z: 60.4 }] },
    ]);
  }

  private buildMachine(): void {
    const { grid } = this.game;
    const [z0, z1] = [MID - 7, MID + 8];
    grid.fill(90, FLOOR, z0, 95, FLOOR + 7, z1, 'slate');
    grid.fill(90, FLOOR + 8, z0 + 1, 95, FLOOR + 8, z1 - 1, 'copper');
    grid.fill(92, FLOOR + 9, z0 + 3, 93, FLOOR + 11, z0 + 4, 'copper');
    grid.fill(92, FLOOR + 9, z1 - 4, 93, FLOOR + 10, z1 - 3, 'copper');
    for (const z of [z0, z1]) grid.fill(90, FLOOR, z, 95, FLOOR + 7, z, 'copper');
    // The mouth: a dark opening with copper lips.
    grid.fill(89, FLOOR, MID - 2, 89, FLOOR + 2, MID + 2, 'copper');
    grid.fill(89, FLOOR + 1, MID - 1, 90, FLOOR + 1, MID + 1, null);
    grid.fill(91, FLOOR + 1, MID - 1, 91, FLOOR + 1, MID + 1, 'ink');
  }

  private buildMouth(): void {
    const { game } = this;
    this.mouth.position.set(89.6, FLOOR + 1.5, MID + 0.5);
    game.stage.scene.add(this.mouth);
    game.things.add({
      name: 'mouth',
      box: boxAt(89.5, FLOOR, MID + 0.5, 1.2, 3, 5),
      reach: 9,
      hint: () => (!this.hungry || this.busy ? null : game.held?.kind === 'book' ? t.mouth : t.mouthEmpty),
      use: () => {
        if (!this.hungry || this.busy || game.held?.kind !== 'book') return;
        const book = game.held.id as BookId;
        if (this.read.includes(book)) game.ui.toast(t.already);
        else this.fed?.(book);
      },
    });
  }

  private buildShelf(): void {
    const { game } = this;
    BOOK_IDS.forEach((id, i) => {
      const x = 77;
      const z = [41.5, 44.5, 52.5, 55.5][i]!;
      game.grid.set(x, FLOOR, Math.floor(z), 'cream');
      const book = makeBook(COVERS[id], t.books[id]);
      const home = () => {
        book.position.set(x + 0.5, FLOOR + 1.5, z);
        book.rotation.set(0, 0, 0);
        game.stage.scene.add(book);
        game.stage.shadowsChanged();
      };
      home();
      const name = floatingSign(t.books[id], 0.42, { back: '#fbf4e6' });
      name.position.set(x + 0.5, FLOOR + 2.4, z);
      game.stage.scene.add(name);
      game.things.add({
        name: id,
        box: boxAt(x + 0.5, FLOOR + 1, z, 0.7, 1, 1),
        hint: () => (game.held?.id === id || !this.hungry || this.busy ? null : t.take(t.books[id])),
        use: () => {
          if (!this.hungry || this.busy) return;
          game.take({
            kind: 'book', id, name: t.books[id], object: book, size: 0.26, putBack: home,
            read: () => ({ name: t.books[id], lines: storiesOf(id).slice(0, 6).map((s) => s.map(upper).join(' ')) }),
          });
        },
      });
    });
  }

  /** For the tests. */
  get robots(): Crew {
    return this.crew;
  }
  get state(): { read: readonly BookId[]; busy: boolean; step: number; right: number } {
    return { read: this.read, busy: this.busy, step: this.step, right: this.rightNow };
  }
}

/** Which of the three predictions comes true. */
const MADE_UP = 2;
const upper = (s: string) => s[0]!.toUpperCase() + s.slice(1);
const tiny = (chance: number) => (chance * 100).toFixed(2) + '%';
