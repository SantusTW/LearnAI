/** The streets of the town. Nothing to finish here: Pip shows the way, and the year goes by. */
import { CoffeeStand } from '../../parts/coffee.ts';
import { boxAt } from '../../parts/parts.ts';
import type { TownLife } from '../../parts/town-life.ts';
import { DOOR, makeTrain } from '../../parts/train.ts';
import { buildTown } from '../../places/rivertown.ts';
import { text } from '../../text/lang.ts';
import { TRACK } from '../../world/countryside.ts';
import type { Game, RoomLike } from '../../world/game.ts';
import { LOW } from '../../world/land.ts';
import { floatingSign } from '../../world/signs.ts';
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
  private readonly train = makeTrain();
  private heard = false;

  constructor(game: Game, life: TownLife) {
    super(game);
    this.life = life;
    this.crew = buildTown(game, this, life.land);
    // The end of the story belongs to Pip.
    this.crew.hushed = () => life.special !== null;
    this.train.rotation.y = -Math.PI / 2;
    this.train.position.set(TRACK, LOW, 48.5);
    game.stage.scene.add(this.train);
    game.things.add({
      name: 'train', box: boxAt(TRACK, LOW, 48.5 + DOOR, 2.9, 4.4, 7), reach: 12, hint: () => (life.next || life.special ? null : text.rides.on),
      use: () => {
        game.sound.door();
        game.goTo(game.rooms.find((r) => r.id === 'ride5')!);
      },
    });
    const sign = floatingSign(text.rides.on, 0.7, { back: '#edc35a', weight: 700 });
    sign.position.set(TRACK + 2, LOW + 5.2, 48.5 + DOOR);
    sign.visible = false;
    game.stage.scene.add(sign);
    const coffee = new CoffeeStand(game, 15.2, LOW, 56.4, true);
    game.everyFrame.add(() => {
      const over = !life.next && !life.special;
      if (over === sign.visible) return;
      sign.visible = over;
      coffee.show(over);
    });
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
