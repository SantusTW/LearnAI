/** Throwing answers at a giant machine: three blocks on stands, one of them gets through the shields. */
import { Group, type Sprite, Vector3 } from 'three';
import { text } from '../text/lang.ts';
import { shuffle } from '../data/claims.ts';
import { type Game, rayBox, type Thing } from '../world/game.ts';
import { floatingSign } from '../world/signs.ts';
import { burst, type Giant } from './giant.ts';
import { box, boxAt } from './parts.ts';

export interface Block {
  /** 0 is the right answer. */
  answer: number;
  words: string;
  cube: Group;
  sign: Sprite;
  thing: Thing;
}
export interface DuelPlace {
  /** Name of the machine as something to click. */
  name: string;
  home: Vector3;
  stands: readonly Vector3[];
  lift: (words: string) => string;
  toss: (words: string) => string;
  /** Somebody has picked up an answer. */
  onLift: () => void;
}

export class Duel {
  blocks: Block[] = [];
  /** As long as something can be thrown. */
  thrown: ((b: Block) => void) | null = null;
  private readonly game: Game;
  private readonly machine: Giant;
  private readonly place: DuelPlace;
  private readonly target: Thing;

  constructor(game: Game, machine: Giant, place: DuelPlace) {
    this.game = game;
    this.machine = machine;
    this.place = place;
    this.target = this.aim();
  }

  /** Puts the answers on the stands, mixed. Resolves with the one that was thrown, when it arrives. */
  offer(answers: readonly string[]): Promise<Block> {
    const { game, place } = this;
    this.blocks = shuffle(answers.map((_, i) => i), Math.random).map((answer, i) => this.make(answer, answers[answer]!, place.stands[i]!));
    for (const b of this.blocks) {
      game.sound.pillar(0.4, 0);
      void game.tween(0.3, (k) => b.cube.scale.setScalar(Math.max(0.01, k)));
    }
    return new Promise((ok) => (this.thrown = ok));
  }
  /** Every answer is read, and lights up while it is. Stops when the player has decided. */
  async readOut(first: () => Promise<void>, say: (answer: number) => Promise<void>): Promise<void> {
    const mine = this.blocks;
    const free = () => this.blocks === mine && this.thrown !== null && !this.game.held;
    await first();
    for (const b of mine) {
      if (!free()) return;
      const [w, h] = [b.sign.scale.x, b.sign.scale.y];
      const grow = (k: number) => b.sign.scale.set(w * (1 + 0.16 * k), h * (1 + 0.16 * k), 1);
      void this.game.tween(0.2, grow);
      await say(b.answer);
      grow(0);
    }
  }
  /** Runs with every frame. */
  update(dt: number): void {
    for (const b of this.blocks) if (this.game.held?.object !== b.cube && this.thrown) b.cube.rotation.y += dt * 0.7;
  }
  end(): void {
    this.game.things.delete(this.target);
  }

  /** While an answer is in the hand, the machine can be hit from everywhere. */
  private aim(): Thing {
    const { player } = this.game;
    const { home, name, toss } = this.place;
    const body = boxAt(home.x, home.y + 4.5, home.z, 14, 11, 16);
    const eye = new Vector3();
    const look = new Vector3();
    const target: Thing = {
      name,
      box: body,
      floating: true,
      // Nothing gets in the way of a throw, not even the empty stand the block came from.
      hit: () => (this.inHand() && this.thrown ? rayBox(player.eye(eye), player.direction(look), body) : Infinity),
      hint: () => {
        const b = this.inHand();
        return b && this.thrown ? toss(b.words) : null;
      },
      use: () => {
        const b = this.inHand();
        if (b && this.thrown) void this.toss(b);
      },
    };
    this.game.things.add(target);
    return target;
  }
  private inHand(): Block | undefined {
    const { held } = this.game;
    return held?.kind === 'answer' ? this.blocks.find((b) => String(b.answer) === held.id) : undefined;
  }

  private make(answer: number, words: string, stand: Vector3): Block {
    const { game, place } = this;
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
      hint: () => (this.thrown && game.held?.id !== id ? place.lift(words) : null),
      use: () => {
        game.take({ kind: 'answer', id, name: text.quote(words), object: cube, size: 0.16, putBack: home });
        sign.visible = false;
        game.guide.hush();
        place.onLift();
      },
    };
    game.things.add(thing);
    return { answer, words, cube, sign, thing };
  }

  /** The block flies from the hand to the machine. */
  private async toss(b: Block): Promise<void> {
    const { game, machine } = this;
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
    if (wrong) await this.bounceOff(b.cube);
    game.stage.scene.remove(b.cube);
  }

  /** A wrong answer does not get through the wall, and breaks on the ground. */
  private async bounceOff(cube: Group): Promise<void> {
    const { game, machine } = this;
    const floor = this.place.home.y;
    game.sound.clang();
    machine.flash();
    const from = cube.position.clone();
    const to = from.clone().lerp(game.player.at, 0.35).setY(floor + 0.3);
    void burst(game, from, '#edc35a', 6, 0.25, floor);
    await game.tween(0.7, (k) => {
      cube.position.lerpVectors(from, to, k).setY(from.y + (to.y - from.y) * k * k + Math.sin(k * Math.PI) * 1.2);
      cube.rotation.set(k * -8, k * 5, 0);
    }, (k) => k);
    game.sound.thump();
    void burst(game, to, '#edc35a', 10, 0.3, floor);
  }
}
