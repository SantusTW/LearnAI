/** What the writers of the books need, in every language. */
import { pick, type Rng } from '../ai/rng.ts';

export type Story = (r: Rng) => string[];
/** Options listed more often are more likely, which gives the pillars different heights. */
export const one = (r: Rng, options: string): string => pick(r, options.split('|')).trim();
