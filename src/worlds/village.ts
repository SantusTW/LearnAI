/** Chapter 2: the village, where a party is prepared. All places lie around the streets, in any order. */
import { VillageLife } from '../parts/village-life.ts';
import { PLATFORM } from '../parts/station.ts';
import { Ride } from '../rooms/ride.ts';
import { Background } from '../rooms/two/background.ts';
import { Desk } from '../rooms/two/desk.ts';
import { Gaps } from '../rooms/two/gaps.ts';
import { Letter } from '../rooms/two/letter.ts';
import { Magic } from '../rooms/two/magic.ts';
import { Show } from '../rooms/two/show.ts';
import { Steps } from '../rooms/two/steps.ts';
import { Twister } from '../rooms/two/twister.ts';
import { Way } from '../rooms/two/way.ts';
import { Countryside } from '../world/countryside.ts';
import { COUNTRY } from '../world/looks.ts';
import type { World } from './world.ts';

/** Far enough away that nobody sees the village from the train. */
const TRAIN = 290;

export function village(): World {
  let life: VillageLife;
  return {
    look: COUNTRY,
    size: [TRAIN + 20, 50, 96],
    scenery: (scene, still) => new Countryside(scene, still),
    view: { at: [22, 31, 74], to: [66, 17, 44] },
    rooms: (game) => {
      life = new VillageLife(game);
      const way = new Way(game, life);
      life.places = [
        new Gaps(game, life), new Background(game, life), new Show(game, life), new Letter(game, life),
        new Steps(game, life), new Magic(game, life), new Desk(game, life), new Twister(game, life),
      ];
      return [way, ...life.places, new Ride(game, 2, { x: TRAIN, floor: 15, out: PLATFORM })];
    },
    ready: () => life.begin(),
  };
}
