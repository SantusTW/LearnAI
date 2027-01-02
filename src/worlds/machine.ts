/** Chapter 1: inside the machine. Eleven islands in a huge hall, and a train at the end. */
import { Boss } from '../rooms/boss.ts';
import { Build } from '../rooms/build.ts';
import { ChopperRoom } from '../rooms/chopper.ts';
import { City } from '../rooms/city.ts';
import { Feed } from '../rooms/feed.ts';
import { Hill } from '../rooms/hill.ts';
import { NextWord } from '../rooms/next-word.ts';
import { Ride } from '../rooms/ride.ts';
import { ShelfRoom } from '../rooms/shelf.ts';
import { Spots } from '../rooms/spots.ts';
import { Trust } from '../rooms/trust.ts';
import { Welcome } from '../rooms/welcome.ts';
import { Hall } from '../world/hall.ts';
import { MACHINE } from '../world/looks.ts';
import type { World } from './world.ts';

/** Far enough away that nobody sees the arena from the train. */
const TRAIN = 690;

export const machine: World = {
  look: MACHINE,
  size: [720, 50, 96],
  scenery: (scene, still) => new Hall(scene, still),
  view: { at: [18, 40, 77], to: [56, 24, 44] },
  rooms: (game) => {
    const boss = new Boss(game);
    const rooms = [
      new Welcome(game), new NextWord(game), new Feed(game), new Hill(game), new ChopperRoom(game), new City(game),
      new Spots(game), new ShelfRoom(game), new Trust(game), new Build(game), boss,
      new Ride(game, 1, { x: TRAIN, floor: 15, out: boss.platform, came: () => void boss.trainComes(true) }),
    ];
    (game.scenery as Hall).cables(rooms.flatMap((r) => (r.bridge ? [{ from: r.bridge[0], to: r.bridge[1], floor: r.bridgeFloor }] : [])));
    return rooms;
  },
  ready: async (game) => {
    await game.brains.loadTrained();
    (game.rooms.find((r) => r.id === 'nextWord') as NextWord).loaded();
  },
};
