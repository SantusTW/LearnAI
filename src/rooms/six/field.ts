/** The open field between the places. Nothing to finish here: Pip shows the way, and the road grows. */
import { addressOf } from '../../chapters.ts';
import { CoffeeStand } from '../../parts/coffee.ts';
import type { LandLife } from '../../parts/land-life.ts';
import { boxAt } from '../../parts/parts.ts';
import { DOOR, makeTrain } from '../../parts/train.ts';
import { buildField } from '../../places/openfield.ts';
import { text } from '../../text/lang.ts';
import { TRACK } from '../../world/countryside.ts';
import type { Game, RoomLike } from '../../world/game.ts';
import { LOW } from '../../world/land.ts';
import { floatingSign } from '../../world/signs.ts';
import { AHEAD, Room } from '../room.ts';

const t = text.six.way;

export class Field extends Room {
  readonly id = 'field';
  readonly name = t.name;
  readonly card = null;
  readonly passage = true;
  override readonly around = 'field';
  readonly from = 2;
  readonly to = Infinity;
  readonly spawn = { x: 16.5, y: LOW, z: 48.5, yaw: AHEAD };
  readonly bridge = null;
  protected readonly lines = ['field.'];
  protected readonly after = '';
  private readonly life: LandLife;
  private heard = false;

  constructor(game: Game, life: LandLife) {
    super(game);
    this.life = life;
    this.crew = buildField(game, this);
    // The end of the story belongs to those who sit at the table.
    this.crew.hushed = () => life.special !== null;
    const train = makeTrain();
    train.rotation.y = -Math.PI / 2;
    train.position.set(TRACK, LOW, 48.5);
    game.stage.scene.add(train);
    // This is the last stop. The train leads back to the map, and from there to every chapter.
    game.things.add({
      name: 'train', box: boxAt(TRACK, LOW, 48.5 + DOOR, 2.9, 4.4, 7), reach: 12, hint: () => (life.next || life.special ? null : t.board),
      use: () => {
        game.sound.door();
        location.assign(addressOf(game.chapter.id));
      },
    });
    const sign = floatingSign(t.board, 0.7, { back: '#edc35a', weight: 700 });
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
    return !this.game.rooms.some((r: RoomLike) => r !== this && r.holds?.(x, z));
  }
  override get goal(): { text: string; step: number; steps: number } {
    const { life } = this;
    return { text: this.heard || life.done ? life.after : t.start, step: life.done + 1, steps: life.places.length };
  }
  protected override async lesson(): Promise<void> {
    const { life } = this;
    if (life.done) return;
    const { pip } = life;
    pip.face(this.spawn.x, this.spawn.z);
    await this.tell('field.hello');
    void pip.hop(2, 0.4);
    await this.tell('field.pip.hello');
    this.heard = true;
    life.lead(this.id);
  }
  override update(): void {
    this.life.mood();
  }
}
