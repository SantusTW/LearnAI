/** The test at the end of the chapter: a giant machine claims wrong things, true answers break its shields. */
import { Group, type Sprite, Vector3 } from 'three';
import { type ClaimId, drawClaims, Score, TESTED } from '../data/claims.ts';
import { CoffeeStand } from '../parts/coffee.ts';
import { type Block, Duel } from '../parts/duel.ts';
import { Giant, KNOW_IT_ALL } from '../parts/giant.ts';
import { box, boxAt, PushButton } from '../parts/parts.ts';
import { text, type VoiceId } from '../text/lang.ts';
import type { Game, RoomLike } from '../world/game.ts';
import { LOW, makeIsland, MID } from '../world/land.ts';
import { arena, RAILS } from '../places/arena.ts';
import { getOn, trainSign } from '../parts/station.ts';
import { DOOR, makeTrain } from '../parts/train.ts';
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

export class Boss extends Room {
  readonly id = 'boss';
  readonly name = t.name;
  readonly card = text.cards.boss;
  override readonly around = 'arena';
  readonly from = W - 5;
  readonly to = W + 54;
  readonly spawn = { x: W + 4.5, y: FLOOR, z: Z, yaw: AHEAD, pitch: 0.1 };
  readonly bridge = null;
  protected readonly lines = ['boss.'];
  protected readonly after = t.done;
  /** What is being asked, also for the browser tests. */
  now: ClaimId | null = null;
  score = new Score([]);
  private machine: Giant | null;
  private claim: Sprite | null = null;
  private duel: Duel | null = null;
  private readonly again: PushButton;
  private readonly coffee: CoffeeStand;
  private readonly train = makeTrain();
  private crowd!: Crowd;
  private readonly board = new Group();
  private readonly rows: Sign[] = [];
  private back: (() => void) | null = null;
  private fighting = false;

  constructor(game: Game) {
    super(game);
    this.steps = SHIELDS;
    this.say = t.listen;
    this.buildArena();
    this.machine = new Giant(game, HOME, SHIELDS, KNOW_IT_ALL);
    this.again = new PushButton(game, W + 20, FLOOR, Z + 7, t.again, '#d0714f', () => {
      this.again.show(false);
      this.coffee.show(false);
      void this.fight(false);
    });
    this.again.show(false);
    this.coffee = new CoffeeStand(game, W + 18.5, FLOOR, Z - 10);
    this.buildBoard();
    this.train.visible = false;
    game.stage.scene.add(this.train);
  }
  /** Where somebody stands who comes by train. The way back to the other rooms lies ahead. */
  readonly platform: RoomLike['spawn'] = { x: W + 35 + DOOR, y: FLOOR, z: RAILS - 3.4, yaw: Math.PI / 2 - 0.25 };
  /** The way to the next chapter. */
  async trainComes(instantly: boolean): Promise<void> {
    const { game, train } = this;
    if (train.visible) return;
    const x = W + 35;
    train.visible = true;
    train.position.set(x, FLOOR, RAILS);
    if (!instantly) {
      game.sound.whistle();
      await game.tween(4, (k) => (train.position.x = x + 55 * (1 - k)));
      game.sound.steam();
    }
    game.stage.shadowsChanged();
    game.things.add({ name: 'train', box: boxAt(x, FLOOR, RAILS, 13, 4.4, 2.9), solid: true, reach: 12, hint: () => text.rides.on, use: () => getOn(game) });
    const sign = trainSign();
    sign.position.set(x + DOOR, FLOOR + 5.4, RAILS - 1.5);
    game.stage.scene.add(sign);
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
    void this.trainComes(true);
    this.again.show(true);
    this.coffee.show(true);
  }

  private async fight(first: boolean): Promise<void> {
    if (this.fighting) return;
    this.fighting = true;
    const { game } = this;
    this.board.visible = false;
    this.machine?.remove();
    const machine = (this.machine = new Giant(game, HOME, SHIELDS, KNOW_IT_ALL));
    const queue = drawClaims(Math.random);
    const score = (this.score = new Score(queue));
    this.step = 1;
    this.say = t.listen;
    const hello = this.tellNow('boss.says.hello');
    await machine.wake();
    await hello;
    if (first) await this.tellNow('boss.intro');

    const duel = (this.duel = new Duel(game, machine, { name: 'know-it-all', home: HOME, stands: STANDS, lift: t.lift, toss: t.toss, onLift: () => (this.say = t.throwIt) }));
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
    duel.end();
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
    void this.trainComes(false);
    if (first) await this.tellNow('boss.win', 'boss.lesson', 'boss.next');
    else game.sound.win();
    this.again.show(true);
    this.coffee.show(true);
  }
  /** Waiting for an answer, also for the browser tests. */
  get thrown(): ((b: Block) => void) | null {
    return this.duel?.thrown ?? null;
  }
  /** Claims that were answered wrong and come back. */
  private readonly seen = new Set<ClaimId>();

  /** One claim. True if the first answer that hits the machine is the true one. */
  private async ask(machine: Giant, id: ClaimId, broken: number, back: boolean): Promise<boolean> {
    const { game } = this;
    const { claim, answers } = t.claims[id];
    this.now = id;
    this.say = t.listen;
    this.showClaim(text.quote(claim));
    await this.tellNow(`boss.${id}.claim` as VoiceId);
    const hit = this.duel!.offer(answers);
    this.say = broken === 0 ? t.task : `${t.left(SHIELDS - broken)} ${t.task}`;
    void this.duel!.readOut(() => this.tell(back ? 'boss.again' : 'boss.true'), (n) => this.tell(`boss.${id}.${n + 1}` as VoiceId));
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
    this.duel?.update(dt);
  }
}
