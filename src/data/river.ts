/**
 * What floats down the river of words: everyday requests, as people type them into a chat AI.
 * A bar shows where a real chopper cuts a word. A test compares this with the real one.
 */
import { pack } from '../text/lang.ts';

/** All words in the order in which they float by, each as a list of its pieces. */
export const riverWords = (): string[][] => pack.props.river.flatMap((s) => s.split(' ').map((w) => w.split('|')));
