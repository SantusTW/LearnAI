/** Everything an AI can see of a chat stands on a shelf. The shelf has an end. */
import { Vector3 } from 'three';
import { box, boxAt } from '../parts/parts.ts';
import { askQuestion } from '../parts/quiz.ts';
import { Buttons, discard, throwFromHand, Tile } from '../parts/tools.ts';
import { text } from '../text/en.ts';
import type { VoiceId } from '../text/voice-en.ts';
import type { Game, Thing } from '../world/game.ts';
import { LOW, makeIsland, MID } from '../world/land.ts';
import { warehouse } from '../places/warehouse.ts';
import { Decor } from '../world/decor.ts';
import { Sign } from '../world/signs.ts';
import { AHEAD, Room } from './room.ts';

const t = text.shelf;
type Said = keyof typeof t.messages;
type Answer = keyof typeof t.answers;
const FLOOR = LOW;
const W = 357;
const Z = MID + 0.5;
/** The shelf, and the machine behind it. */
const SHELF = W + 21;
const SLOTS = 6;
const WIDE = 3.35;
const HIGH = 1.7;
const YOURS = '#fbf4e6';
const ITS = '#8fc7c1';
/** Where fallen messages come to lie. */
const GROUND = [36, 40, 57, 61, 33.5, 63.5].map((z, i) => new Vector3(W + 14 - (i > 3 ? 3 : 0), FLOOR, z));

interface Message {
  /** Null for the answers of the AI. */
  said: Said | null;
  tile: Tile;
}

export class ShelfRoom extends Room {
  readonly id = 'shelf';
  readonly name = t.name;
  readonly card = text.cards.shelf;
  override readonly around = 'store';
  readonly from = W - 3;
  readonly to = W + 41;
  readonly spawn = { x: W + 6, y: FLOOR, z: Z, yaw: AHEAD, pitch: 0.05 };
  readonly bridge = [W + 36, W + 45] as const;
  override readonly bridgeFloor = FLOOR;
  protected readonly lines = ['shelf.', 'quiz.shelf.'];
  protected readonly after = t.done;
  private readonly shelf: Message[] = [];
  /** What lies on the ground, by place. */
  private readonly fallen: ({ said: Said; tile: Tile; thing: Thing } | null)[] = GROUND.map(() => null);
  private readonly buttons: Buttons<'send' | 'name' | 'snack'>;
  private readonly screen: Sign;
  private readonly eyes: ReturnType<typeof box>[] = [];
  private readonly light = box(1.2, HIGH + 0.5, 0.5, '#ffd766', 0.9);
  private open = false;

  constructor(game: Game) {
    super(game);
    this.steps = 4;
    this.say = t.send;
    const { grid } = game;
    makeIsland(grid, { x0: W, x1: W + 37, z0: 21, z1: 76, floor: FLOOR, ground: 'concrete', corner: 6, depth: 12, seed: 66, rim: 'slate', under: ['copper', 'slate'] });
    grid.fill(W + 1, FLOOR - 1, MID - 1, W + 36, FLOOR - 1, MID + 1, 'path');
    grid.fill(W + 9, FLOOR - 1, 34, W + 23, FLOOR - 1, 62, 'cream');
    // The shelf: wood on stone feet.
    grid.fill(SHELF, FLOOR + 1, 38, SHELF, FLOOR + 1, 58, 'plank');
    for (const z of [38, 45, 51, 58]) grid.set(SHELF, FLOOR, z, 'slate');
    // The machine that reads it.
    const [x0, x1] = [SHELF + 4, SHELF + 7];
    grid.fill(x0, FLOOR, 43, x1, FLOOR + 8, 53, 'teal');
    grid.fill(x0, FLOOR + 9, 44, x1, FLOOR + 9, 52, 'copper');
    for (const z of [42, 54]) grid.fill(x0 + 1, FLOOR + 3, z, x0 + 2, FLOOR + 5, z, 'copper');
    this.crew = warehouse(new Decor(game, this, FLOOR));
    for (const z of [45.8, 51.2]) {
      const eye = box(0.2, 1.4, 1.4, '#fbf4e6', 0.7);
      eye.position.set(x0 - 0.1, FLOOR + 7.4, z);
      const pupil = box(0.1, 0.7, 0.6, '#26303a');
      pupil.position.x = -0.12;
      eye.add(pupil);
      this.eyes.push(eye);
      game.stage.scene.add(eye);
    }
    this.screen = new Sign(10, 1.9, t.empty, { back: '#26303a', color: '#f5e6bf', max: 0.33, weight: 600 }, 100);
    this.screen.rotation.y = -Math.PI / 2;
    this.screen.position.set(x0 - 0.06, FLOOR + 5.3, Z);
    const entry = new Sign(4.6, 0.5, t.end, { color: '#fbf4e6', max: 0.8 });
    entry.rotation.y = -Math.PI / 2;
    entry.position.set(SHELF - 0.02, FLOOR + 1.5, 56);
    this.light.material.transparent = true;
    this.light.material.opacity = 0.4;
    this.light.castShadow = false;
    this.light.visible = false;
    game.stage.scene.add(this.screen, entry, this.light);
    this.buttons = new Buttons(game, FLOOR, {
      send: { x: W + 15, z: 44.5, label: t.sendButton, color: '#d0714f' },
      name: { x: W + 15, z: 44.5, label: t.nameButton, color: '#4a9c95' },
      snack: { x: W + 15, z: 52.5, label: t.snackButton, color: '#edc35a' },
    });
    game.things.add({
      name: 'shelf',
      box: boxAt(SHELF + 0.5, FLOOR + 1, Z, 1.6, 3, 21),
      reach: 14,
      floating: true,
      hint: () => (!this.open ? null : game.held?.kind === 'message' ? t.put : t.bring),
      use: () => {
        if (!this.open || game.held?.kind !== 'message') return;
        const said = game.held.id as Said;
        this.open = false;
        void throwFromHand(game, new Vector3(SHELF, FLOOR + 3, this.slot(SLOTS - 1))).then(async (item) => {
          if (item) discard(item.object);
          await this.push(said, t.messages[said]);
          this.open = true;
        });
      },
    });
  }

  private slot(i: number): number {
    return Z + (i - (SLOTS - 1) / 2) * WIDE;
  }
  /** For the tests. */
  get said(): (Said | null)[] {
    return this.shelf.map((m) => m.said);
  }

  // --- the lesson ------------------------------------------------------------

  protected override async lesson(): Promise<void> {
    const { game } = this;
    if (this.done) {
      for (const said of ['name', 'nuts'] as const) await this.push(said, t.messages[said]);
      return this.play();
    }
    // 1. Write until the shelf is full, and one more.
    void this.tellNow('shelf.intro');
    const chat = [['name', 'hello', 'shelf.two'], ['nuts', 'noted', null], ['joke', 'joke', 'shelf.full'], ['joke2', 'joke2', 'shelf.fell']] as const;
    for (const [said, answer, line] of chat) {
      await this.buttons.press('send');
      game.guide.hush();
      await this.push(said, t.messages[said]);
      await this.answer(answer);
      if (line === 'shelf.fell') this.next(2, t.fell);
      if (line) void this.tellNow(line);
    }

    // 2. What is my name?
    await this.buttons.press('name');
    game.guide.hush();
    await this.askName();
    await this.tellNow('shelf.forgot');

    // 3. Something that matters.
    this.next(3, t.snack);
    void this.tellNow('shelf.snack');
    this.open = true;
    for (;;) {
      await this.buttons.press('snack');
      game.guide.hush();
      if (await this.askSnack()) break;
      await this.tellNow('shelf.nuts');
    }
    await this.tellNow('shelf.safe', 'shelf.real');

    // 4. Has it arrived?
    this.next(4, t.question);
    await askQuestion(game, this.id, text.quiz.shelf);
    game.finish(this);
    void this.tell('shelf.end');
    return this.play();
  }
  private async play(): Promise<void> {
    this.step = this.steps;
    this.open = true;
    for (;;) {
      const what = await this.buttons.press('name', 'snack');
      this.game.guide.hush();
      await (what === 'name' ? this.askName() : this.askSnack());
    }
  }

  private async askName(): Promise<void> {
    await this.push('askName', t.messages.askName);
    await this.answer(this.said.includes('name') ? 'name' : 'noname');
  }
  /** True if the snack is safe. The AI really only looks at the shelf. */
  private async askSnack(): Promise<boolean> {
    const was = this.open;
    this.open = false;
    await this.push('askSnack', t.messages.askSnack);
    const knows = this.said.includes('nuts');
    await this.answer(knows ? 'apple' : 'cake');
    if (knows) this.game.sound.good();
    else this.game.sound.no();
    this.open = was;
    return knows;
  }

  // --- the shelf ---------------------------------------------------------------

  /** A new message comes in from the right. If the shelf is full, the oldest one falls off. */
  private async push(said: Said | null, words: string): Promise<void> {
    const { game } = this;
    const tile = new Tile(said ? `${t.you}: ${words}` : `${text.ui.theAi}: ${words}`, HIGH, said ? YOURS : ITS, WIDE - 0.2, { max: 0.23, weight: 600 });
    game.stage.scene.add(tile.group);
    const y = FLOOR + 2 + HIGH / 2;
    const x = SHELF + 0.4;
    const full = this.shelf.length === SLOTS;
    const out = full ? this.shelf.shift()! : null;
    this.shelf.push({ said, tile });
    const from = this.shelf.map((m) => m.tile.group.position.z);
    game.sound.plank(this.shelf.length);
    const start = this.slot(SLOTS - 1) + 7;
    await game.tween(0.55, (k) => this.shelf.forEach((m, i) => {
      const z0 = m.tile === tile ? start : from[i]!;
      m.tile.group.position.set(x, y, z0 + (this.slot(i) - z0) * k);
      if (out && i === 0) out.tile.group.position.z = this.slot(0) - WIDE * k;
    }));
    if (out) await this.fall(out);
  }

  private async fall({ said, tile }: Message): Promise<void> {
    const { game } = this;
    const { group } = tile;
    const from = group.position.clone();
    game.sound.toss();
    if (!said) {
      // Its own old answers are simply gone.
      await game.tween(0.7, (k) => {
        group.position.set(from.x, from.y - k * k * 3, from.z - k * 1.5);
        group.rotation.x = -k * 1.6;
        group.scale.setScalar(1 - 0.95 * k);
      }, (k) => k);
      discard(group);
      return;
    }
    // The player's messages land on the ground and can be picked up again.
    let place = this.fallen.indexOf(null);
    if (place < 0) place = this.fallen.findIndex((f) => f!.said !== 'nuts' && f!.said !== 'name' && game.held?.object !== f!.tile.group);
    const old = this.fallen[place];
    if (old) {
      game.things.delete(old.thing);
      discard(old.tile.group);
    }
    const to = GROUND[place]!;
    await game.tween(0.8, (k) => {
      group.position.lerpVectors(from, to, k);
      group.position.y += Math.sin(k * Math.PI) * 2.5 + HIGH * 0.5 * k;
      group.rotation.set(0, 0, k * 0.45);
    }, (k) => k);
    game.sound.thump();
    const words = t.messages[said];
    const home = () => {
      group.position.copy(to).setY(FLOOR + HIGH * 0.5);
      group.rotation.set(0, 0, 0.45);
      group.scale.setScalar(1);
      game.stage.scene.add(group);
    };
    const thing: Thing = {
      name: `fallen ${said}`,
      box: boxAt(to.x, FLOOR, to.z, 1.4, 1.8, WIDE),
      reach: 9,
      hint: () => (this.open && game.held?.object !== group ? t.lift(words) : null),
      use: () => {
        game.take({
          kind: 'message', id: said, name: words, object: group, size: 0.17,
          putBack: home,
        });
      },
    };
    game.things.add(thing);
    this.fallen[place] = { said, tile, thing };
  }

  /** The machine reads the shelf from one end to the other, then answers. */
  private async answer(which: Answer): Promise<void> {
    const { game, light } = this;
    this.screen.say(t.listening);
    light.visible = true;
    const [a, b] = [this.slot(0) - WIDE / 2, this.slot(this.shelf.length - 1) + WIDE / 2];
    for (let i = 0; i < this.shelf.length; i++) game.sound.pillar(0.15 + i * 0.1, i * 2.6);
    await game.tween(1.2, (k) => light.position.set(SHELF + 0.4, FLOOR + 2 + HIGH / 2, a + (b - a) * k), (k) => k);
    light.visible = false;
    this.screen.say(t.answers[which], { accent: { words: 0, color: '#f0c875' } });
    const spoken = this.tellNow(`shelf.ai.${which}` as VoiceId);
    await this.push(null, t.answers[which]);
    await spoken;
  }

  override update(): void {
    // What was picked up and used is no longer on the ground.
    this.fallen.forEach((f, i) => {
      if (!f || f.tile.group.parent) return;
      this.game.things.delete(f.thing);
      this.fallen[i] = null;
    });
    const talk = this.game.guide.speaker === 'ai';
    const blink = this.game.time % 3.7 < 0.12 ? 0.1 : 1;
    for (const e of this.eyes) e.scale.y = talk ? 0.85 + Math.sin(this.game.time * 14) * 0.12 : blink;
    const reading = this.light.visible ? (this.light.position.z - Z) / 14 : 0;
    for (const e of this.eyes) e.children[0]!.position.z = reading;
  }
}
