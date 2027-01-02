/** The foundation: six blocks that together make the instruction of the helper, and three that are hollow. */
import { Group } from 'three';
import { instruction } from '../../data/helper.ts';
import { burst } from '../../parts/giant.ts';
import type { LandLife } from '../../parts/land-life.ts';
import { box } from '../../parts/parts.ts';
import { throwFromHand } from '../../parts/tools.ts';
import { PLOTS } from '../../places/openfield.ts';
import type { Slot } from '../../text/en/six.ts';
import { text, type VoiceId } from '../../text/lang.ts';
import type { Game, Thing } from '../../world/game.ts';
import { line, Paper } from '../../world/paper.ts';
import { Sign } from '../../world/signs.ts';
import { Place } from '../place.ts';

const t = text.six.base;
export const SLOTS = Object.keys(t.slots) as Slot[];
export type Hollow = keyof typeof t.hollow;
type BlockId = Slot | Hollow;
/** The holes in the ground, in two rows. */
const HOLES: Record<Slot, readonly [number, number]> = { who: [-4.2, -6.6], what: [0, -6.6], look: [4.2, -6.6], never: [-4.2, -10.6], unknown: [0, -10.6], example: [4.2, -10.6] };
/** Where the blocks lie: the left side, and then the right one. */
const LEFT: readonly BlockId[] = ['never', 'expert', 'who', 'example', 'effort'];
const RIGHT: readonly BlockId[] = ['look', 'mistakes', 'unknown', 'what'];
const [W, H, D] = [3.1, 1.15, 1.3];

interface Brick {
  id: BlockId;
  group: Group;
  home: () => void;
  thing: Thing;
}

export class Base extends Place<LandLife> {
  override readonly pipAt = [-7.4, -2.2] as const;
  /** What lies in the ground already, also for the browser tests. */
  readonly laid = new Set<Slot>();
  private readonly bricks = new Map<BlockId, Brick>();
  private readonly whole: Paper;
  private readonly frameOf = new Group();
  private changed: (() => void) | null = null;
  private busy = false;

  constructor(game: Game, life: LandLife) {
    super(game, life, { id: 'base', name: t.name, card: text.six.cards.base, plot: PLOTS.base, steps: 3, say: t.first });
    const f = this.frame;
    f.box(0, 0.02, -8.6, 13.6, 0.06, 9, '#8f7a55');
    for (const s of SLOTS) {
      const [x, z] = HOLES[s];
      f.box(x, 0.06, z, 3.7, 0.08, 2.2, '#4d4034');
      for (const k of [-1, 1]) {
        f.box(x + k * 1.85, 0.16, z, 0.14, 0.24, 2.3, '#c99a63');
        f.box(x, 0.16, z + k * 1.1, 3.8, 0.24, 0.14, '#c99a63');
      }
      const sign = new Sign(3.5, 0.62, t.slots[s], { back: '#26303a', color: '#fbf4e6', max: 0.56, weight: 700 }, 130);
      sign.position.set(x, 0.42, z + 1.5);
      sign.rotation.x = -0.6;
      f.add(sign);
      game.things.add({
        name: `slot ${s}`, box: f.area(x, 0, z, 3.6, 1.2, 2.4), reach: 11,
        hint: () => (this.laid.has(s) || this.done ? null : game.held?.kind === 'block' ? t.put : t.empty),
        use: () => void this.put(s),
      });
    }
    for (const s of [-1, 1]) for (let i = 0; i < 5; i++) f.box(s * 9.4, 0.14, -2.6 - i * 2.75, 1.7, 0.28, 2.5, '#a5784a');
    // The whole instruction, behind the foundation.
    for (const s of [-1, 1]) {
      const post = box(0.3, 5.4, 0.3, '#7c543b');
      post.position.set(s * 4.7, 2.7, -14.7);
      this.frameOf.add(post);
    }
    const back = box(9.3, 4.7, 0.16, '#8d6247');
    back.position.set(0, 3.4, -14.7);
    this.whole = new Paper(8.9, 4.3, { back: '#fbf4e6', size: 0.07 }, 130);
    this.whole.position.set(0, 3.4, -14.6);
    this.frameOf.add(back, this.whole);
    this.frameOf.visible = false;
    f.add(this.frameOf);
    f.place();
  }

  private words(id: BlockId): string {
    return id in t.hollow ? t.hollow[id as Hollow] : text.six.projects[this.life.project.kind].blocks[id as Slot];
  }
  private make(id: BlockId, x: number, z: number, yaw: number): void {
    const { game, frame: f } = this;
    const group = new Group();
    const body = box(W, H, D, id in t.hollow ? '#d9c9ad' : '#d3c6ae');
    group.add(body);
    for (const back of [0, 1]) {
      const words = new Paper(W - 0.1, H - 0.1, { back: '#f6ead0', size: 0.2, middle: true, pad: 0.05 }, 130);
      words.show([line(this.words(id), 'bold')]);
      words.position.z = (back ? -1 : 1) * (D / 2 + 0.01);
      if (back) words.rotation.y = Math.PI;
      group.add(words);
    }
    const home = () => {
      group.position.set(x, 0.3 + H / 2, z);
      group.rotation.set(0, yaw, 0);
      group.scale.setScalar(1);
      f.add(group);
      game.stage.shadowsChanged();
    };
    home();
    const thing: Thing = {
      name: `block ${id}`, box: f.area(x, 0.2, z, D + 0.1, H + 0.1, W), solid: true, reach: 8,
      hint: () => (game.held?.id === id ? null : t.lift),
      use: () => {
        if (!this.busy) game.take({ kind: 'block', id, name: this.words(id), object: group, size: 0.16, putBack: home });
      },
    };
    game.things.add(thing);
    this.bricks.set(id, { id, group, home, thing });
  }
  private lay(s: Slot): void {
    const b = this.bricks.get(s);
    if (!b) return;
    const [x, z] = HOLES[s];
    this.laid.add(s);
    this.game.things.delete(b.thing);
    b.group.position.set(x, 0.66, z);
    b.group.rotation.set(0, 0, 0);
    b.group.scale.setScalar(1);
    this.frame.add(b.group);
    this.game.stage.shadowsChanged();
  }

  private async put(s: Slot): Promise<void> {
    const { game, frame: f } = this;
    const { held } = game;
    if (held?.kind !== 'block' || this.laid.has(s) || this.busy) return;
    const id = held.id as BlockId;
    const [x, z] = HOLES[s];
    this.busy = true;
    await throwFromHand(game, f.point(x, 0.7, z));
    const b = this.bricks.get(id)!;
    if (id in t.hollow) {
      game.things.delete(b.thing);
      game.sound.shatter();
      void burst(game, f.point(x, 0.9, z), '#d9c9ad', 18, 0.4, f.floor);
      this.bricks.delete(id);
      void this.tellNow(`base.${id}` as VoiceId);
    } else if (id !== s) {
      game.sound.no();
      b.home();
      void this.tellNow('base.place');
    } else {
      this.lay(s);
      game.sound.thump();
      if (this.laid.size === 1) void this.tellNow('base.fits');
      else game.sound.good();
      if (this.laid.size < SLOTS.length) this.next(2, t.left(SLOTS.length - this.laid.size));
      this.changed?.();
    }
    this.busy = false;
  }

  /** Word for word what the real AI was given for the test track. */
  private showWhole(): void {
    this.whole.show([line(t.whole, 'soft', { size: 0.85 }), ...instruction(this.life.project.kind, []).split('\n').map((s, i) => line(s, i === 1 ? 'bold' : 'plain', { above: 0.3 }))]);
    this.frameOf.visible = true;
  }

  protected override async lesson(): Promise<void> {
    LEFT.forEach((id, i) => this.make(id, -9.4, -2.6 - i * 2.75, Math.PI / 2));
    RIGHT.forEach((id, i) => this.make(id, 9.4, -2.6 - i * 2.75, -Math.PI / 2));
    if (this.done) {
      for (const s of SLOTS) this.lay(s);
      for (const b of [...this.bricks.values()]) if (b.id in t.hollow) {
        this.game.things.delete(b.thing);
        b.group.removeFromParent();
      }
      this.showWhole();
      return;
    }
    void this.tell('base.intro');
    while (this.laid.size < SLOTS.length) await new Promise<void>((ok) => (this.changed = ok));
    const { game } = this;
    game.sound.win();
    this.next(3, t.whole);
    this.showWhole();
    void game.tween(0.9, (k) => this.frameOf.scale.set(1, Math.max(0.01, k), 1));
    await this.tellNow('base.done');
    await this.quiz(text.six.quiz.base, 1);
    game.finish(this);
  }
}
