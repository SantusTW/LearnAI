/** The test at the end of the chapter: a giant machine claims wrong things, true answers break its shields. */
import { Group, type Sprite, Vector3 } from 'three';
import { type ClaimId, drawClaims, Score, shuffle, TESTED } from '../data/claims.ts';
import { CoffeeStand } from '../parts/coffee.ts';
import { burst, KnowItAll } from '../parts/know-it-all.ts';
import { box, boxAt, PushButton } from '../parts/parts.ts';
import { text } from '../text/en.ts';
import type { VoiceId } from '../text/voice-en.ts';
import { type Game, rayBox, type Thing } from '../world/game.ts';
import { LOW, makeIsland, MID } from '../world/land.ts';
import { arena } from '../places/arena.ts';
import { Decor } from '../world/decor.ts';
import type { Crowd } from '../world/crowd.ts';
import { floatingSign, Sign } from '../world/signs.ts';
import { AHEAD, Room } from './room.ts';

const t = text.boss;
const FLOOR = LOW;
/** West end of the island. */
const W = 503;
const Z = MID + 0.5;
/** Where the machine floats. */
const HOME = new Vector3(W + 31.5, FLOOR, Z);
/** Middle of the round square. */
const MIDDLE = W + 15;
const STANDS = [-5, 0, 5].map((dz) => new Vector3(W + 15.5, FLOOR, Z + dz));
const SHIELDS = TESTED.length;

interface Block {
  /** 0 is the true answer. */
  answer: number;
  words: string;
  cube: Group;
  sign: Sprite;
  thing: Thing;
}

export class Boss extends Room {
  readonly id = 'boss';
  readonly name = t.name;
  readonly card = text.cards.boss;
  override readonly around = 'arena';
  readonly from = W - 5;
  readonly to = Infinity;
  readonly spawn = { x: W + 4.5, y: FLOOR, z: Z, yaw: AHEAD, pitch: 0.1 };
  readonly bridge = null;
  protected readonly lines = ['boss.'];
  protected readonly after = t.done;
  /** What is being asked, also for the browser tests. */
  now: ClaimId | null = null;
  score = new Score([]);
  private machine: KnowItAll | null;
  private claim: Sprite | null = null;
  private blocks: Block[] = [];
  private readonly again: PushButton;
  private readonly coffee: CoffeeStand;
  private crowd!: Crowd;
  private readonly board = new Group();
  private readonly rows: Sign[] = [];
  private thrown: ((b: Block) => void) | null = null;
  private back: (() => void) | null = null;
  private fighting = false;

  constructor(game: Game) {
    super(game);
    this.steps = SHIELDS;
    this.say = t.listen;
    this.buildArena();
    this.machine = new KnowItAll(game, HOME, SHIELDS);
    this.again = new PushButton(game, W + 20, FLOOR, Z + 7, t.again, '#d0714f', () => {
      this.again.show(false);
      this.coffee.show(false);
      void this.fight(false);
    });
    this.again.show(false);
    this.coffee = new CoffeeStand(game, W + 18.5, FLOOR, Z - 10);
    this.buildBoard();
  }

  private buildArena(): void {
    const { grid } = this.game;
    const inside = makeIsland(grid, { x0: W, x1: W + 43, z0: 20, z1: 76, floor: FLOOR, ground: 'parquet', corner: 2.6, depth: 12, seed: 71, rim: 'copper', under: ['copper', 'slate'] });
    for (let x = W; x <= W + 43; x++) for (let z = 20; z <= 76; z++) {
      if (!inside(x, z)) continue;
      const plaza = Math.hypot(x + 0.5 - MIDDLE, z + 0.5 - Z);
      const pit = Math.hypot(x + 0.5 - HOME.x, z + 0.5 - HOME.z);
      if (pit < 7) grid.set(x, FLOOR - 1, z, pit < 5.6 ? 'ink' : 'copper');
      else if (plaza < 12.5) grid.set(x, FLOOR - 1, z, plaza < 11.3 ? 'cream' : 'slate');
      else if (Math.abs(z + 0.5 - Z) < 2.1 && x < W + 6) grid.set(x, FLOOR - 1, z, 'path');
      // Nobody walks into the machine.
      if (pit < 7) grid.fill(x, FLOOR, z, x, FLOOR + 5, z, 'barrier');
    }
    // Columns around the arena.
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2 + Math.PI / 12;
      const [x, z] = [Math.floor(MIDDLE + Math.cos(a) * 14.2), Math.floor(Z + Math.sin(a) * 14.2)];
      if (Math.hypot(x - HOME.x, z - HOME.z) < 9 || !inside(x - 2, z) || !inside(x + 3, z)) continue;
      grid.fill(x, FLOOR, z, x + 1, FLOOR, z + 1, 'slate');
      grid.fill(x, FLOOR + 1, z, x + 1, FLOOR + 4 + (i % 3), z + 1, 'cream');
      grid.fill(x, FLOOR + 5 + (i % 3), z, x + 1, FLOOR + 5 + (i % 3), z + 1, 'gold');
    }
    const { crew, crowd } = arena(new Decor(this.game, this, FLOOR), inside);
    this.crew = crew;
    this.crowd = crowd;
    for (const s of STANDS) {
      const stand = box(1.5, 1, 1.5, '#55616f');
      stand.position.set(s.x, s.y + 0.5, s.z);
      this.game.stage.scene.add(stand);
      this.game.things.add({ name: 'stand', box: boxAt(s.x, s.y, s.z, 1.5, 1, 1.5), solid: true, hint: () => null, use: () => {} });
    }
  }

  private buildBoard(): void {
    const { board } = this;
    const back = box(0.3, 5.6, 9, '#26303a');
    board.add(back);
    const row = (w: number, h: number, y: number, z: number, max: number, color = '#fbf4e6', align: 'center' | 'left' = 'center') => {
      const s = new Sign(w, h, '', { color, max, align }, 110);
      s.rotation.y = -Math.PI / 2;
      s.position.set(-0.17, y, z);
      this.rows.push(s);
      board.add(s);
    };
    row(8.6, 0.85, 2.25, 0, 0.66, '#edc35a');
    row(8.6, 0.6, 1.55, 0, 0.62);
    // Four rooms on each side.
    for (let i = 0; i < TESTED.length; i++) row(4, 0.62, 0.85 - (i % 4) * 0.66, i < 4 ? -2.1 : 2.3, 0.62, '#fbf4e6', 'left');
    row(8.6, 0.8, -2.2, 0, 0.36, '#f0c875');
    board.position.set(W + 25, FLOOR - 6, Z);
    board.visible = false;
    board.scale.setScalar(1.4);
    this.game.stage.scene.add(board);
  }

  // --- the fight -------------------------------------------------------------

  protected override async lesson(): Promise<void> {
    if (!this.done) await this.fight(true);
  }
  /** Solved on an earlier visit: the arena is quiet. */
  override openWay(instantly: boolean): void {
    if (!instantly) return;
    this.machine?.remove();
    this.machine = null;
    this.again.show(true);
    this.coffee.show(true);
  }

  private async fight(first: boolean): Promise<void> {
    if (this.fighting) return;
    this.fighting = true;
    const { game } = this;
    this.board.visible = false;
    this.machine?.remove();
    const machine = (this.machine = new KnowItAll(game, HOME, SHIELDS));
    const queue = drawClaims(Math.random);
    const score = (this.score = new Score(queue));
    this.step = 1;
    this.say = t.listen;
    const hello = this.tellNow('boss.says.hello');
    await machine.wake();
    await hello;
    if (first) await this.tellNow('boss.intro');

    const target = this.aimAt(machine);
    let broken = 0;
    let wrong = 0;
    while (queue.length) {
      await this.here();
      const id = queue.shift()!;
      if (await this.ask(machine, id, broken, this.seen.has(id))) {
        broken++;
        if (broken < SHIELDS) this.next(broken + 1, t.left(SHIELDS - broken));
        await this.tellNow(`boss.says.ouch${1 + ((broken - 1) % 3)}` as VoiceId, `boss.${id}.yes` as VoiceId);
      } else {
        score.miss(id);
        this.seen.add(id);
        queue.push(id);
        await this.tellNow(`boss.says.ha${1 + (wrong++ % 2)}` as VoiceId, `boss.${id}.no` as VoiceId);
      }
    }
    game.things.delete(target);
    this.now = null;
    this.seen.clear();
    this.showClaim(null);
    void this.tellNow('boss.says.end');
    this.crowd.cheer(7);
    game.sound.cheer();
    await machine.fallApart(STANDS[1]!.clone().setY(FLOOR + 1));
    await this.showScore(score);
    this.fighting = false;
    game.finish(this);
    if (first) await this.tellNow('boss.win', 'boss.lesson', 'boss.next');
    else game.sound.win();
    this.again.show(true);
    this.coffee.show(true);
  }
  /** Claims that were answered wrong and come back. */
  private readonly seen = new Set<ClaimId>();

  /** While an answer is in the hand, the machine can be hit from everywhere. */
  private aimAt(machine: KnowItAll): Thing {
    const { player } = this.game;
    const body = boxAt(HOME.x, HOME.y + 4.5, HOME.z, 14, 11, 16);
    const eye = new Vector3();
    const look = new Vector3();
    const target: Thing = {
      name: 'know-it-all',
      box: body,
      floating: true,
      // Nothing gets in the way of a throw, not even the empty stand the block came from.
      hit: () => (this.inHand() && this.thrown ? rayBox(player.eye(eye), player.direction(look), body) : Infinity),
      hint: () => {
        const b = this.inHand();
        return b && this.thrown ? t.toss(b.words) : null;
      },
      use: () => {
        const b = this.inHand();
        if (b && this.thrown) void this.toss(b, machine);
      },
    };
    this.game.things.add(target);
    return target;
  }
  private inHand(): Block | undefined {
    const { held } = this.game;
    return held?.kind === 'answer' ? this.blocks.find((b) => String(b.answer) === held.id) : undefined;
  }

  /** One claim. True if the first answer that hits the machine is the true one. */
  private async ask(machine: KnowItAll, id: ClaimId, broken: number, back: boolean): Promise<boolean> {
    const { game } = this;
    const { claim, answers } = t.claims[id];
    this.now = id;
    this.say = t.listen;
    this.showClaim(`“${claim}”`);
    await this.tellNow(`boss.${id}.claim` as VoiceId);
    const order = shuffle([0, 1, 2], Math.random);
    this.blocks = order.map((answer, i) => this.makeBlock(answer, answers[answer]!, STANDS[i]!));
    for (const b of this.blocks) {
      game.sound.pillar(0.4, 0);
      void game.tween(0.3, (k) => b.cube.scale.setScalar(Math.max(0.01, k)));
    }
    this.say = broken === 0 ? t.task : `${t.left(SHIELDS - broken)} ${t.task}`;
    const hit = new Promise<Block>((ok) => (this.thrown = ok));
    void this.readOut(id, back);
    const b = await hit;
    this.now = null;
    this.say = b.answer === 0 ? t.good : t.back;
    if (b.answer !== 0) {
      this.crowd.sigh();
      void machine.laugh();
      void game.wait(1.6).then(() => machine.openWall());
      return false;
    }
    this.showClaim(t.truth(answers[0]), true);
    this.crowd.cheer();
    game.sound.cheer();
    await machine.hurt();
    return true;
  }

  /** The guide reads the answers, and the block that is being read lights up. */
  private async readOut(id: ClaimId, back: boolean): Promise<void> {
    const mine = this.blocks;
    const free = () => this.blocks === mine && this.thrown !== null && !this.game.held;
    await this.tell(back ? 'boss.again' : 'boss.true');
    for (const b of mine) {
      if (!free()) return;
      const [w, h] = [b.sign.scale.x, b.sign.scale.y];
      const grow = (k: number) => b.sign.scale.set(w * (1 + 0.16 * k), h * (1 + 0.16 * k), 1);
      void this.game.tween(0.2, grow);
      await this.tell(`boss.${id}.${b.answer + 1}` as VoiceId);
      grow(0);
    }
  }

  private makeBlock(answer: number, words: string, stand: Vector3): Block {
    const { game } = this;
    const cube = new Group();
    cube.add(box(0.95, 0.95, 0.95, '#edc35a', 0.25));
    for (const y of [-0.3, 0.3]) {
      const band = box(1.01, 0.12, 1.01, '#cf9455');
      band.position.y = y;
      cube.add(band);
    }
    const sign = floatingSign(words, 1.15, { back: '#fbf4e6', max: 0.34, weight: 700 }, 120, 4.5);
    const home = () => {
      cube.position.set(stand.x, stand.y + 1.5, stand.z);
      cube.rotation.set(0, 0, 0);
      cube.scale.setScalar(1);
      sign.visible = true;
      game.stage.scene.add(cube);
    };
    home();
    sign.position.set(stand.x, stand.y + 2.62, stand.z);
    game.stage.scene.add(sign);
    const id = String(answer);
    const thing: Thing = {
      name: `answer ${answer + 1}`,
      box: boxAt(stand.x, stand.y, stand.z, 1.8, 3.2, 1.8),
      reach: 16,
      hint: () => (this.thrown && game.held?.id !== id ? t.lift(words) : null),
      use: () => {
        game.take({ kind: 'answer', id, name: `“${words}”`, object: cube, size: 0.16, putBack: home });
        sign.visible = false;
        this.game.guide.hush();
        this.say = t.throwIt;
      },
    };
    game.things.add(thing);
    return { answer, words, cube, sign, thing };
  }

  /** The block flies from the hand to the machine. */
  private async toss(b: Block, machine: KnowItAll): Promise<void> {
    const { game } = this;
    const done = this.thrown!;
    this.thrown = null;
    game.guide.hush();
    const from = game.stage.camera.localToWorld(new Vector3(0.5, -0.3, -1));
    game.release();
    game.stage.scene.add(b.cube);
    b.cube.scale.setScalar(0.6);
    for (const o of this.blocks) {
      game.things.delete(o.thing);
      game.stage.scene.remove(o.sign);
      if (o !== b) void game.tween(0.25, (k) => o.cube.scale.setScalar(Math.max(0.01, 1 - k))).then(() => game.stage.scene.remove(o.cube));
    }
    game.sound.toss();
    // The shields see a wrong answer coming, and close up in front of it.
    const wrong = b.answer !== 0;
    if (wrong) void machine.closeWall();
    const to = wrong ? machine.wallFront() : machine.center();
    const far = from.distanceTo(to);
    await game.tween(0.35 + far * 0.018, (k) => {
      b.cube.position.lerpVectors(from, to, k);
      b.cube.position.y += Math.sin(k * Math.PI) * far * 0.13;
      b.cube.rotation.set(k * 9, k * 7, 0);
    }, (k) => k);
    done(b);
    if (wrong) await this.bounceOff(b.cube, machine);
    game.stage.scene.remove(b.cube);
  }

  /** A wrong answer does not get through the wall, and breaks on the ground. */
  private async bounceOff(cube: Group, machine: KnowItAll): Promise<void> {
    const { game } = this;
    game.sound.clang();
    machine.flash();
    const from = cube.position.clone();
    const to = from.clone().lerp(game.player.at, 0.35).setY(FLOOR + 0.3);
    void burst(game, from, '#edc35a', 6, 0.25, FLOOR);
    await game.tween(0.7, (k) => {
      cube.position.lerpVectors(from, to, k).setY(from.y + (to.y - from.y) * k * k + Math.sin(k * Math.PI) * 1.2);
      cube.rotation.set(k * -8, k * 5, 0);
    }, (k) => k);
    game.sound.thump();
    void burst(game, to, '#edc35a', 10, 0.3, FLOOR);
  }

  private showClaim(words: string | null, right = false): void {
    if (this.claim) {
      this.game.stage.scene.remove(this.claim);
      this.claim.material.map?.dispose();
      this.claim.material.dispose();
    }
    this.claim = null;
    if (words === null) return;
    this.claim = floatingSign(words, 3.6, { back: right ? '#2f6f69' : '#26303a', color: '#fbf4e6', max: 0.3, weight: 600 }, 64, 19);
    this.claim.position.set(HOME.x - 1, FLOOR + 15.4, HOME.z);
    this.game.stage.scene.add(this.claim);
  }

  private async showScore(score: Score): Promise<void> {
    const { board, rows, game } = this;
    rows[0]!.say(t.title);
    rows[1]!.say(t.score(score.right, TESTED.length));
    TESTED.forEach((room, i) => {
      const knew = score.knew(room);
      rows[i + 2]!.say(knew ? t.knew(text[room].name) : t.later(text[room].name), { color: knew ? '#b9e08f' : '#f0a184' });
    });
    const weak = score.weakest;
    rows[TESTED.length + 2]!.say(weak ? t.review(text.cards[weak].name) : t.perfect);
    board.visible = true;
    await game.tween(1, (k) => (board.position.y = FLOOR - 3 + k * 7.5));
  }

  /** Waits until the player is in the arena, in case they walked off. */
  private here(): Promise<void> {
    return this.game.room === this ? Promise.resolve() : new Promise((ok) => (this.back = ok));
  }
  override update(dt: number): void {
    this.back?.();
    this.back = null;
    this.machine?.update(dt, this.game.guide.speaker === 'boss');
    if (this.fighting) this.game.stage.shadowsChanged();
    for (const b of this.blocks) {
      if (this.game.held?.object !== b.cube && this.thrown) b.cube.rotation.y += dt * 0.7;
    }
  }
}
