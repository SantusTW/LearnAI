/** "Feed it" is about reading, so it is a library. All of it stays away from what the player has to do. */
import type { Decor } from '../world/decor.ts';
import { armchair, bookPile, bookshelf, hangingLamp, ladder, table } from '../world/props.ts';
import type { Crew } from '../world/workers.ts';

/** The lines on which the shelves stand. */
const LEFT = 30;
const RIGHT = 66;

export function library(d: Decor): Crew {
  const { boxes, glow, floor } = d;
  const { grid } = d.game;
  // Shelves along both sides, with windows between them that look out into the hall.
  [[71, 77], [81, 87], [91, 97]].forEach(([from, to], i) => {
    bookshelf(grid, boxes, { along: 'x', from: from!, to: to!, at: LEFT, side: 1, floor, rows: 7, seed: 40 + i });
    bookshelf(grid, boxes, { along: 'x', from: from!, to: to!, at: RIGHT, side: -1, floor, rows: 7, seed: 50 + i });
  });
  for (const z of [LEFT, RIGHT]) for (const x of [78, 88]) {
    d.fill(x, 0, z, x + 2, 8, z, 'barrier');
    d.fill(x, 0, z, x + 2, 0, z, 'walnut');
    d.fill(x, 7, z, x + 2, 7, z, 'copper');
  }
  for (const [from, to, seed] of [[34, 43, 61], [54, 62, 62]] as const) bookshelf(grid, boxes, { along: 'z', from, to, at: 99, side: -1, floor, rows: 5, seed });
  ladder(boxes, 74.5, LEFT + 2.75, -1, floor, 8);
  ladder(boxes, 85.5, RIGHT - 1.75, 1, floor, 8);
  ladder(boxes, 94.5, LEFT + 2.75, -1, floor, 8);
  for (const x of [76, 92]) for (const z of [36.5, 60.5]) hangingLamp(boxes, glow, x, floor + 9, z, 94);

  // Left of the entrance somebody puts stamps into new books, on the right is a corner for reading.
  table(grid, boxes, glow, 72, floor, 38, 3, 1.1, 1.2);
  bookPile(boxes, 70.9, floor + 0.9, 38, 5, 3);
  armchair(grid, d.group, 72.5, floor, 59.5, 2.5, '#4a9c95');
  table(grid, boxes, glow, 74.5, floor, 60.5, 0.9, 0.9, 0);
  for (const [x, z, n] of [[70.6, 60.9, 7], [71.3, 62.2, 4], [82.6, 34.6, 6], [89.4, 62.7, 8], [96.4, 33.4, 5]] as const) bookPile(boxes, x, floor, z, n, Math.round(x * 7));

  return d.finish([
    // Brings books to the shelves and climbs up with each of them.
    { color: '#4a9c95', way: [
      { x: 79.5, z: 35.2, wait: 2.5, face: [79.5, 30], load: 'book' }, { x: 74.5, z: 34.6 }, { x: 74.5, z: LEFT + 3.1, face: [74.5, 30], wait: 0.3 },
      { x: 74.5, z: LEFT + 2.72, y: 5.2, face: [74.5, 30], wait: 3.5, doing: 'sort' }, { x: 74.5, z: LEFT + 3.1, face: [74.5, 30], load: null, wait: 0.3 }, { x: 76, z: 34.8 },
    ] },
    // Pushes a cart full of books along the left shelves.
    { color: '#d0714f', speed: 0.9, way: [{ x: 84, z: 36.4, wait: 4, face: [84, 30], load: 'cart' }, { x: 94, z: 36.4, wait: 5, face: [94, 30] }, { x: 89, z: 34.4, wait: 3 }] },
    { color: '#edc35a', sits: true, way: [{ x: 72.5, z: 59.45, y: 0.16, face: [75, 56], wait: Infinity, doing: 'read' }] },
    { color: '#6c86b8', way: [{ x: 72, z: 36.8, face: [72, 42], wait: Infinity, doing: 'stamp' }] },
    // Sweeps the floor on the right.
    { color: '#8aa95c', speed: 0.8, way: [{ x: 78, z: 62.4, wait: 1.5, load: 'broom' }, { x: 84, z: 61.2 }, { x: 93, z: 62.4, wait: 1.5 }, { x: 86, z: 60.4 }] },
  ]);
}
