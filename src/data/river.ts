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
