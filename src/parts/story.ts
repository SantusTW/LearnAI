/** What holds the places of an outdoor world together: Pip shows the way, in the order of the story. */
import type { Place } from '../rooms/place.ts';
import type { VoiceId } from '../text/lang.ts';
import type { Place as Around } from '../ui/sound.ts';
import type { Game } from '../world/game.ts';
import { LOW } from '../world/land.ts';
import type { Figure } from './pip.ts';

/** Pip walks in the middle of the street, on one side on the way out and on the other on the way in. */
const LANES = { north: 47, south: 50 } as const;

export interface StoryInfo {
  around: Around;
  pip: Figure;
  /** What Pip says on the way to a place. */
  calls: Partial<Record<string, VoiceId>>;
  /** What to do while nobody is in the middle of a lesson, and when everything is done. */
  follow: (place: string) => string;
  train: string;
}

export abstract class Story {
  readonly pip: Figure;
  readonly around: Around;
  places: Place[] = [];
  /** Instead of the next place, for the end of the story. */
  special: string | null = null;
  protected readonly game: Game;
  private readonly info: StoryInfo;
  private target: Place | null = null;

  constructor(game: Game, info: StoryInfo) {
    this.game = game;
    this.info = info;
    this.pip = info.pip;
    this.around = info.around;
  }

  get done(): number {
    return this.places.filter((p) => p.done).length;
  }
  get next(): Place | undefined {
    return this.places.find((p) => !p.done);
  }
  /** What to do now, as long as nobody is in the middle of a lesson. */
  get after(): string {
    return this.special ?? (this.next ? this.info.follow(this.next.name) : this.info.train);
  }
  /** The time of day. Runs with every frame. */
  abstract mood(): void;
  /** Everything is finished already: where everybody stands then. */
  protected abstract over(): void;
  /** What a finished place changes in the world. */
  protected abstract show(p: Place, instantly: boolean): void;

  /** After saved progress is back: Pip waits where the story goes on. */
  begin(): void {
    const { next } = this;
    if (this.done === 0) return;
    this.target = next ?? null;
    if (next) this.pip.put(...this.spot(next)).face(next.spawn.x, next.spawn.z);
    else this.over();
  }
  private spot(p: Place): [number, number, number] {
    const [x, z] = p.frame.at(...p.pipAt);
    return [x, LOW, z];
  }

  /** Pip calls, and walks to the next place. It waits when the player stays behind. */
  lead(from: string): void {
    const { next, game } = this;
    if (!next) return;
    const call = this.info.calls[next.id];
    if (call) void game.tell(from, 'say', call);
    void this.go(next);
  }
  private async go(to: Place): Promise<void> {
    if (this.target === to) return;
    this.target = to;
    const { pip, game } = this;
    const start = this.places.find((p) => p.holds(pip.at.x, pip.at.z));
    const way: [number, number][] = [];
    const lane = (p: Place) => (p.spawn.z < 48 ? LANES.north : LANES.south);
    const gate = (p: Place) => p.frame.at(0, 4);
    if (start) way.push(gate(start), [gate(start)[0], lane(start)]);
    else way.push([pip.at.x, LANES.north]);
    way.push([gate(to)[0], lane(to)], gate(to));
    const [x, z] = gate(to);
    const far = (a: { x: number; z: number }) => Math.hypot(a.x - x, a.z - z);
    await pip.walk(way, 6, () => pip.at.distanceTo(game.player.at) > 12 && far(pip.at) < far(game.player.at) && !to.holds(game.player.at.x, game.player.at.z));
    if (this.target === to) await this.settle(to);
  }
  private async settle(p: Place): Promise<void> {
    const [x, , z] = this.spot(p);
    await this.pip.walk([[x, z]], 6);
    this.pip.face(p.spawn.x, p.spawn.z);
  }

  /** The player is at this place. Pip comes along, wherever it is. */
  arrive(p: Place): void {
    const at = this.spot(p);
    const { pip } = this;
    if (this.target === p && pip.at.distanceTo(this.game.player.at) < 16) return;
    this.target = p;
    if (Math.hypot(pip.at.x - at[0], pip.at.z - at[2]) > 14) pip.put(...p.frame.at(-6, 3.4).flatMap((v, i) => (i ? [LOW, v] : [v])) as [number, number, number]);
    void this.settle(p);
  }
  /** Resolves when the player is this close to a point. */
  protected near(x: number, z: number, far: number): Promise<void> {
    const { game } = this;
    return new Promise((ok) => {
      const look = () => {
        if (Math.hypot(game.player.at.x - x, game.player.at.z - z) > far) return;
        game.everyFrame.delete(look);
        ok();
      };
      game.everyFrame.add(look);
    });
  }
  finished(p: Place, instantly: boolean): void {
    this.show(p, instantly);
    if (!instantly) this.lead(p.id);
  }
}
