/** Chapter 5: a town that decides how it wants to live with AI. The year goes by with every decision. */
import { TownLife } from '../parts/town-life.ts';
import { Court } from '../rooms/five/court.ts';
import { Files } from '../rooms/five/files.ts';
import { Glass } from '../rooms/five/glass.ts';
import { Meeting } from '../rooms/five/meeting.ts';
import { Mirror } from '../rooms/five/mirror.ts';
import { Open } from '../rooms/five/open.ts';
import { Power } from '../rooms/five/power.ts';
import { Streets } from '../rooms/five/streets.ts';
import { Tasks } from '../rooms/five/tasks.ts';
import { PLATFORM } from '../parts/station.ts';
import { Ride } from '../rooms/ride.ts';
import { TOWN } from '../world/looks.ts';
import { Riverland } from '../world/riverland.ts';
import type { World } from './world.ts';

/** Far enough away that nobody sees the town from the train. */
const TRAIN = 290;

export function town(): World {
  let life: TownLife;
  let land: Riverland;
  return {
    look: TOWN,
    size: [TRAIN + 20, 50, 98],
    scenery: (scene, still) => (land = new Riverland(scene, still)),
    view: { at: [18, 29, 80], to: [72, 15, 34] },
    rooms: (game) => {
      life = new TownLife(game, land);
      const streets = new Streets(game, life);
      life.places = [new Glass(game, life), new Files(game, life), new Mirror(game, life), new Power(game, life), new Tasks(game, life), new Open(game, life), new Court(game, life), new Meeting(game, life)];
      land.plant();
      return [streets, ...life.places, new Ride(game, 5, { x: TRAIN, floor: 15, out: PLATFORM })];
    },
    ready: () => life.begin(),
  };
}
