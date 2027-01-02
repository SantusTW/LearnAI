/** The quay between the places. Nothing to finish here: Pip shows the way, and the steamer gets ready. */
import type { HarbourLife } from '../../parts/harbour-life.ts';
import { station } from '../../parts/station.ts';
import { buildHarbour } from '../../places/harbour.ts';
import { text } from '../../text/lang.ts';
import type { Game, RoomLike } from '../../world/game.ts';
import { LOW } from '../../world/land.ts';
import { AHEAD, Room } from '../room.ts';

const t = text.three.way;

export class Quay extends Room {
  readonly id = 'quay';
  readonly name = t.name;
  readonly card = null;
  readonly passage = true;
  override readonly around = 'harbour';
  readonly from = 2;
  readonly to = 155;
  readonly spawn = { x: 16.5, y: LOW, z: 48.5, yaw: AHEAD };
  readonly bridge = null;
  protected readonly lines = ['harbour.'];
  protected readonly after = '';
  private readonly life: HarbourLife;
  private heard = false;

  constructor(game: Game, life: HarbourLife) {
    super(game);
    this.life = life;
    this.crew = buildHarbour(game, this);
    // The end of the story belongs to Rosa.
    this.crew.hushed = () => life.special !== null;
    station(game, life, 54.6);
  }

  /** Everything that belongs to no other room. */
  holds(x: number, z: number): boolean {
    return x < 160 && !this.game.rooms.some((r: RoomLike) => r !== this && r.holds?.(x, z));
  }
  override get goal(): { text: string; step: number; steps: number } {
    const { life } = this;
    return { text: this.heard || life.done ? life.after : t.start, step: life.done + 1, steps: life.places.length };
  }
  protected override async lesson(): Promise<void> {
    const { life } = this;
    if (life.done) return;
    const { pip } = life;
    const { spawn } = this;
    pip.face(spawn.x, spawn.z);
    this.game.sound.gull(0.07);
    await this.tell('harbour.hello');
    void pip.hop(2, 0.4);
    await this.tell('harbour.pip.hello');
    this.heard = true;
    life.lead(this.id);
  }
  override update(): void {
    this.life.mood();
  }
}
