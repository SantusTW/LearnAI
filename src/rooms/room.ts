import type { VoiceId } from '../text/lang.ts';
import type { Place } from '../ui/sound.ts';
import type { Card } from '../ui/ui.ts';
import type { Game, RoomLike } from '../world/game.ts';
import { FLOOR, layBridge } from '../world/land.ts';
import type { Crew } from '../world/workers.ts';

/** What all rooms share: steps, a finish, and a bridge to the next room. */
export abstract class Room implements RoomLike {
  abstract readonly id: string;
  abstract readonly name: string;
  abstract readonly card: Card | null;
  abstract readonly from: number;
  abstract readonly to: number;
  abstract readonly spawn: RoomLike['spawn'];
  /** Where the next bridge starts and ends, if there is a next room. */
  abstract readonly bridge: readonly [number, number] | null;
  /** Height the player walks on. */
  readonly bridgeFloor: number = FLOOR;
  readonly around: Place = 'hall';
  protected readonly game: Game;
  /** Beginnings of the recordings this room needs. */
  protected abstract readonly lines: readonly string[];
  protected step = 1;
  protected steps = 1;
  protected say = '';
  done = false;
  /** The little robots that work here. */
  crew: Crew | null = null;

  constructor(game: Game) {
    this.game = game;
  }

  get goal(): { text: string; step: number; steps: number } {
    return { text: this.done ? this.after : this.say, step: this.step, steps: this.steps };
  }
  protected abstract readonly after: string;

  /** A new step, with a short text of what to do. */
  protected next(step: number, say: string): void {
    if (step > this.step) this.game.sound.good();
    this.step = step;
    this.say = say;
  }
  /** In the train, nobody hears what is said outside. */
  private outLoud(how: 'say' | 'now', ids: VoiceId[]): Promise<void> {
    const { game } = this;
    const tell = () => game.tell(this.id, how, ...ids);
    return this.around !== 'train' && game.room.around === 'train' ? game.outside().then(tell) : tell();
  }
  /** After what is being said now. */
  protected tell(...ids: VoiceId[]): Promise<void> {
    return this.outLoud('say', ids);
  }
  /** Right now, because something just happened. */
  protected tellNow(...ids: VoiceId[]): Promise<void> {
    return this.outLoud('now', ids);
  }

  private started = false;
  enter(): void {
    if (this.started) return;
    this.started = true;
    for (const p of [...this.lines, `${this.id}.bot.`]) this.game.guide.prepare(p);
    void this.lesson();
  }
  /** The room from beginning to end. Starts when the player walks in for the first time. */
  protected async lesson(): Promise<void> {}

  update(_dt: number): void {}

  openWay(instantly: boolean): void {
    if (this.bridge) void layBridge(this.game, this.bridge[0], this.bridge[1], this.bridgeFloor, instantly);
  }
}

/** Looking along +x, the way all bridges lead. */
export const AHEAD = -Math.PI / 2;
