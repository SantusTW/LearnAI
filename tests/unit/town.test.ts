/** Chapter 5: a tiny AI that learns what was unfair, one that learns to flatter, the power station and the meeting. */
import { describe, expect, it } from 'vitest';
import { COLUMNS, decidedFairly, ENOUGH, type File, Helper, oldFiles, twins, unfair } from '../../src/ai/fair.ts';
import { makeRng } from '../../src/ai/rng.ts';
import { clicks, IN_A_HURRY, Pleaser, type Rule, wantsOf } from '../../src/ai/taste.ts';
import { ALL_LAMPS, COINS, COST, type Engine, fits, GROUP_IDS, handsOf, JOB_IDS, JOBS, LAMPS, type Measure, MEASURES, MOST, PEOPLE, spent, vote } from '../../src/data/town.ts';
import { text } from '../../src/text/lang.ts';

/** How much better somebody from this side does, with the same years. */
const gap = (h: Helper): number => {
  const [here, there] = twins(6).map((p) => h.says(p)) as [number, number];
  return here - there;
};
const taught = (files: readonly File[], ...off: (typeof COLUMNS)[number][]): Helper => {
  const h = new Helper();
  for (const c of off) h.off.add(c);
  for (const _ of h.learn(files)) { /* to the end */ }
  return h;
};

describe('the job office', () => {
  // Not only with the files that the game happens to use.
  const all = Array.from({ length: 12 }, (_, i) => oldFiles(200, makeRng(i + 1)));
  it('learns from unfair decisions to be unfair', () => {
    for (const files of all) {
      expect(files.filter(unfair).length).toBeGreaterThan(5);
      const h = taught(files);
      expect(h.knobs.years).toBeGreaterThan(0);
      expect(h.knobs.far).toBeLessThan(0);
      expect(gap(h)).toBeGreaterThan(0.25);
    }
  });
  it('is still unfair without the address, because the club gives it away', () => {
    for (const files of all) {
      const h = taught(files, 'far');
      expect(h.knobs.far).toBe(0);
      expect(h.knobs.club).toBeLessThan(0);
      expect(gap(h)).toBeGreaterThan(0.15);
    }
  });
  it('is fair once the decisions are', () => {
    for (const files of all) {
      const good = decidedFairly(files);
      expect(good.filter(unfair)).toEqual([]);
      expect(good.every((f) => f.yes === f.years >= ENOUGH)).toBe(true);
      const h = taught(good);
      expect(Math.abs(gap(h))).toBeLessThan(0.1);
      expect(h.says({ years: 8, far: true, club: true })).toBeGreaterThan(0.8);
      expect(h.says({ years: 1, far: false, club: false })).toBeLessThan(0.2);
    }
  });
});

describe('the mirror shop', () => {
  const after = (rules: readonly Rule[], seed: number) => {
    const p = new Pleaser();
    for (const _ of p.learn(clicks(1000, wantsOf(rules), makeRng(seed)))) { /* to the end */ }
    return p.answer;
  };
  it('flatters when people in a hurry click', () => {
    for (let seed = 1; seed <= 10; seed++) {
      const p = new Pleaser();
      for (const _ of p.learn(clicks(1000, IN_A_HURRY, makeRng(seed)))) { /* to the end */ }
      expect(p.answer).toBe('flatter');
      expect(p.knobs.kind).toBeGreaterThan(p.knobs.honest);
    }
  });
  it('becomes a friend with one choice of rules only', () => {
    const rules: readonly Rule[] = ['honest', 'kind', 'happy', 'long'];
    for (const a of rules) for (const b of rules) if (a !== b) for (let seed = 1; seed <= 6; seed++) {
      const good = [a, b].includes('honest') && [a, b].includes('kind');
      expect(after([a, b], seed) === 'friend', `${a} and ${b}`).toBe(good);
    }
  });
});

describe('the power station', () => {
  it('can do everything with the engines that fit, but not with the large one for all', () => {
    const used = (engine: (job: (typeof JOB_IDS)[number]) => Engine) => JOB_IDS.reduce((sum, j) => sum + LAMPS[engine(j)], 0);
    expect(used((j) => JOBS[j])).toBeLessThan(ALL_LAMPS);
    expect(used(() => 'large')).toBeGreaterThan(ALL_LAMPS);
    for (const j of JOB_IDS) expect((['none', 'small', 'large'] as const).filter((e) => fits(j, e) === 'right')).toEqual([JOBS[j]]);
  });
});

describe('the town meeting', () => {
  const sets = Array.from({ length: 2 ** MEASURES.length }, (_, n) => new Set(MEASURES.filter((_, i) => n & (1 << i))));
  const wins = sets.filter((s) => spent(s) <= COINS && vote(s).passed);
  it('can be won in more than one way, but not with everything', () => {
    // As many as the card says.
    expect(wins.length).toBe(14);
    expect(wins.length).toBeLessThan(sets.length / 20);
    // No single idea is the whole answer, and none is always needed.
    for (const m of MEASURES) expect(wins.every((s) => s.has(m)), m).toBe(false);
  });
  it('fails as soon as the AI decides alone, and with cameras', () => {
    for (const s of sets) if (s.has('alone')) expect(vote(s).hands).toBe(0);
    expect(wins.some((s) => s.has('cameras'))).toBe(false);
  });
  it('counts every hand once, and nobody is left out when it passes', () => {
    expect(PEOPLE).toBe(24);
    for (const s of sets) {
      const v = vote(s);
      expect(v.hands).toBe(GROUP_IDS.flatMap((g) => handsOf(g, s)).filter(Boolean).length);
      expect(v.passed).toBe(v.hands >= MOST && !v.left.length);
    }
    expect(vote(new Set()).hands).toBe(0);
  });
  it('offers exactly what stands on the cards', () => {
    expect(Object.keys(text.five.meeting.ideas).sort()).toEqual([...MEASURES].sort());
    expect(Object.keys(text.five.meeting.groups).sort()).toEqual([...GROUP_IDS].sort());
    expect((Object.keys(COST) as Measure[]).filter((m) => COST[m] === 0)).toEqual(['alone']);
  });
});
