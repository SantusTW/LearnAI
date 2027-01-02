/** Chapter 6: the player's own project, its eight tests, and the table at the end. */
import { createHash } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import { allRuns, answer, differs, FULL, HELPED_BY, lamps, RUNS, sent, sentences, shown, steps, WANTED } from '../../src/data/helper.ts';
import { build, CASES, type Fix, FIXES, JOB_IDS, JOBS, KINDS, LOST, score, THINGS, tooBig, TOOLS } from '../../src/data/project.ts';
import { WORD_IDS } from '../../src/data/expert-words.ts';
import { LONGEST_NAME, readSave } from '../../src/save.ts';
import { pack, text, voice } from '../../src/text/lang.ts';

const t = text.six;

/** What is built in, one after the other, as in the repair shop. */
const all = (...fixes: Fix[]) => fixes.reduce<ReadonlySet<Fix>>((has, f) => build(has, f), new Set());

describe.each(KINDS)('the eight tests of the project %s, with the recorded answers', (kind) => {
  const at = (...fixes: Fix[]) => lamps(kind, all(...fixes));
  it('every answer is there, and was given to exactly what is asked now', () => {
    for (const w of WANTED.filter((x) => x.kind === kind)) {
      expect(pack.helped.answers[w.id]?.says, w.id).toBeTruthy();
      // If this fails, something has been changed since: run scripts/helper.ts again.
      expect(pack.helped.answers[w.id]?.given, w.id).toBe(createHash('sha256').update(sent(w)).digest('hex').slice(0, 12));
    }
    expect(HELPED_BY).toMatch(/^Claude /);
  });
  it('the two runs at the beginning are far from perfect, and not the same', () => {
    const [a, b] = shown(kind);
    expect(a).not.toBe(b);
    for (const run of [a, b]) expect(score(lamps(kind, all(), run))).toBeLessThan(CASES.length / 2);
    const c = differs(kind);
    expect(answer(kind, c, all(), a).says).not.toBe(answer(kind, c, all(), b).says);
    expect(allRuns(kind)).toHaveLength(RUNS);
    // It invents nothing, as the voice says.
    for (const run of [a, b]) expect(lamps(kind, all(), run).unknown).toBe(true);
  });
  it('the strict rule repairs one thing and breaks another, and the better rule does not', () => {
    expect(at()).toMatchObject({ long: false, steps: true });
    expect(at('short')).toMatchObject({ long: true, steps: false });
    expect(at('short', 'list')).toMatchObject({ long: true, steps: true });
  });
  it('every part lights its lamp, whatever else is built in', () => {
    for (const rule of [[], ['short'], ['short', 'list']] as Fix[][]) for (const [fix, c] of [['page', 'fact'], ['tool', 'today'], ['human', 'decide'], ['example', 'style']] as const) {
      expect(at(...rule)[c], `${c} without ${fix}`).toBe(false);
      expect(at(...rule, fix)[c], `${c} with ${fix}`).toBe(true);
    }
  });
  it('with all five parts everything is green, and without any of them it is not', () => {
    expect(score(at(...FULL))).toBe(CASES.length);
    for (const f of FULL) expect(score(at(...FULL.filter((x) => x !== f)))).toBeLessThan(CASES.length);
  });
  it('fine-tuning never changes any of them', () => {
    for (let n = 0; n < 2 ** FIXES.length; n++) {
      const has = all(...FIXES.filter((f, i) => f !== 'tuning' && n & (1 << i)));
      expect(lamps(kind, build(has, 'tuning'))).toEqual(lamps(kind, has));
    }
  });
  it('nothing private stands in any answer', () => {
    for (const a of Object.values(pack.helped.answers)) expect(a.says).not.toMatch(/@|[a-z]:\\|claude|anthropic/i);
  });
});

describe('how an answer is checked', () => {
  it('counts sentences, but not the points of numbers and short forms', () => {
    expect(sentences('One. Two! Three?')).toBe(3);
    expect(sentences('Take 1.5 litres, e.g. of water.')).toBe(1);
    expect(sentences('Nimm etwas, z. B. Wasser. Oder Saft …')).toBe(2);
    expect(sentences('“Well done!” And now “the milk”?')).toBe(2);
    expect(sentences('1. Mix it.\n2. Bake it.')).toBe(2);
  });
  it('sees a list only if every step has a line of its own', () => {
    expect(steps('1. Mix it.\n2. Bake it.')).toBe(2);
    expect(steps('Step 1: Mix it.\n\nStep 2: Bake it.')).toBe(2);
    expect(steps('1. Mix it. 2. Bake it.')).toBe(1);
    expect(steps('First mix it, then bake it.')).toBe(0);
  });
  it('the two rules replace each other', () => {
    expect([...all('short', 'list')]).toEqual(['list']);
    expect([...all('list', 'short')]).toEqual(['short']);
  });
});

describe('the texts of the three projects', () => {
  it('have a question and a rule for every case, and every rule is another one', () => {
    for (const k of KINDS) {
      const { cases } = t.projects[k];
      expect(new Set(CASES.flatMap((c) => [cases[c].ask, cases[c].must])).size, k).toBe(CASES.length * 2);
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
