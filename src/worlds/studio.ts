/** Chapter 4: a film studio at night, and a case to solve. All places lie along the street, in any order. */
import { StudioLife } from '../parts/studio-life.ts';
import { Booth } from '../rooms/four/booth.ts';
import { Call } from '../rooms/four/call.ts';
import { Camera } from '../rooms/four/camera.ts';
import { Copycat } from '../rooms/four/copycat.ts';
import { Darkroom } from '../rooms/four/darkroom.ts';
import { Evidence } from '../rooms/four/evidence.ts';
import { Lot } from '../rooms/four/lot.ts';
import { Propstore } from '../rooms/four/propstore.ts';
import { Seal } from '../rooms/four/seal.ts';
import { easel } from '../ai/easel.ts';
import { PLATFORM } from '../parts/station.ts';
import { Ride } from '../rooms/ride.ts';
import { NIGHT } from '../world/looks.ts';
import { Skyline } from '../world/skyline.ts';
import type { World } from './world.ts';

/** Far enough away that nobody sees the studio from the train. */
const TRAIN = 290;

export function studio(): World {
  let life: StudioLife;
  return {
    look: NIGHT,
    size: [TRAIN + 20, 50, 96],
    scenery: (scene, still) => new Skyline(scene, still),
    view: { at: [22, 31, 74], to: [70, 15, 34] },
    rooms: (game) => {
      game.atEnd.add(() => easel.end());
      life = new StudioLife(game);
      const lot = new Lot(game, life);
      life.places = [new Darkroom(game, life), new Propstore(game, life), new Camera(game, life), new Booth(game, life), new Evidence(game, life), new Seal(game, life), new Call(game, life), new Copycat(game, life)];
      return [lot, ...life.places, new Ride(game, 4, { x: TRAIN, floor: 15, out: PLATFORM })];
    },
    ready: () => life.begin(),
  };
}
