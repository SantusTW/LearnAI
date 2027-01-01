/** Chapter 2 and the thread through all chapters: what is shown must be what a real AI said. */
import { describe, expect, it } from 'vitest';
import { isKnown, partsOf, REASON_ROOMS, WORD_IDS, WORDS, wordsKnown } from '../../src/data/expert-words.ts';
import { secretsIn } from '../../src/data/private.ts';
import { AI_NAME, answerTo, type Fact, FACTS, inviteId, QUESTIONS, RECORDED, REQUESTS, requestText, SHAPES, SPICES } from '../../src/data/requests.ts';
import type { Question } from '../../src/parts/quiz.ts';
import { HOLES, KNOWN, marksFor } from '../../src/rooms/two/background.ts';
import { type Gap, tableFor } from '../../src/rooms/two/gaps.ts';
import { MARKS } from '../../src/rooms/two/letter.ts';
import { OWN, SAME } from '../../src/rooms/two/magic.ts';
import { GUESSED, JOKES } from '../../src/rooms/two/steps.ts';
import { pack, text, voice } from '../../src/text/lang.ts';
import { blocksOf, type Mark } from '../../src/world/paper.ts';

const CHAPTER_1 = ['welcome', 'nextWord', 'feed', 'hill', 'chopper', 'city', 'spots', 'shelf', 'trust', 'build', 'boss'];
const CHAPTER_2 = ['gaps', 'background', 'show', 'letter', 'steps', 'magic', 'desk', 'twister'];
const CHAPTER_3 = ['lookout', 'crane', 'cargo', 'plug', 'archive', 'bottle', 'stamp', 'nonstop'];
const CHAPTER_4 = ['darkroom', 'propstore', 'camera', 'seal', 'booth', 'evidence', 'call', 'copycat'];
const CHAPTER_5 = ['glass', 'files', 'mirror', 'power', 'tasks', 'open', 'court', 'meeting'];
const CHAPTER_6 = ['idea', 'shed', 'base', 'track', 'repair', 'market', 'plan', 'table'];
/** What the player has done after none, one, two … chapters. */
const AFTER = [CHAPTER_1, CHAPTER_2, CHAPTER_3, CHAPTER_4, CHAPTER_5, CHAPTER_6].reduce<string[][]>((all, c) => [...all, [...all.at(-1)!, ...c]], [[]]);
const said = (m: Mark) => (typeof m === 'string' ? m : m[0]);

describe('recorded answers', () => {
  const { answers } = pack.answers;

  it('belong to exactly the requests that are shown', () => {
    expect(Object.keys(answers).sort()).toEqual(REQUESTS.map((r) => r.id).sort());
    for (const r of REQUESTS) {
      expect(answers[r.id]!.request).toBe(requestText(r.id));
      expect(answerTo(r.id).length).toBeGreaterThan(8);
    }
  });
  it('exist for everything a player can send', () => {
    const facts = Object.keys(FACTS) as Fact[];
    for (let n = 0; n < 8; n++) answerTo(inviteId(facts.filter((_, i) => n & (1 << i))));
    for (const q of Object.keys(QUESTIONS)) for (const end of ['', '-letter']) answerTo(`ask-${q}${end}`);
    for (const s of Object.keys(SHAPES)) answerTo(`shape-${s}`);
    for (const s of Object.keys(SPICES)) answerTo(`toast-${s}`);
    for (const id of ['cards', 'cards-example', 'plan', 'speech', 'speech-better', 'speech-exact', 'toast']) answerTo(id);
  });
  it('say which AI it was, and when', () => {
    expect(AI_NAME).toMatch(/^Claude /);
    expect(RECORDED).toMatch(/20\d\d/);
  });
  it('contain nothing private, and nothing about the computer they were recorded on', () => {
    for (const text of Object.values(answers).flatMap((a) => [a.request, a.answer])) {
      expect(secretsIn(text)).toEqual([]);
      expect(text).not.toMatch(/@|\b[A-Z]:\\|\/Users\/|\/home\/|desktop|github|working directory|claude code/i);
    }
  });
  it('really contain the passages that are marked on the board', () => {
    const facts = Object.keys(FACTS) as Fact[];
    const sets = Array.from({ length: 8 }, (_, n) => facts.filter((_, i) => n & (1 << i)));
    // Every known fact shows up in an answer that was asked with it, and with all three, no hole is left.
    for (const f of facts) expect(sets.filter((s) => s.includes(f)).every((s) => KNOWN[f].some((k) => answerTo(inviteId(s)).includes(k)))).toBe(true);
    expect(HOLES.map(said).filter((h) => sets.some((s) => answerTo(inviteId(s)).includes(h))).length).toBe(HOLES.length);
    expect(HOLES.map(said).filter((h) => answerTo(inviteId(facts)).includes(h))).toEqual([]);
    for (const [id, marks] of Object.entries(MARKS)) for (const m of marks) expect(answerTo(id)).toContain(said(m));
    for (const m of GUESSED) expect(answerTo('plan')).toContain(said(m));
    for (const [id, marks] of Object.entries(JOKES)) for (const m of marks!) expect(answerTo(id)).toContain(said(m));
    const spiced = Object.keys(SPICES).map((s) => answerTo(`toast-${s}`));
    for (const m of [...SAME, ...OWN]) expect([answerTo('toast'), ...spiced].some((a) => a.includes(said(m)))).toBe(true);
    // Only the one fact brings anything of her own into the toast.
    for (const m of OWN) for (const s of ['expert', 'tip', 'threat', 'pirate']) expect(answerTo(`toast-${s}`)).not.toContain(said(m));
  });
  it('are shown word for word: marks colour the text, but never change it', () => {
    for (const r of REQUESTS) {
      const answer = answerTo(r.id);
      const shown = blocksOf(answer, [...marksFor(['who', 'where', 'why']), ...GUESSED, ...SAME, ...OWN]);
      const letters = (s: string) => s.replace(/[\s|*#-]/g, '');
      const text = shown.map((b) => ('cells' in b ? JSON.stringify(b) : (b as { runs: { text: string }[] }).runs.map((x) => x.text).join(''))).join('');
      if (!answer.includes('|')) expect(letters(text)).toBe(letters(answer).replace(/[•✓☐]|\[\]/g, (c) => (text.includes(c) ? c : '')));
    }
  });
});

describe('the gaps', () => {
  it('a gap never gives by chance what would have been right', () => {
    for (let n = 0; n < 7; n++) for (let turn = 0; turn < 12; turn++) {
      const said = new Set((['people', 'high', 'where'] as Gap[]).filter((_, i) => n & (1 << i)));
      const t = tableFor(said, turn);
      expect(t.people === 12).toBe(said.has('people'));
      expect(t.high === 0.75).toBe(said.has('high'));
      expect(t.spot === 'tree').toBe(said.has('where'));
    }
  });
});

describe('your own request', () => {
  it('warns about what does not belong into a chat', () => {
    expect(secretsIn('write to rosa.miller@example.org please')).toEqual(['email']);
    for (const n of ['0171 2345678', '+49 171 2345678', 'call (030) 1234-5678', '+1 555 010 9999']) expect(secretsIn(n), n).toEqual(['phone']);
    expect(secretsIn('DE02 1203 0000 0000 2020 51')).toEqual(['account']);
    expect(secretsIn('card 4111 1111 1111 1111')).toEqual(['account']);
    expect(secretsIn('my password is hunter2')).toEqual(['password']);
  });
  it('does not cry wolf', () => {
    for (const s of ['', 'We are 12 people, on 3 May 2027 at 15:30', 'It costs 1,250.00 dollars', 'Room 204, 3rd floor', 'from 2019 to 2024', 'I forgot my password, what can I do?', 'About 80 words', '10 000 steps a day'])
      expect(secretsIn(s), s).toEqual([]);
  });
  it('has examples without anything private', () => {
    for (const e of Object.values(text.two.desk.example ?? {})) expect(secretsIn(String(e))).toEqual([]);
  });
});

describe('questions in every chapter and in the train', () => {
  const all: [string, Question][] = [
    ...Object.entries(text.two.quiz) as [string, Question][],
    ...Object.entries(text.three.quiz) as [string, Question][],
    ...Object.entries(text.four.quiz) as [string, Question][],
    ...Object.entries(text.five.quiz) as [string, Question][],
    ...Object.entries(text.six.quiz) as [string, Question][],
    ...([1, 2, 3, 4, 5] as const).flatMap((n) => [...text.rides[n].questions, ...text.rides[n].guests].map((q, i): [string, Question] => [`ride ${n}, question ${i + 1}`, q as Question])),
  ];
  it('have exactly one right answer, and a spoken reply for each', () => {
    expect(all.length).toBeGreaterThan(50);
    for (const [name, q] of all) {
      expect(q.answers.filter((a) => a.right), name).toHaveLength(1);
      for (const a of q.answers) expect(a.reply! in voice, `${name}: ${a.text}`).toBe(true);
      expect(q.ask in voice, name).toBe(true);
    }
  });
  it('do not always have the right answer in the same place', () => {
    const places = all.map(([, q]) => q.answers.findIndex((a) => a.right));
    for (const p of [0, 1, 2]) expect(places.filter((x) => x === p).length / places.length).toBeGreaterThan(0.15);
  });
});

describe('the talk of the experts', () => {
  it('uses every word once, and only words from the list', () => {
    const used = pack.expert.talk.flatMap((l) => partsOf(l.text)).flatMap((p) => (p.word ? [p.word] : []));
    expect([...used].sort()).toEqual([...WORD_IDS].sort());
  });
  it('names a room that exists for every word', () => {
    for (const id of WORD_IDS) {
      const w = WORDS[id];
      expect([CHAPTER_1, CHAPTER_2, CHAPTER_3, CHAPTER_4, CHAPTER_5, CHAPTER_6][w.chapter - 1], id).toContain(w.room);
    }
    for (const r of REASON_ROOMS) expect(AFTER.at(-1)).toContain(r);
    expect(pack.expert.reasons).toHaveLength(REASON_ROOMS.length);
  });
  it('gets clearer with every chapter', () => {
    expect(AFTER.map((d) => wordsKnown(d).known.length)).toEqual([0, 9, 15, 22, 26, 30, 32]);
    expect(isKnown('diffusion', AFTER[3]!)).toBe(false);
    expect(isKnown('diffusion', AFTER[4]!)).toBe(true);
  });
});
