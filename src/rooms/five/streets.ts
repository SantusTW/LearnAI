/** The streets of the town. Nothing to finish here: Pip shows the way, and the year goes by. */
import type { TownLife } from '../../parts/town-life.ts';
import { station } from '../../parts/station.ts';
import { buildTown } from '../../places/rivertown.ts';
import { text } from '../../text/lang.ts';
import type { Game, RoomLike } from '../../world/game.ts';
import { LOW } from '../../world/land.ts';
import { AHEAD, Room } from '../room.ts';

const t = text.five.way;

export class Streets extends Room {
  readonly id = 'town';
  readonly name = t.name;
  readonly card = null;
  readonly passage = true;
  override readonly around = 'town';
  readonly from = 2;
  readonly to = 165;
  readonly spawn = { x: 16.5, y: LOW, z: 48.5, yaw: AHEAD };
  readonly bridge = null;
  protected readonly lines = ['town.'];
  protected readonly after = '';
  private readonly life: TownLife;
  private heard = false;

  constructor(game: Game, life: TownLife) {
    super(game);
    this.life = life;
    this.crew = buildTown(game, this, life.land);
    // The end of the story belongs to Pip.
    this.crew.hushed = () => life.special !== null;
    station(game, life, 56.4);
  }

  /** Everything that belongs to no other room. */
  holds(x: number, z: number): boolean {
    return x < 170 && !this.game.rooms.some((r: RoomLike) => r !== this && r.holds?.(x, z));
  }
  override get goal(): { text: string; step: number; steps: number } {
    const { life } = this;
    return { text: this.heard || life.done ? life.after : t.start, step: life.done + 1, steps: life.places.length };
  }
  protected override async lesson(): Promise<void> {
    const { life } = this;
    if (life.done) return;
    const { pip, mayor } = life;
    const { spawn } = this;
    for (const f of [pip, mayor]) f.face(spawn.x, spawn.z);
    await this.tell('town.hello', 'town.mayor.hello');
    void pip.hop(2, 0.4);
    await this.tell('town.pip.hello');
    this.heard = true;
    life.lead(this.id);
  }
  override update(): void {
    this.life.mood();
  }
}
