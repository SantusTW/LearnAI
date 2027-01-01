import { expect, it } from 'vitest';
import { Brain } from '../../src/ai/brain.ts';

// 20 random starts in total, split over two files so they run side by side.
it.each(Array.from({ length: 10 }, (_, i) => 11 + i))('learns from random start %i', (seed) => {
  const b = new Brain(seed);
  b.give('space');
  const before = b.study(5);
  b.study(140);
  const after = b.study(10);
  expect(before).toBeGreaterThan(4);
  expect(after).toBeLessThan(1);
});
