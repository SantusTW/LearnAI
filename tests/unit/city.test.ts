import { describe, expect, it } from 'vitest';
import { pack, text } from '../../src/text/lang.ts';
import { districts } from '../../src/places/streets.ts';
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

describe('the streets of the word city', () => {
  const list = districts(city, pack.props.streets);
  it('have a name for every group of words, each a different one', () => {
    for (const g of city.groups) expect(pack.props.streets[g], g).toBeTruthy();
    expect(new Set(Object.values(pack.props.streets)).size).toBe(city.groups.length);
    expect(new Set(list.map((d) => d.group)).size).toBe(city.groups.length);
  });
  it('lead to most of the lost words: their neighbours live around the sign', () => {
    for (const { w, like } of city.lost) {
      const best = Object.entries(like).sort((a, b) => b[1] - a[1]).slice(0, 5).map(([n]) => city.words.find((h) => h.w === n)!);
      const home = city.words.find((h) => h.w === w)!;
      const own = list.filter((d) => d.group === home.g);
      const away = Math.min(...own.map((d) => Math.hypot(d.x - home.x, d.z - home.z)));
      expect(away, w).toBeLessThan(5);
      expect(best.filter((h) => h.g === home.g).length, w).toBeGreaterThan(1);
    }
  });
});
