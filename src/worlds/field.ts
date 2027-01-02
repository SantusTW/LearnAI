/** Chapter 6: an open field at the end of the line, where the player builds something of their own. */
import { LandLife } from '../parts/land-life.ts';
import { PLATFORM } from '../parts/station.ts';
import { Ride } from '../rooms/ride.ts';
import { Base } from '../rooms/six/base.ts';
import { Field } from '../rooms/six/field.ts';
import { IdeaPlace } from '../rooms/six/idea.ts';
import { Market } from '../rooms/six/market.ts';
import { Plan } from '../rooms/six/plan.ts';
import { Repair } from '../rooms/six/repair.ts';
import { Shed } from '../rooms/six/shed.ts';
import { Table } from '../rooms/six/table.ts';
import { Track } from '../rooms/six/track.ts';
import { FIELD } from '../world/looks.ts';
import { Meadows } from '../world/meadows.ts';
import type { World } from './world.ts';

/** Far enough away that nobody sees the field from the train. */
const TRAIN = 290;

export function field(): World {
  let life: LandLife;
  return {
    look: FIELD,
    size: [TRAIN + 20, 50, 98],
    scenery: (scene, still) => new Meadows(scene, still),
    view: { at: [12, 25, 78], to: [74, 15, 30] },
    rooms: (game) => {
      life = new LandLife(game);
      const open = new Field(game, life);
      life.places = [new IdeaPlace(game, life), new Shed(game, life), new Base(game, life), new Track(game, life), new Repair(game, life), new Market(game, life), new Plan(game, life), new Table(game, life)];
      return [open, ...life.places, new Ride(game, 6, { x: TRAIN, floor: 15, out: PLATFORM })];
    },
    ready: () => life.begin(),
  };
}
