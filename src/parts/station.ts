/** The little train at the station of an outdoor world. Everybody may get on, and the train decides where it goes. */
import { text } from '../text/lang.ts';
import { TRACK } from '../world/countryside.ts';
import type { Game, RoomLike } from '../world/game.ts';
import { LOW } from '../world/land.ts';
import { floatingSign } from '../world/signs.ts';
import { CoffeeStand } from './coffee.ts';
import { boxAt } from './parts.ts';
import type { Story } from './story.ts';
import { DOOR, makeTrain } from './train.ts';

/** Where the train stands, and where somebody stands who gets off. */
const Z = 48.5;
export const PLATFORM: RoomLike['spawn'] = { x: 11, y: LOW, z: Z, yaw: -Math.PI / 2 };

/** The sign that says "get on". */
export function trainSign(): ReturnType<typeof floatingSign> {
  return floatingSign(text.rides.on, 0.7, { back: '#edc35a', weight: 700 });
}
export function getOn(game: Game): void {
  game.sound.door();
  game.goTo(game.rooms.find((r) => r.id === `ride${game.chapter.id}`)!);
}

/** `coffee` is how far along the platform the coffee stand is. It comes at the end of the story, together with the sign at the train. */
export function station(game: Game, life: Story, coffee: number): void {
  const train = makeTrain();
  // It stands at the platform with its door to the village.
  train.rotation.y = -Math.PI / 2;
  train.position.set(TRACK, LOW, Z);
  game.stage.scene.add(train);
  // In the middle of the end of a story, nobody leaves.
  game.things.add({ name: 'train', box: boxAt(TRACK, LOW, Z + DOOR, 2.9, 4.4, 7), reach: 12, hint: () => (life.special ? null : text.rides.on), use: () => getOn(game) });
  const sign = trainSign();
  sign.position.set(TRACK + 2, LOW + 5.2, Z + DOOR);
  sign.visible = false;
  game.stage.scene.add(sign);
  const stand = new CoffeeStand(game, 15.2, LOW, coffee, true);
  game.everyFrame.add(() => {
    const over = !life.next && !life.special;
    if (over === sign.visible) return;
    sign.visible = over;
    stand.show(over);
  });
}
