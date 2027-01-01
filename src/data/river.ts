/**
 * What floats down the river of words: everyday requests, as people type them into a chat AI.
 * A bar shows where a real chopper cuts a word. A test compares this with the real one.
 */
export const RIVER = [
  'Write a l|ull|aby about p|enguins',
  'Why does a thunder|storm make so much noise',
  'Tell me a story about a cater|pillar',
  'What helps against tooth|ache',
  'Plan a trip to see volcan|oes and rain|bows',
] as const;

/** All words in the order in which they float by, each as a list of its pieces. */
export const riverWords = (): string[][] => RIVER.flatMap((s) => s.split(' ').map((w) => w.split('|')));

/** Pieces with their real numbers, as a real chat AI gets to see them. On the crates of the chopper. */
export const PARCELS: readonly (readonly [string, number])[] = [
  ['thunder', 37943], ['storm', 27511], ['cater', 29068], ['pillar', 77602], ['snow', 12056], ['man', 1543], ['sun', 7160], ['flower', 39853],
  ['butterfly', 56269], ['rain', 11422], ['bows', 55631], ['tooth', 26588], ['ache', 1815],
];
