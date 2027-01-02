/** Chapter 3: the harbour, where an old steamer gets ready for the sea. All places lie along the quay, in any order. */
import { HarbourLife } from '../parts/harbour-life.ts';
import { PLATFORM } from '../parts/station.ts';
import { Ride } from '../rooms/ride.ts';
import { Archive } from '../rooms/three/archive.ts';
import { Bottle } from '../rooms/three/bottle.ts';
import { Cargo } from '../rooms/three/cargo.ts';
import { Crane } from '../rooms/three/crane.ts';
import { Lookout } from '../rooms/three/lookout.ts';
import { Nonstop } from '../rooms/three/nonstop.ts';
import { Plug } from '../rooms/three/plug.ts';
import { Quay } from '../rooms/three/quay.ts';
import { Stamp } from '../rooms/three/stamp.ts';
import { COAST } from '../world/looks.ts';
import { Seaside } from '../world/seaside.ts';
import type { World } from './world.ts';

/** Far enough away that nobody sees the harbour from the train. */
const TRAIN = 290;

export function harbour(): World {
  let life: HarbourLife;
  return {
    look: COAST,
    size: [TRAIN + 20, 50, 96],
    scenery: (scene, still) => new Seaside(scene, still),
    view: { at: [24, 30, 78], to: [70, 15, 28] },
    rooms: (game) => {
      life = new HarbourLife(game);
      const quay = new Quay(game, life);
      const crane = new Crane(game, life);
      life.clearView = () => void crane.slate.sink();
      life.places = [new Lookout(game, life), crane, new Cargo(game, life), new Plug(game, life), new Archive(game, life), new Bottle(game, life), new Stamp(game, life), new Nonstop(game, life)];
      return [quay, ...life.places, new Ride(game, 3, { x: TRAIN, floor: 15, out: PLATFORM })];
    },
    ready: () => life.begin(),
  };
}
