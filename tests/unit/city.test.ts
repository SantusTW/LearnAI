import { describe, expect, it } from 'vitest';
import city from '../../src/data/wordcity.json';
import { text } from '../../src/text/en.ts';

const near = (word: string) => city.words.find((w) => w.w === word)?.near ?? [];
const groupOf = (word: string) => city.groups[city.words.find((w) => w.w === word)!.g];

/** What the guide says about the city has to be true in the real data. */
describe('the word city', () => {
  it.each([
    ['puppy', ['dog']],
    ['violin', ['piano', 'guitar']],
    ['queen', ['princess', 'king', 'crown']],
    ['apple', ['software', 'computer']],
    ['doctor', ['nurse']],
  ])('has the neighbours of "%s" that the guide names', (word, neighbours) => {
    for (const n of neighbours) expect(near(word)).toContain(n);
  });
  it('puts "apple" next to computers, not next to fruit', () => {
    expect(near('apple').slice(0, 3).map(groupOf)).not.toContain('fruit');
  });
  it('has as many words as the card says', () => {
    expect(text.cards.city.real).toContain(`${city.words.length} words`);
  });
});
