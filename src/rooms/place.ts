/** What the places of the village and of the harbour share. */
import type { Story } from '../parts/story.ts';
import { Frame, type Plot } from '../places/frame.ts';
import { PushButton } from '../parts/parts.ts';
import { askQuestion, type Question } from '../parts/quiz.ts';
import type { VoiceId } from '../text/lang.ts';
import type { Place as Around } from '../ui/sound.ts';
import type { Card } from '../ui/ui.ts';
import type { Game } from '../world/game.ts';
import { LOW } from '../world/land.ts';
import { Room } from './room.ts';

/** Half the width of a place, and where it begins and ends, seen from its first step. */
const HALF = 12.5;
const DEEP = 17;
const NEAR = 3.2;

export interface PlaceInfo {
  id: string;
  name: string;
  card: Card | null;
  plot: Plot;
  steps: number;
  /** What to do first. */
  say: string;
}

export abstract class Place<S extends Story = Story> extends Room {
  readonly id: string;
  readonly name: string;
  readonly card: Card | null;
  override readonly around: Around;
  readonly from: number;
  readonly to: number;
  readonly spawn;
  readonly bridge = null;
  protected readonly lines: readonly string[];
  readonly frame: Frame;
  protected readonly life: S;
  /** Where Pip waits, seen from the player's first step. */
  readonly pipAt: readonly [number, number] = [-9.5, -3.5];

  constructor(game: Game, life: S, info: PlaceInfo) {
    super(game);
    this.life = life;
    this.around = life.around;
    this.id = info.id;
    this.name = info.name;
    this.card = info.card;
    this.steps = info.steps;
    this.say = info.say;
    this.lines = [`${info.id}.`, `quiz.${info.id}.`];
    const { plot } = info;
    this.frame = new Frame(game, plot, LOW);
    this.spawn = { x: plot.x, y: LOW, z: plot.z, yaw: plot.yaw, pitch: 0.1 };
    const ends = [this.frame.at(-HALF, NEAR), this.frame.at(HALF, -DEEP)];
    this.from = Math.min(...ends.map((e) => e[0]));
    this.to = Math.max(...ends.map((e) => e[0]));
  }
  protected get after(): string {
    return this.life.after;
  }
  holds(x: number, z: number): boolean {
    const [a, b] = this.frame.inside(x, z);
    return Math.abs(a) <= HALF && b <= NEAR && b >= -DEEP;
  }

  protected button(x: number, z: number, label: string, color: string, press: () => void): PushButton {
    const [a, b] = this.frame.at(x, z);
    const p = new PushButton(this.game, a, LOW, b, label, color, press);
    p.show(false);
    return p;
  }
  /** Shows a button until it is pressed. */
  protected pressed(b: { button: PushButton; done: (() => void) | null }): Promise<void> {
    b.button.show(true);
    return new Promise((ok) => (b.done = ok));
  }
  protected knob(x: number, z: number, label: string, color = '#d0714f'): { button: PushButton; done: (() => void) | null } {
    const b = { button: null as unknown as PushButton, done: null as (() => void) | null };
    b.button = this.button(x, z, label, color, () => {
      const { done } = b;
      b.done = null;
      b.button.show(false);
      done?.();
    });
    return b;
  }

  private back: (() => void)[] = [];
  /** Waits until the player is here, in case they went for a walk. */
  protected here(): Promise<void> {
    return this.game.room === this ? Promise.resolve() : new Promise((ok) => this.back.push(ok));
  }
  /** Nobody hears about this place while they are at another one. */
  protected override async tell(...ids: VoiceId[]): Promise<void> {
    await this.here();
    await super.tell(...ids);
  }
  protected override async tellNow(...ids: VoiceId[]): Promise<void> {
    await this.here();
    await super.tellNow(...ids);
  }
  protected async quiz(q: Question, lift = 0): Promise<void> {
    await this.here();
    await askQuestion(this.game, this.id, q, lift);
  }
  override enter(): void {
    this.life.arrive(this);
    super.enter();
  }
  override update(_dt: number): void {
    this.life.mood();
    for (const ok of this.back.splice(0)) ok();
  }
  override openWay(instantly: boolean): void {
    this.life.finished(this, instantly);
  }
}
