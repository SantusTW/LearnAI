import { expect, it } from 'vitest';
import { Brain } from '../../src/ai/brain.ts';
import { voiceOf, type BookId } from '../../src/data/books.ts';

it('sounds only like the books it has read', () => {
  const speech = (books: BookId[]) => {
    const b = new Brain(4);
    books.forEach((x) => b.give(x));
    b.study(250);
    return voiceOf(Array.from({ length: 12 }, () => b.say('', 30, 0.8)).join(' '));
  };
  expect(speech(['pirate']).pirate).toBeGreaterThan(0.95);
  expect(speech(['farm']).farm).toBeGreaterThan(0.95);
  const both = speech(['farm', 'pirate']);
  expect(both.farm).toBeGreaterThan(0.1);
  expect(both.pirate).toBeGreaterThan(0.1);
});
