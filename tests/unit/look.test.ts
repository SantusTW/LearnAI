import { beforeAll, describe, expect, it } from 'vitest';
import { Brain } from '../../src/ai/brain.ts';
import { temper } from '../../src/ai/model.ts';
import type { BookId } from '../../src/data/books.ts';
import { text } from '../../src/text/lang.ts';
import { facts } from './facts.ts';

describe('the look inside the machine', () => {
  const { kitchen } = facts;
  const brain = new Brain(5);
  beforeAll(() => {
    brain.give('kitchen');
    brain.study(400);
  }, 30_000);

  it('shows the last six pieces, and how much each one matters', () => {
    const { seen } = brain.look(kitchen.text, 0.6);
    expect(seen.map((s) => s.piece)).toEqual(kitchen.seen);
    expect(Math.max(...seen.map((s) => s.weight))).toBeCloseTo(1);
    for (const s of seen) {
      expect(s.weight).toBeGreaterThanOrEqual(0);
      expect(s.place).toHaveLength(16);
    }
    // The same piece always has the same number and the same place.
    const [a, b] = kitchen.same.map((i) => seen[i]!) as [(typeof seen)[number], (typeof seen)[number]];
    expect(a.id).toBe(b.id);
    expect(a.place).toEqual(b.place);
  });
  it('picks one piece, shows it, and adds exactly this one to the text', () => {
    for (const boldness of [0.02, 0.6, 1.7]) for (let i = 0; i < 20; i++) {
      const { start } = kitchen;
      const { chances, text: after } = brain.look(start, boldness);
      const picked = chances.filter((c) => c.picked);
      expect(picked).toHaveLength(1);
      if (after !== null) expect(after.slice(start.length).trim()).toBe(picked[0]!.piece);
      expect(chances.reduce((n, c) => n + c.chance, 0)).toBeLessThanOrEqual(1 + 1e-9);
    }
  });
  it('makes the tallest pillar taller when careful, and smaller when wild', () => {
    const tallest = (b: number) => Math.max(...brain.look(kitchen.start, b).chances.map((c) => c.chance));
    expect(tallest(0.02)).toBeGreaterThan(tallest(0.6));
    expect(tallest(0.6)).toBeGreaterThan(tallest(1.7));
    expect(temper([0.5, 0.3, 0.2], 1).map((n) => +n.toFixed(3))).toEqual([0.5, 0.3, 0.2]);
    expect(temper([0.5, 0.3, 0.2], 0.02)[0]).toBeGreaterThan(0.999);
  });
  it('knows every word in the beginnings of the sentences as one piece', () => {
    for (const start of Object.values(text.build.starts)) expect(brain.look(start, 1).seen.map((s) => s.piece).join(' ')).toBe(start);
    expect(Object.keys(text.build.starts).sort()).toEqual((['farm', 'pirate', 'space', 'kitchen'] satisfies BookId[]).sort());
  });
});
