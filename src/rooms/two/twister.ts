/** The test of chapter 2. The Wish-Twister fulfils every wish word for word, until somebody closes the gaps. */
import { Sprite, Vector3 } from 'three';
import { shuffle } from '../../data/claims.ts';
import { type Block, Duel } from '../../parts/duel.ts';
import { Giant, WISH_TWISTER } from '../../parts/giant.ts';
import { box, boxAt } from '../../parts/parts.ts';
import { type Prank, prank } from '../../parts/pranks.ts';
import { discard } from '../../parts/tools.ts';
import type { VillageLife } from '../../parts/village-life.ts';
import { PLOTS } from '../../places/village.ts';
import type { WishId } from '../../text/en-wishes.ts';
import { text } from '../../text/en.ts';
import type { VoiceId } from '../../text/voice-en.ts';
import type { Game } from '../../world/game.ts';
import { floatingSign } from '../../world/signs.ts';
import { Place } from './place.ts';

const t = text.two.twister;
export const WISHES = Object.keys(t.wishes) as WishId[];
const AWAY = 20;

export class Twister extends Place {
  override readonly pipAt = [-9.6, -1.5] as const;
  /** Which wish is being asked, also for the browser tests. */
  now: WishId | null = null;
  machine: Giant | null;
  private duel: Duel | null = null;
  private readonly home: Vector3;
  private readonly stands: Vector3[];
  private sign: Sprite | null = null;
  private joke: (Prank & { time: number }) | null = null;
  /** How many wishes were right at the first try. */
  score = 0;

  constructor(game: Game, life: VillageLife) {
    super(game, life, { id: 'twister', name: t.name, card: text.two.cards.twister, plot: PLOTS.twister, steps: WISHES.length + 1, say: t.listen });
    const f = this.frame;
    this.home = f.point(0, 0, -AWAY);
    this.stands = [-5, 0, 5].map((x) => f.point(x, 0, -10));
    // The stage: curtains at the back, lamps, and a low edge.
    for (let i = -13; i <= 13; i++) f.box(i, 6.2, -25.6 + (i % 2 ? 0.16 : 0), 1, 12.4, 0.4, i % 2 ? '#9a3038' : '#86262f');
    f.box(0, 12.7, -25.3, 27.6, 1, 0.8, '#edc35a');
    for (const s of [-1, 1]) {
      f.box(s * 13.4, 6.4, -24.6, 1, 12.8, 1.4, '#edc35a');
      for (let i = 0; i < 4; i++) {
        f.box(s * 12.6, 3.1, -3 - i * 5, 0.18, 6.2, 0.18, '#47525f');
        f.box(s * 12.5, 6.4, -3 - i * 5, 0.7, 0.5, 0.7, '#55616f');
        f.light(s * 12.3, 6.1, -3 - i * 5, 0.5, 0.2, 0.5, '#fff3d4');
        f.stop(s * 12.6, -3 - i * 5, s * 12.6, -3 - i * 5, 6);
      }
    }
    // Nobody walks into the machine, or into what it makes.
    f.stop(-14, -27, 13, -13.5, 8);
    for (const s of this.stands) {
      const stand = box(1.5, 1, 1.5, '#55616f');
      stand.position.set(s.x, s.y + 0.5, s.z);
      game.stage.scene.add(stand);
      game.things.add({ name: 'stand', box: boxAt(s.x, s.y, s.z, 1.5, 1, 1.5), solid: true, hint: () => null, use: () => {} });
    }
    f.place();
    this.machine = new Giant(game, this.home, WISHES.length, WISH_TWISTER);
  }

  /** Waiting for an answer, also for the browser tests. */
  get thrown(): ((b: Block) => void) | null {
    return this.duel?.thrown ?? null;
  }
  override holds(x: number, z: number): boolean {
    const [a, b] = this.frame.inside(x, z);
    return Math.abs(a) <= 14 && b <= 3 && b >= -32;
  }

  private show(words: string | null, right = false): void {
    if (this.sign) discard(this.sign);
    this.sign = null;
    if (words === null) return;
    this.sign = floatingSign(words, 3, { back: right ? '#2f6f69' : '#3a2b45', color: '#fbf4e6', max: 0.34, weight: 600 }, 64, 17);
    this.sign.position.copy(this.home).add(new Vector3(-1, 15.1, 0));
    this.sign.material.depthTest = false;
    this.game.stage.scene.add(this.sign);
  }
  /** Left or right of the machine, and the sun above it. */
  private async twist(id: WishId): Promise<void> {
    const p = { ...prank(id), time: 0 };
    const side = WISHES.indexOf(id) % 2 ? 1 : -1;
    p.object.position.copy(this.frame.point(side * 10, 0, id === 'light' ? -21 : -17));
    this.game.stage.scene.add(p.object);
    this.joke = p;
    this.game.sound.rumble(0.5);
    await this.game.tween(0.6, (k) => p.object.scale.setScalar(Math.max(0.01, k)));
  }
  private async clean(): Promise<void> {
    const p = this.joke;
    this.joke = null;
    if (!p) return;
    await this.game.tween(0.4, (k) => p.object.scale.setScalar(Math.max(0.01, 1 - k)));
    discard(p.object);
  }

  /** One wish. True if the thrown piece closes the gap. */
  private async wish(id: WishId, broken: number): Promise<boolean> {
    const { game, machine, duel } = this;
    const { wish, answers } = t.wishes[id];
    this.now = id;
    this.say = t.listen;
    this.show(t.wish(wish));
    void this.twist(id);
    await this.tellNow(`twister.twister.${id}` as VoiceId);
    const hit = duel!.offer(answers);
    this.say = broken ? `${t.left(WISHES.length - broken)} ${t.task}` : t.task;
    void duel!.readOut(() => this.tell('twister.task'), (n) => this.tell(`twister.${id}.${n + 1}` as VoiceId));
    const b = await hit;
    this.now = null;
    const right = b.answer === 0;
    this.say = right ? t.good : t.back;
    void this.clean();
    if (!right) {
      void machine!.laugh();
      void game.wait(1.6).then(() => machine!.openWall());
      return false;
    }
    this.show(`${t.wish(wish)} + ${answers[0]}`, true);
    game.sound.cheer();
    await machine!.hurt();
    return true;
  }

  protected override async lesson(): Promise<void> {
    if (this.done) return;
    const { game } = this;
    const machine = this.machine!;
    const hello = this.tellNow('twister.twister.hello');
    await machine.wake();
    await hello;
    await this.tell('twister.intro');
    this.duel = new Duel(game, machine, { name: 'wish-twister', home: this.home, stands: this.stands, lift: t.lift, toss: t.toss, onLift: () => (this.say = t.throwIt) });
    const queue = shuffle(WISHES, Math.random);
    const missed = new Set<WishId>();
    let broken = 0;
    while (queue.length) {
      await this.here();
      const id = queue.shift()!;
      if (await this.wish(id, broken)) {
        broken++;
        if (broken < WISHES.length) {
          this.next(broken + 1, t.left(WISHES.length - broken));
          await this.tellNow(`twister.twister.ouch${1 + ((broken - 1) % 3)}` as VoiceId, `twister.${id}.yes` as VoiceId);
        } else await this.tellNow(`twister.${id}.yes` as VoiceId);
      } else {
        // It comes back a little later.
        missed.add(id);
        queue.splice(Math.min(queue.length, 2), 0, id);
        await this.tellNow(`twister.twister.ha${1 + (missed.size % 2)}` as VoiceId, `twister.${id}.no` as VoiceId);
      }
    }
    this.score = WISHES.length - missed.size;
    this.duel.end();
    this.show(null);
    this.next(WISHES.length + 1, t.done);
    void this.tellNow('twister.twister.end');
    await machine.fallApart(this.frame.point(0, 0, -6));
    game.ui.toast(t.score(this.score, WISHES.length), 6);
    await this.life.finale(this);
  }
  override openWay(instantly: boolean): void {
    if (instantly) {
      this.machine?.remove();
      this.machine = null;
    }
    super.openWay(instantly);
  }
  override update(dt: number): void {
    super.update(dt);
    this.machine?.update(dt, this.game.guide.speaker === 'twister');
    this.duel?.update(dt);
    if (this.joke) {
      this.joke.time += dt;
      if (!this.game.lessMovement) this.joke.move?.(this.joke.time);
      this.game.stage.shadowsChanged();
    }
  }
}
