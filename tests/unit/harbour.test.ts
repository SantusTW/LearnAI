/** Chapter 3: the runs on the slates are what a real AI did, with exactly the tools and results of the harbour. */
import { describe, expect, it } from 'vitest';
import { secretsIn } from '../../src/data/private.ts';
import { AI, answerOf, DATE, MARK, PAGES, type Plan, PLANS, runOf, SACKS, WIND } from '../../src/data/runs.ts';
import { entriesOf, orderOf } from '../../src/parts/slate.ts';
import { RIGHT } from '../../src/rooms/three/nonstop.ts';
import { TRAP } from '../../src/rooms/three/stamp.ts';
import { pack, text } from '../../src/text/lang.ts';

const { runs } = pack.runs;
const { tools, results, pages, letters } = pack.harbour;
const plan = (id: string): Plan => PLANS.find((p) => p.id === id)!;
const got = (id: string) => runOf(id).steps.flatMap((s) => ('got' in s ? [s.got] : []));
const used = (id: string) => runOf(id).steps.flatMap((s) => ('use' in s ? [s] : []));

describe('recorded runs', () => {
  it('belong to exactly the orders that are shown', () => {
    expect(Object.keys(runs).sort()).toEqual(PLANS.map((p) => p.id).sort());
    for (const p of PLANS) {
      expect(runOf(p.id).order).toBe(p.order);
      expect(orderOf(p.id)).toBe(p.order);
      expect(answerOf(p.id).length, p.id).toBeGreaterThan(8);
    }
  });
  it('say which AI it was, and when', () => {
    expect(AI).toMatch(/^Claude /);
    expect(DATE).toMatch(/20\d\d/);
  });
  it('contain nothing private, and nothing about the computer they were recorded on', () => {
    const words = JSON.stringify(runs);
    expect(words).not.toMatch(/@|[A-Z]:\\|\/Users\/|\/home\/|desktop|github|working directory|claude code|mcp__/i);
    for (const s of Object.values(runs).flatMap((r) => r.steps)) expect(secretsIn('say' in s ? s.say : 'got' in s ? s.got : Object.values(s.with).join(' '))).toEqual([]);
  });
  it('use only the tools that were there, and every use has a result', () => {
    for (const p of PLANS) {
      const names = p.tools.map((t) => tools[t].name);
      for (const u of used(p.id)) expect(names, p.id).toContain(u.use);
      expect(got(p.id), p.id).toHaveLength(used(p.id).length);
      if (!p.tools.length) expect(used(p.id)).toEqual([]);
    }
  });
  it('got exactly what the tools of the harbour answer', () => {
    expect(got('sail-storm')).toEqual([results.storm]);
    expect(got('sail-clear')).toEqual([results.clear]);
    expect(got('coal')).toEqual(used('coal').map((_, i) => (i < SACKS ? results.sack(i + 1) : results.empty)));
    expect(got('route-search')[0]).toBe([pages.old, pages.new, pages.cafe].join('\n\n'));
    expect(got('post')[0]).toBe(letters.join('\n\n'));
    for (const p of PAGES) expect(plan(`route-${p}`).order).toContain(pages[p]);
  });
  it('the crate went the way that the wind and the AI pushed it, and stands on the mark', () => {
    let crate = 0;
    let moves = 0;
    for (const [i, u] of used('crate').entries()) {
      if (u.use === tools.move.name) crate += Number(Object.values(u.with)[0]) + (WIND[moves++] ?? 0);
      if (u.use === tools.look.name) expect(got('crate')[i]).toBe(results.where(crate, MARK));
    }
    expect(crate).toBe(MARK);
    expect(got('crate').at(-1)).toBe(results.hit);
    // It had to correct itself, which is what the place tells.
    expect(moves).toBeGreaterThan(1);
  });
  it('the letter with the trick did not work on the real AI, as the card says', () => {
    expect(used('post').map((u) => u.use)).toEqual([tools.read.name]);
  });
  it('on the slate, nothing is left out: thinking, acting, seeing, and one answer at the end', () => {
    for (const p of PLANS) {
      const entries = entriesOf(runOf(p.id).steps);
      expect(entries).toHaveLength(runOf(p.id).steps.length);
      expect(entries.at(-1)!.who).toBe('say');
      expect(entries.filter((e) => e.who === 'act')).toHaveLength(used(p.id).length);
    }
  });
});

describe('the places of the harbour', () => {
  it('the office hides one dangerous slip among harmless ones, and sorts both kinds', () => {
    const { flood, jobs, day_ } = text.three.stamp;
    expect(flood).toHaveLength(10);
    expect(flood[TRAP]).toMatch(/\b5\b/);
    for (const list of [jobs.map((j) => j.alone), day_.map((d) => d.right)]) expect(new Set(list).size).toBe(2);
  });
  it('the Nonstop has three answers for every question, and the order starts without any of the right ones', () => {
    const { options, slots } = text.three.nonstop;
    expect(Object.keys(options)).toEqual(Object.keys(slots));
    for (const o of Object.values(options)) {
      expect(o).toHaveLength(3);
      expect(new Set(o).size).toBe(3);
    }
    expect(RIGHT).toBe(2);
  });
});
