/**
 * The test of chapter 2. The Wish-Twister fulfils every wish word for word, until somebody closes the
 * gaps. The way to him leads over water: every row of stones is a wish, and only one stone carries.
 */
import { type Sprite, Vector3 } from 'three';
import { shuffle } from '../../data/claims.ts';
import { Giant, WISH_TWISTER } from '../../parts/giant.ts';
import { type Prank, prank } from '../../parts/pranks.ts';
import { discard } from '../../parts/tools.ts';
import type { VillageLife } from '../../parts/village-life.ts';
import { WishPath } from '../../parts/wish-path.ts';
import { PLOTS } from '../../places/village.ts';
import type { WishId } from '../../text/en/wishes.ts';
import { text, type VoiceId } from '../../text/lang.ts';
import type { Game } from '../../world/game.ts';
import { floatingSign } from '../../world/signs.ts';
import { Place } from '../place.ts';

const t = text.two.twister;
export const WISHES = Object.keys(t.wishes) as WishId[];
const AWAY = 23.4;
/** How big he is after so many closed gaps. In the end he is smaller than the player. */
const SIZES = [0.85, 0.7, 0.56, 0.43, 0.31, 0.21, 0.11] as const;
/** Where his jokes appear: to the side, forward, and how big. They come closer together with him. */
const JOKES = [[10, -17, 1], [10, -19, 0.9], [9, -20, 0.8], [7.6, -20.5, 0.62], [6.2, -21.5, 0.48], [5, -22.6, 0.4]] as const;

export class Twister extends Place<VillageLife> {
  override readonly pipAt = [-9.6, -0.6] as const;
  /** Which wish is being asked, also for the browser tests. */
  now: WishId | null = null;
  readonly machine: Giant;
  readonly path: WishPath;
  private readonly home: Vector3;
  private sign: Sprite | null = null;
  private joke: (Prank & { time: number }) | null = null;
  private time = 0;
  /** How many wishes were right at the first try. */
  score = 0;

  constructor(game: Game, life: VillageLife) {
    super(game, life, { id: 'twister', name: t.name, card: text.two.cards.twister, plot: PLOTS.twister, steps: WISHES.length + 1, say: t.listen });
    const f = this.frame;
    this.home = f.point(0, 0, -AWAY);
    // The stage: curtains at the back, lamps, and a low edge.
    for (let i = -13; i <= 13; i++) f.box(i, 6.2, -25.6 + (i % 2 ? 0.16 : 0), 1, 12.4, 0.4, i % 2 ? '#9a3038' : '#86262f');
    f.box(0, 12.7, -25.3, 27.6, 1, 0.8, '#edc35a');
    for (const s of [-1, 1]) {
      f.box(s * 13.4, 6.4, -24.6, 1, 12.8, 1.4, '#edc35a');
      for (let i = 0; i < 4; i++) {
        f.box(s * 12.6, 3.1, -3 - i * 5, 0.18, 6.2, 0.18, '#47525f');
        f.box(s * 12.5, 6.4, -3 - i * 5, 0.7, 0.5, 0.7, '#55616f');
        f.light(s * 12.3, 6.1, -3 - i * 5, 0.5, 0.2, 0.5, '#fff3d4');
      }
    }
    // Nobody walks around the water, or through the curtain.
    f.stop(-13, -27, -13, -3, 8);
    f.stop(12, -27, 12, -3, 8);
    f.stop(-12, -27, 11, -26, 8);
    f.place();
    this.wall(true);
    this.machine = new Giant(game, this.home, 0, WISH_TWISTER, SIZES[0]);
    this.path = new WishPath(game, f, WISHES.length);
    this.path.onFall = () => {
      this.say = t.jump;
      if (!game.guide.talking) void this.tell('twister.jump');
    };
  }
  /** As long as he is big, nobody walks into him. */
  private wall(there: boolean): void {
    this.frame.fill(-4, 0, -26, 3, 5, -21, there ? 'barrier' : null);
  }

  override holds(x: number, z: number): boolean {
    const [a, b] = this.frame.inside(x, z);
    return Math.abs(a) <= 14 && b <= 3 && b >= -32;
  }

  /** Always right above his hat, however big that is. */
  private show(words: string | null, right = false): void {
    if (this.sign) discard(this.sign);
    this.sign = null;
    if (words === null) return;
    const row = Math.min(this.path.row, WISHES.length - 1);
    const near = (AWAY - row * 3) / AWAY;
    this.sign = floatingSign(words, 2.5, { back: right ? '#2f6f69' : '#3a2b45', color: '#fbf4e6', max: 0.36, weight: 600 }, 64, 15);
    this.sign.scale.multiplyScalar(near);
    this.sign.position.copy(this.home).setY(this.home.y + 13.6 * SIZES[row]! + 1.6 * near);
    this.sign.material.depthTest = false;
    // After the clouds, which would shine through.
    this.sign.renderOrder = 2;
    this.game.stage.scene.add(this.sign);
  }
  /** Left or right of him. */
  private async twist(id: WishId): Promise<void> {
    const p = { ...prank(id), time: 0 };
    const row = Math.min(this.path.row, JOKES.length - 1);
    const [side, ahead, size] = JOKES[row]!;
    // What stands in the water reaches down to its ground.
    p.object.position.copy(this.frame.point((row % 2 ? 1 : -1) * side, ahead > this.path.end ? -1 : 0, ahead));
    this.game.stage.scene.add(p.object);
    this.joke = p;
    this.game.sound.rumble(0.5);
    await this.game.tween(0.6, (k) => p.object.scale.setScalar(Math.max(0.01, k * size)));
  }
  private async clean(): Promise<void> {
    const p = this.joke;
    this.joke = null;
    if (!p) return;
    const size = p.object.scale.x;
    await this.game.tween(0.4, (k) => p.object.scale.setScalar(Math.max(0.01, (1 - k) * size)));
    discard(p.object);
  }

  /** One row: the same wish, until its gap is closed. True if that was the first try. */
  private async wish(id: WishId): Promise<boolean> {
    const { game, machine, path } = this;
    const { wish, answers } = t.wishes[id];
    const left = WISHES.length - path.row;
    this.now = id;
    this.say = t.listen;
    this.show(t.wish(wish));
    void this.twist(id);
    await this.tellNow(`twister.twister.${id}` as VoiceId);
    let stone = path.offer(answers);
    for (let tries = 0; ; tries++) {
      this.say = path.row ? `${t.left(left)} ${t.task}` : t.task;
      void path.readOut(() => this.tell('twister.task'), (n) => this.tell(`twister.${id}.${n + 1}` as VoiceId));
      const s = await stone;
      if (s.answer === 0) {
        this.now = null;
        this.say = t.good;
        void this.clean();
        this.show(`${t.wish(wish)} + ${answers[0]}`, true);
        game.sound.cheer();
        const smaller = machine.shrink(SIZES[path.row + 1]!);
        await path.bridge(s);
        await smaller;
        return tries === 0;
      }
      this.say = t.back;
      void machine.laugh();
      const sunk = path.sink(s);
      await this.tellNow(`twister.twister.ha${1 + (tries % 2)}` as VoiceId, `twister.${id}.no` as VoiceId);
      await sunk;
      stone = path.choose();
    }
  }

  protected override async lesson(): Promise<void> {
    if (this.done) return;
    const { game, machine, path } = this;
    const hello = this.tellNow('twister.twister.hello');
    await machine.wake();
    await hello;
    const flood = this.here().then(() => path.flood());
    await this.tell('twister.twister.path');
    await flood;
    await this.tell('twister.intro');
    for (const id of shuffle(WISHES, Math.random)) {
      await this.here();
      if (await this.wish(id)) this.score++;
      if (path.row < WISHES.length) {
        this.next(path.row + 1, t.left(WISHES.length - path.row));
        await this.tellNow(`twister.twister.ouch${1 + ((path.row - 1) % 3)}` as VoiceId, `twister.${id}.yes` as VoiceId);
      } else await this.tellNow(`twister.${id}.yes` as VoiceId);
    }
    this.show(null);
    this.wall(false);
    this.next(WISHES.length + 1, t.done);
    await this.tellNow('twister.twister.end');
    await path.dry();
    game.ui.toast(t.score(this.score, WISHES.length), 6);
    await this.life.finale(this);
  }
  /** Solved on an earlier visit: he is small, and behaves himself. */
  override openWay(instantly: boolean): void {
    if (instantly) {
      this.wall(false);
      this.machine.shrinkNow(SIZES[WISHES.length]!);
    }
    super.openWay(instantly);
  }
  override update(dt: number): void {
    super.update(dt);
    this.time += dt;
    this.machine.update(dt, this.game.guide.speaker === 'twister');
    this.path.update(this.time);
    if (this.joke) {
      this.joke.time += dt;
      if (!this.game.lessMovement) this.joke.move?.(this.joke.time);
      this.game.stage.shadowsChanged();
    }
  }
}
