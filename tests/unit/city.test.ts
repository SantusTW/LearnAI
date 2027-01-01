import { describe, expect, it } from 'vitest';
import { pack, text } from '../../src/text/lang.ts';
import { facts } from './facts.ts';

const { city } = pack;

const near = (word: string) => city.words.find((w) => w.w === word)?.near ?? [];
const groupOf = (word: string) => city.groups[city.words.find((w) => w.w === word)!.g];

/** What the guide says about the city has to be true in the real data. */
describe('the word city', () => {
  it.each(facts.neighbours)('has the neighbours of "%s" that the guide names', (word, neighbours) => {
    for (const n of neighbours) expect(near(word)).toContain(n);
  });
  it('puts the word of the riddle next to its other meaning', () => {
    const { first, not } = facts.riddle;
    expect(near(pack.props.riddle).slice(0, 2).sort()).toEqual(first);
    expect(city.groups).toContain(not);
    expect(near(pack.props.riddle).slice(0, 3).map(groupOf)).not.toContain(not);
  });
  it('has as many words as the card says', () => {
    expect(text.cards.city.real).toContain(`${city.words.length} `);
  });
});
