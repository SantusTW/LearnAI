/** What an AI gets to see of a text: pieces with numbers. The pieces are those of a real chat AI. */
import { Group, Vector3 } from 'three';
import { loadRealChopper, type Piece } from '../ai/real-chopper.ts';
import { box, boxAt } from '../parts/parts.ts';
import { askQuestion } from '../parts/quiz.ts';
import { Buttons, discard, Tile } from '../parts/tools.ts';
import { text } from '../text/lang.ts';
import type { Game } from '../world/game.ts';
import { factory } from '../places/factory.ts';
import { Decor } from '../world/decor.ts';
import { FLOOR, makeIsland, MID } from '../world/land.ts';
import { floatingSign, Sign } from '../world/signs.ts';
import { AHEAD, Room } from './room.ts';

const t = text.chopper;
const W = 163;
const Z = MID + 0.5;
/** The table, and the height of its top. */
const TABLE = W + 22;
const TOP = FLOOR + 2;
const WIDE = 21;
const LONGEST = 20;
const COLORS = ['#edc35a', '#8fc7c1', '#e9a58c', '#b9cf8f', '#c9b3d6'];
const HIDDEN = '#55616f';

export class ChopperRoom extends Room {
  readonly id = 'chopper';
  readonly name = t.name;
  readonly card = text.cards.chopper;
  override readonly around = 'factory';
  readonly from = W - 3;
  readonly to = W + 41;
  readonly spawn = { x: W + 5, y: FLOOR, z: Z, yaw: AHEAD, pitch: 0.05 };
  readonly bridge = [W + 36, W + 45] as const;
  protected readonly lines = ['chop.', 'quiz.chop.'];
  protected readonly after = t.done;
  private readonly buttons: Buttons<'spell' | 'type'>;
  private readonly blade = new Group();
  private shown = new Group();
  private readonly title: Sign;
  private given: ((word: string) => void) | null = null;
  /** What lies on the table, for the tests. */
  pieces: Piece[] = [];

  constructor(game: Game) {
    super(game);
    this.steps = 5;
    this.say = t.first;
    const { grid } = game;
    makeIsland(grid, { x0: W, x1: W + 37, z0: 26, z1: 70, floor: FLOOR, ground: 'concrete', corner: 6, depth: 12, seed: 91, rim: 'slate', under: ['copper', 'slate'] });
    grid.fill(W + 1, FLOOR - 1, MID - 1, W + 36, FLOOR - 1, MID + 1, 'path');
    grid.fill(W + 9, FLOOR - 1, 36, W + 25, FLOOR - 1, 60, 'cream');
    // The table, open at both ends so that the player can walk around it.
    grid.fill(TABLE, FLOOR, 37, TABLE + 1, FLOOR + 1, 59, 'slate');
    grid.fill(TABLE - 1, FLOOR, 37, TABLE - 1, FLOOR, 59, 'copper');
    // The frame that carries the blade, and the sign above.
    for (const z of [35, 60]) grid.fill(TABLE, FLOOR, z, TABLE + 1, FLOOR + 8, z + 1, 'teal');
    grid.fill(TABLE, FLOOR + 8, 37, TABLE + 1, FLOOR + 10, 59, 'teal');
    this.crew = factory(new Decor(game, this, FLOOR));
    this.title = new Sign(20, 1.9, t.name, { color: '#fbf4e6', max: 0.55 }, 80);
    this.title.rotation.y = -Math.PI / 2;
    this.title.position.set(TABLE - 0.05, FLOOR + 9.5, Z);
    const edge = box(1.5, 1.5, 0.14, '#e4eaee', 0.15);
    const holder = box(1.7, 0.6, 0.7, '#b9532f');
    holder.position.y = 1;
    this.blade.add(edge, holder);
    this.rest();
    game.stage.scene.add(this.title, this.blade, this.shown);
    this.buttons = new Buttons(game, FLOOR, {
      spell: { x: W + 16, z: 42.5, label: t.spellButton, color: '#d0714f' },
      type: { x: W + 16, z: 54.5, label: t.typeButton, color: '#4a9c95' },
    });
    this.buildWords();
    game.things.add({
      name: 'chopper',
      box: boxAt(TABLE, FLOOR, Z, 3, 9, 26),
      reach: 16,
      floating: true,
      hint: () => (!this.given ? null : game.held?.kind === 'text' ? t.drop(game.held.id) : t.empty),
      use: () => {
        if (!this.given || game.held?.kind !== 'text') return;
        const { id, object } = game.held;
        game.release();
        object.removeFromParent();
        this.used.add(id);
        this.given(id);
      },
    });
  }
  private readonly used = new Set<string>();
  private rest(): void {
    this.blade.position.set(TABLE + 0.9, TOP + 5, Z);
  }

  private buildWords(): void {
    const { game } = this;
    t.words.forEach((word, i) => {
      const [x, z] = [W + 12.5, Z + [-6, -3.6, 5][i]!];
      const stand = box(1.2, 1, 1.2, '#55616f');
      stand.position.set(x, FLOOR + 0.5, z);
      const cube = new Group();
      const label = floatingSign(word, 0.5, { back: '#fbf4e6', weight: 700 });
      label.position.y = 0.75;
      cube.add(box(0.7, 0.7, 0.7, '#edc35a', 0.2), label);
      const home = () => {
        cube.position.set(x, FLOOR + 1.45, z);
        cube.rotation.set(0, 0, 0);
        cube.scale.setScalar(1);
        game.stage.scene.add(cube);
      };
      home();
      game.stage.scene.add(stand);
      game.things.add({
        name: word,
        box: boxAt(x, FLOOR, z, 1.2, 2.6, 1.2),
        solid: true,
        reach: 9,
        hint: () => (this.used.has(word) || !this.given || game.held?.id === word ? null : t.lift(word)),
        use: () => game.take({ kind: 'text', id: word, name: text.quote(word), object: cube, size: 0.22, putBack: home }),
      });
    });
  }

  // --- the lesson ------------------------------------------------------------

  protected override async lesson(): Promise<void> {
    const { game } = this;
    if (this.done) return this.play();

    // 1. Three words into the chopper.
    void this.tellNow('chop.intro');
    let whole = false;
    let cut = false;
    for (let left = t.words.length; left > 0; ) {
      const word = await new Promise<string>((ok) => (this.given = ok));
      this.given = null;
      game.guide.hush();
      if (!(await this.chop(word))) {
        this.used.delete(word);
        continue;
      }
      left--;
      if (left) this.say = t.more(left);
      if (this.pieces.length === 1 && !whole) await this.tellNow('chop.whole');
      else if (this.pieces.length > 1 && !cut) await this.tellNow('chop.cut');
      whole ||= this.pieces.length === 1;
      cut ||= this.pieces.length > 1;
    }
    await game.wait(1.2);

    // 2. The player is the AI, and only sees numbers.
    this.next(2, t.blind);
    await this.chop(t.secret, true);
    await askQuestion(game, this.id, text.quiz.blind, 1.3);
    await this.reveal(t.letter);
    game.ui.toast(t.revealed, 7);
    await this.tellNow('chop.reveal');

    // 3. The trick: letter by letter.
    this.next(3, t.spell);
    void this.tellNow('chop.spell');
    await this.buttons.press('spell');
    game.guide.hush();
    await this.chop([...t.secret].join(' '));
    await this.tellNow('chop.spelled');

    // 4. A word of their own.
    this.next(4, t.type);
    void this.tellNow('chop.yours');
    await this.ownWord();
    await this.tellNow('chop.mine');

    // 5. Has it arrived?
    this.next(5, t.question);
    await askQuestion(game, this.id, text.quiz.chopper);
    game.finish(this);
    void this.tell('chop.end');
    return this.play();
  }
  private async play(): Promise<void> {
    this.step = this.steps;
    for (;;) await this.ownWord();
  }

  /** Button, text field, chopper. Until something was really chopped. */
  private async ownWord(): Promise<void> {
    const { game } = this;
    for (;;) {
      await this.buttons.press('type');
      const word = await new Promise<string | null>((ok) => game.layer(() => game.ui.ask(t.askName, t.ask, t.go, LONGEST, (what) => {
        game.play();
        ok(what);
      })));
      if (word === null) continue;
      game.guide.hush();
      if (!(await this.chop(word))) continue;
      game.ui.toast(t.result(word, this.pieces.length), 7);
      return;
    }
  }

  // --- the chopper -------------------------------------------------------------

  private clear(): void {
    discard(this.shown);
    this.shown = new Group();
    this.game.stage.scene.add(this.shown);
  }

  /** Rolls a text in, cuts it, and puts a number under every piece. */
  private async chop(what: string, covered = false): Promise<boolean> {
    const { game } = this;
    let pieces: Piece[];
    try {
      pieces = (await loadRealChopper()).chop(what);
    } catch {
      game.ui.toast(t.offline, 6);
      game.sound.no();
      return false;
    }
    this.clear();
    this.pieces = pieces;
    this.title.say(covered ? '? ? ?' : what);
    // Spaces belong to the piece after them. They are not shown as letters.
    const parts = pieces.map((p) => ({ id: p.id, letters: [...p.text.replace(/ /g, '')] })).filter((p) => p.letters.length);
    const width = (p: { letters: string[] }) => (covered ? 3 : p.letters.length);
    const letters = parts.reduce((n, p) => n + width(p), 0);
    const gap = 0.55;
    const size = Math.min(1.25, WIDE / (letters + gap * (parts.length - 1)));
    const groups = parts.map((p, i) => {
      const g = new Group();
      if (covered) {
        const t0 = new Tile('', size, HIDDEN, size * 2.9);
        g.add(t0.group);
      } else p.letters.forEach((c, k) => {
        const cube = new Tile(c, size * 0.96, COLORS[i % COLORS.length]!, size * 0.96, { max: 0.78 });
        cube.group.position.z = (k - (p.letters.length - 1) / 2) * size;
        cube.group.name = c;
        g.add(cube.group);
      });
      this.shown.add(g);
      return g;
    });
    /** Middle of each piece, with or without gaps between them. */
    const middles = (space: number) => {
      const all = letters * size + space * size * (parts.length - 1);
      let z = Z - all / 2;
      return parts.map((p) => {
        const w = width(p) * size;
        z += w + space * size;
        return z - space * size - w / 2;
      });
    };
    const [closed, open] = [middles(0), middles(gap)];
    const place = (z: number[]) => groups.forEach((g, i) => g.position.set(TABLE + 0.6, TOP + size / 2, z[i]!));
    // In from the left.
    game.sound.rumble(0.5);
    await game.tween(0.7, (k) => place(closed.map((z) => z - (1 - k) * 24)));
    for (let i = 0; i + 1 < parts.length; i++) {
      const at = closed[i]! + (width(parts[i]!) * size) / 2;
      await this.strike(at, size);
    }
    await game.tween(0.3, (k) => place(closed.map((z, i) => z + (open[i]! - z) * k)));
    if (parts.length === 1) {
      // Nothing to cut: the blade only looks.
      await game.tween(0.5, (k) => (this.blade.position.y = TOP + 5 - Math.sin(k * Math.PI) * 1.6));
    }
    const small = Math.min(1, (letters * size) / (parts.length * 2.4) + 0.25);
    for (const [i, p] of parts.entries()) {
      const tag = floatingSign(p.id === null ? '?' : String(p.id), 0.85 * small, { back: '#26303a', color: '#f0c875', weight: 700, max: 0.66 }, 110);
      tag.position.set(TABLE - 1.2, TOP - 0.55 - (small < 0.8 && i % 2 ? 0.75 * small : 0), open[i]!);
      tag.name = 'number';
      this.shown.add(tag);
      game.sound.pillar(0.2 + 0.5 * (i / parts.length), 0);
      await game.wait(0.16);
    }
    void game.tween(0.4, (k) => this.blade.position.lerp(new Vector3(TABLE + 0.9, TOP + 5, Z), k));
    game.stage.shadowsChanged();
    return true;
  }
  private async strike(z: number, size: number): Promise<void> {
    const { game, blade } = this;
    const from = blade.position.z;
    await game.tween(0.18, (k) => blade.position.set(TABLE + 0.9, TOP + size + 1.6, from + (z - from) * k));
    await game.tween(0.09, (k) => (blade.position.y = TOP + 0.8 + (size + 0.8) * (1 - k)), (k) => k * k);
    game.sound.chop();
    await game.tween(0.16, (k) => (blade.position.y = TOP + 0.8 + (size + 0.8) * k));
  }

  /** The covers come off, and one letter is marked. */
  private async reveal(letter: string): Promise<void> {
    await this.chop(t.secret);
    this.shown.traverse((o) => {
      if (o.name.toLowerCase() !== letter) return;
      const body = o.children[0] as ReturnType<typeof box>;
      body.material.color.set('#c0442a');
      body.material.emissive.set('#c0442a');
      body.material.emissiveIntensity = 0.4;
    });
    this.game.sound.good();
  }
}
