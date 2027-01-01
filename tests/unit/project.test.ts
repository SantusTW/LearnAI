/** Chapter 6: the player's own project, its eight tests, and the table at the end. */
import { describe, expect, it } from 'vitest';
import { build, CASES, type Fix, FIXES, JOB_IDS, JOBS, KINDS, LOST, passes, run, score, THINGS, tooBig, TOOLS } from '../../src/data/project.ts';
import { WORD_IDS } from '../../src/data/expert-words.ts';
import { LONGEST_NAME, readSave } from '../../src/save.ts';
import { pack, text, voice } from '../../src/text/lang.ts';

const t = text.six;

describe('the eight tests', () => {
  const nothing = new Set<Fix>();
  const all = (...fixes: Fix[]) => fixes.reduce<ReadonlySet<Fix>>((has, f) => build(has, f), nothing);
  it('three are green on the first run, and two on the second, although nobody has changed anything', () => {
    expect(score(run(nothing, true))).toBe(3);
    expect(score(run(nothing, false))).toBe(2);
    expect(CASES.filter((c) => passes(c, nothing, true) !== passes(c, nothing, false))).toEqual(['wobble']);
  });
  it('the strict rule repairs one thing and breaks another, and the better rule does not', () => {
    expect(run(all('short'))).toMatchObject({ long: true, steps: false });
    expect(run(all('short', 'list'))).toMatchObject({ long: true, steps: true });
    expect([...all('short', 'list')]).toEqual(['list']);
    expect([...all('list', 'short')]).toEqual(['short']);
  });
  it('with all five parts everything is green, and without any of them it is not', () => {
    const five = ['list', 'page', 'tool', 'human', 'example'] as const;
    expect(score(run(all(...five)))).toBe(CASES.length);
    for (const f of five) expect(score(run(all(...five.filter((x) => x !== f))))).toBeLessThan(CASES.length);
  });
  it('fine-tuning never changes any of them', () => {
    for (let n = 0; n < 2 ** FIXES.length; n++) {
      const has = FIXES.filter((f, i) => f !== 'tuning' && n & (1 << i)).reduce<ReadonlySet<Fix>>((s, f) => build(s, f), nothing);
      expect(run(build(has, 'tuning'))).toEqual(run(has));
    }
  });
});

describe('the texts of the three projects', () => {
  it('have a question, two different answers and a rule for every case', () => {
    for (const k of KINDS) for (const c of CASES) {
      const { ask, bad, good, must } = t.projects[k].cases[c];
      expect(new Set([ask, bad, good, must]).size, `${k} ${c}`).toBe(4);
      expect(good.length, `${k} ${c}`).toBeLessThan(100);
    }
  });
  it('the long answer is really the longest, and the one with steps really has three', () => {
    for (const k of KINDS) {
      const { cases } = t.projects[k];
      expect(cases.long.bad.length).toBeGreaterThan(Math.max(...CASES.map((c) => (c === 'steps' ? 0 : cases[c].good.length))) * 1.2);
      expect(cases.steps.good).toMatch(/1\. .*2\. .*3\. /);
      expect(cases.steps.bad).not.toMatch(/\d\. /);
    }
  });
  it('the name on the sign fits, also in the browser of the player', () => {
    for (const k of KINDS) expect(t.projects[k].name.length).toBeLessThanOrEqual(LONGEST_NAME);
  });
  it('the sentences that say nothing are never the ones that can be checked', () => {
    for (const k of KINDS) for (const c of CASES) expect(t.track.vague).not.toContain(t.projects[k].cases[c].must);
  });
});

describe('the tool shed', () => {
  it('has one smallest tool for every job, and uses every tool', () => {
    for (const j of JOB_IDS) expect(TOOLS.filter((x) => tooBig(j, x) === 0)).toEqual([JOBS[j]]);
    expect(new Set(JOB_IDS.map((j) => JOBS[j]))).toEqual(new Set(TOOLS));
  });
});

describe('the table', () => {
  it('everybody is lost at a word that the experts have really just said', () => {
    for (const l of LOST) {
      const said = pack.expert.talk.slice(0, l.after).map((x) => x.text).join(' ');
      expect(WORD_IDS, l.word).toContain(l.word);
      expect(said, l.word).toMatch(new RegExp(`\\|${l.word}\\}|\\{${l.word}[}|]|${l.word}`));
    }
    expect([...LOST].sort((a, b) => a.after - b.after)).toEqual([...LOST]);
  });
  it('every thing on the shelf helps exactly once, and every line is spoken', () => {
    expect(new Set(THINGS).size).toBe(THINGS.length);
    expect(Object.keys(t.table.things).sort()).toEqual([...THINGS].sort());
    const lines = voice as Record<string, unknown>;
    for (const l of LOST) for (const id of [`table.${l.who}.${l.word}`, `table.${l.who}.${l.thing}`]) expect(lines[id], id).toBeDefined();
  });
});

describe('the saved project', () => {
  const saved = (project: unknown) => readSave(JSON.stringify({ version: 2, done: ['idea'], project })).project;
  it('comes back as it was', () => {
    for (const kind of KINDS) expect(saved({ kind, name: 'Omas Küche' })).toEqual({ kind, name: 'Omas Küche' });
  });
  it('is never stranger than a name on a sign', () => {
    expect(saved({ kind: 'club', name: `  ${'x'.repeat(99)}`, more: 1 })).toEqual({ kind: 'club', name: 'x'.repeat(LONGEST_NAME) });
    for (const bad of [null, 7, 'club', [], {}, { kind: 'club' }, { kind: 'rocket', name: 'a' }, { kind: 'club', name: '  ' }, { kind: 'club', name: 3 }, { kind: 'toString', name: 'a' }]) expect(saved(bad)).toBeUndefined();
  });
});
