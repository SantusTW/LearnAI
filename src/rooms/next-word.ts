import { pretty } from '../ai/chopper.ts';
import { PushButton, WordPillar } from '../parts/parts.ts';
import { askQuestion } from '../parts/quiz.ts';
import { text } from '../text/lang.ts';
import type { Game } from '../world/game.ts';
import { printShop } from '../places/printshop.ts';
import { Decor } from '../world/decor.ts';
import { FLOOR, makeIsland, MID } from '../world/land.ts';
import { Sign } from '../world/signs.ts';
import { AHEAD, Room } from './room.ts';

const t = text.nextWord;
/** In the first sentence the player guesses this many words before the pillars rise. */
const GUESSES = 3;
const LONGEST = 12;
/** A pillar below this counts as a strange word. */
const STRANGE = 0.1;
const isEnd = (piece: string) => /[.!?]$/.test(piece);

interface Offer {
  piece: string;
  chance: number;
}

export class NextWord extends Room {
  readonly id = 'nextWord';
  protected readonly lines = ['word.', 'quiz.twice.'];
  readonly name = t.name;
  readonly card = text.cards.nextWord;
  override readonly around = 'print';
  readonly from = 27;
  readonly to = 62;
  readonly spawn = { x: 36, y: FLOOR, z: MID + 0.5, yaw: AHEAD, pitch: 0.12 };
  readonly bridge = [58, 67] as const;
  protected readonly after = t.done;
  private readonly pillars: WordPillar[];
  private readonly board: Sign;
  private readonly strip: Sign;
  private readonly auto: PushButton;
  private readonly ready: Promise<void>;
  private modelLoaded = () => {};
  private offers: Offer[] = [];
  private sentence = t.start;
  private words = 0;
  private busy = true;
  private picked: ((i: number) => void) | null = null;

  constructor(game: Game) {
    super(game);
    this.steps = 6;
    this.say = t.guess;
    this.ready = new Promise((ok) => (this.modelLoaded = ok));
    const { grid } = game;
    makeIsland(grid, { x0: 30, x1: 59, z0: 29, z1: 67, floor: FLOOR, ground: 'concrete', corner: 6, depth: 11, seed: 8, rim: 'slate', under: ['copper', 'slate'] });
    grid.fill(32, FLOOR - 1, MID - 1, 58, FLOOR - 1, MID + 1, 'path');
    // Stage in front of the pillars, and the frame that carries the sentence.
    for (let x = 43; x <= 53; x++) for (let z = 38; z <= 58; z++) if ((x - 42) ** 2 / 121 + (z - MID) ** 2 / 118 <= 1) grid.set(x, FLOOR - 1, z, 'cream');
    for (const z of [38, 57]) grid.fill(55, FLOOR, z, 56, FLOOR + 5, z + 1, 'teal');
    grid.fill(55, FLOOR + 6, 38, 56, FLOOR + 10, 58, 'teal');
    this.crew = printShop(new Decor(game, this, FLOOR));

    this.board = new Sign(19, 3, '', { back: '#fbf4e6', max: 0.42, weight: 700 }, 96);
    this.strip = new Sign(19, 1, '', { color: '#fbf4e6', max: 0.62 }, 80);
    this.board.position.set(54.94, FLOOR + 7.85, MID + 0.5);
    this.strip.position.set(54.94, FLOOR + 10, MID + 0.5);
    for (const s of [this.board, this.strip]) {
      s.rotation.y = -Math.PI / 2;
      game.stage.scene.add(s);
    }
    this.board.say(pretty(this.sentence) + ' …');

    this.pillars = [-2, -1, 0, 1, 2].map((i, n) => new WordPillar(game, 51 - Math.abs(i) * 0.9, FLOOR, MID + 0.5 + i * 3.4,
      () => this.picked?.(n), (p) => (this.busy || p.word === '' ? null : t.pick(p.thing.name))));
    this.auto = new PushButton(game, 43.5, FLOOR, 41.5, t.autoButton, '#d0714f', () => {
      this.wasPressed = true;
      this.pressed?.();
    });
    this.auto.show(false);
  }
  private pressed: (() => void) | null = null;
  private wasPressed = false;
  /** Resolves when the button is pressed. A press that came a moment too early counts as well. */
  private autoPressed(): Promise<void> {
    return new Promise((ok) => {
      this.pressed = () => {
        this.pressed = null;
        this.wasPressed = false;
        ok();
      };
      if (this.wasPressed) this.pressed();
    });
  }

  /** Called once the ready-trained machine is loaded. */
  loaded(): void {
    this.modelLoaded();
  }
  /** For the tests. */
  get state(): { sentence: string; busy: boolean; step: number; words: string[]; chances: number[] } {
    return { sentence: this.sentence, busy: this.busy, step: this.step, words: this.pillars.map((p) => p.thing.name), chances: this.offers.map((o) => o.chance) };
  }

  // --- the lesson ------------------------------------------------------------

  protected override async lesson(): Promise<void> {
    await this.ready;
    if (this.done) return this.play();

    // 1. The player is the AI.
    void this.tellNow('word.intro', 'word.task');
    this.begin(t.start);
    for (let n = 0; !isEnd(this.sentence); n++) {
      const guess = n < GUESSES;
      await this.offer(await this.fromModel(), !guess);
      const i = await this.pick();
      if (guess) {
        await this.rise();
        const best = this.offers.reduce((b, o, k) => (o.chance > this.offers[b]!.chance ? k : b), 0);
        this.game.ui.toast(t.guessed(this.pillars[i]!.thing.name, percent(this.offers[i]!.chance), this.pillars[best]!.thing.name));
        if (n === 0) void this.tellNow('word.rise');
        if (n === 1) void this.tell('word.same');
        await this.game.wait(1.6);
        if (n === 0) this.say = t.write;
      } else await this.game.wait(0.3);
      this.add(this.offers[i]!.piece);
    }
    await this.pause();

    // 2. One unlikely word changes everything after it.
    this.next(2, t.strange);
    void this.tell('word.strange');
    for (let strange = false; !strange; ) {
      this.begin(t.start);
      while (!isEnd(this.sentence)) {
        await this.offer(await this.fromModel(), true);
        const i = await this.pick();
        if (this.offers[i]!.chance < STRANGE) {
          strange = true;
          this.say = t.finish;
        }
        await this.game.wait(0.3);
        this.add(this.offers[i]!.piece);
      }
      if (!strange) {
        this.game.ui.toast(t.notStrange);
        this.game.sound.no();
        await this.game.wait(2.2);
      }
    }
    await this.tellNow('word.followed');

    // 3. The machine does the same alone.
    this.next(3, t.auto);
    this.auto.show(true);
    void this.tell('word.alone');
    this.begin(t.start);
    await this.offer(await this.fromModel(), true);
    this.busy = true;
    await this.autoPressed();
    this.auto.show(false);
    this.game.guide.hush();
    this.say = t.watching;
    await this.writeAlone();
    await this.pause();

    // 4. The same in a real chat: a fact, and a story.
    for (const [k, example, before, why] of [[0, t.fact, 'word.fact', 'word.factWhy'], [1, t.story, 'word.story', 'word.storyWhy']] as const) {
      if (k === 0) this.next(4, t.chat);
      this.strip.say(t.asks(example.question));
      this.begin(example.answer);
      void this.tellNow(before);
      await this.offer(example.options.map(([word, chance]) => ({ piece: ' ' + word, chance })), true);
      const i = await this.pick();
      await this.game.wait(0.3);
      this.add(this.offers[i]!.piece);
      await this.tellNow(why);
    }

    // 5. Has it arrived?
    this.next(5, t.question);
    await askQuestion(this.game, this.id, text.quiz.twice);
    this.step = 6;
    this.game.finish(this);
    void this.tell('word.end');
    this.strip.say('');
    return this.play();
  }

  /** After the lesson: just write, or let it write. */
  private async play(): Promise<void> {
    this.step = this.steps;
    this.auto.show(true);
    for (;;) {
      this.begin(t.start);
      while (!isEnd(this.sentence)) {
        await this.offer(await this.fromModel(), true);
        const i = await Promise.race([this.pick(), this.autoPressed().then(() => -1)]);
        this.pressed = null;
        this.picked = null;
        if (i < 0) {
          this.auto.show(false);
          await this.writeAlone();
          this.auto.show(true);
          break;
        }
        await this.game.wait(0.3);
        this.add(this.offers[i]!.piece);
      }
      await this.game.wait(2);
    }
  }

  // --- its parts ---------------------------------------------------------------

  private begin(start: string): void {
    this.sentence = start;
    this.words = 0;
    this.board.say(pretty(start) + ' …');
  }
  /** Time to read a finished sentence. */
  private pause(): Promise<void> {
    this.game.sound.good();
    return this.game.wait(1.8);
  }

  private async fromModel(): Promise<Offer[]> {
    const found = (await this.game.brains.call('next', { brain: 'trained', text: this.sentence, top: 8 })).filter((c) => c.piece !== '¶').slice(0, 5);
    // Mixed order, so the best word is not always in the same place.
    return [2, 0, 3, 1, 4].map((i) => found[(i + this.words * 2) % 5]!);
  }

  private async offer(offers: Offer[], open: boolean): Promise<void> {
    this.busy = true;
    await Promise.all(this.pillars.map((p) => p.hide()));
    this.offers = offers;
    offers.forEach((o, i) => this.pillars[i]!.offer(o.piece, isEnd(o.piece) ? `${o.piece.trim()} (${t.fullStop})` : o.piece.trim()));
    if (open) await this.rise();
    this.busy = false;
  }
  private async rise(): Promise<void> {
    this.offers.forEach((o, i) => this.game.sound.pillar(o.chance, i));
    await Promise.all(this.pillars.map((p, i) => p.show(this.offers[i]!.chance)));
  }

  private pick(): Promise<number> {
    return new Promise((ok) => {
      this.picked = (i) => {
        if (this.busy) return;
        this.picked = null;
        this.busy = true;
        this.game.sound.tap();
        this.pillars[i]!.mark(true);
        ok(i);
      };
    });
  }

  private add(piece: string): void {
    this.sentence += piece;
    this.words++;
    // Some sentences would run on forever.
    if (this.words >= LONGEST && !isEnd(this.sentence)) this.sentence += '.';
    const over = isEnd(this.sentence);
    // The newest word is marked. It is second to last while "…" follows it.
    this.board.say(pretty(this.sentence) + (over ? '' : ' …'), over ? {} : { accent: { words: 2, color: '#b9532f' } });
    if (!this.game.guide.talking) void this.game.sound.machineSays(piece);
  }

  /** Look, give chances, pick, repeat. */
  private async writeAlone(): Promise<void> {
    this.begin(t.start);
    for (const w of t.start.split(' ')) await this.game.wait((await this.game.sound.machineSays(w)) + 0.05);
    while (!isEnd(this.sentence)) {
      await this.offer(await this.fromModel(), true);
      this.busy = true;
      let r = Math.random() * this.offers.reduce((a, o) => a + o.chance, 0);
      const i = Math.max(0, this.offers.findIndex((o) => (r -= o.chance) <= 0));
      this.pillars[i]!.mark(true);
      await this.game.wait(0.3);
      this.add(this.offers[i]!.piece);
      await this.game.wait(0.45);
    }
  }
}

const percent = (chance: number) => Math.max(1, Math.round(chance * 100));
