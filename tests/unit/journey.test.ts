/** Where the train goes, depending on what is finished, and what only works while testing. */
import { describe, expect, it } from 'vitest';
import { addressOf, CHAPTERS, chosen, finished, stops, throughWith } from '../../src/chapters.ts';
import { WORDS } from '../../src/data/expert-words.ts';
import { lang } from '../../src/text/lang.ts';

const until = (n: number) => CHAPTERS.slice(0, n).flatMap((c) => c.places);
const open = (done: string[], here: number, all = false) => stops(done, here, all).filter((s) => !s.missing).map((s) => s.id);

describe('the line map', () => {
  it('has six stops, and every place belongs to one of them', () => {
    expect(CHAPTERS.map((c) => c.id)).toEqual([1, 2, 3, 4, 5, 6]);
    expect(new Set(until(6)).size).toBe(until(6).length);
    for (const w of Object.values(WORDS)) expect(CHAPTERS[w.chapter - 1]!.places).toContain(w.room);
  });
  it('opens the next stop with the last place of a chapter', () => {
    expect(open([], 1)).toEqual([1]);
    expect(open(until(1).slice(1), 1)).toEqual([1]);
    for (const n of [1, 2, 3, 4, 5]) expect(open(until(n), n)).toEqual([1, 2, 3, 4, 5, 6].slice(0, n + 1));
    expect(open(until(6), 1)).toEqual([1, 2, 3, 4, 5, 6]);
  });
  it('always goes back, also from a chapter that is not finished', () => {
    expect(open(until(2), 3)).toEqual([1, 2, 3]);
    // Somebody who was brought here by hand gets back as well, but not on.
    expect(open([], 4)).toEqual([1, 2, 3, 4]);
  });
  it('goes on from a finished chapter, even if an earlier one was left out', () => {
    const second = CHAPTERS[1]!.places;
    for (const here of [1, 2, 3]) expect(open([...second], here)).toEqual([1, 2, 3]);
    expect(stops(second, 2, false)[3]!.missing).toEqual({ chapter: 3, done: 0, of: 8 });
    // Back in the first chapter, the way to everything that was begun stays open.
    expect(open(['crane'], 1)).toEqual([1, 2, 3]);
    expect(stops(['crane'], 1, false)[3]!.missing).toEqual({ chapter: 3, done: 1, of: 8 });
  });
  it('says what is missing, and names the chapter that has to be finished', () => {
    const done = [...until(1), 'gaps', 'show'];
    expect(stops(done, 2, false).map((s) => s.missing)).toEqual([null, null, ...Array(4).fill({ chapter: 2, done: 2, of: 8 })]);
    expect(stops(until(2), 1, false)[4]!.missing).toEqual({ chapter: 3, done: 0, of: 8 });
  });
  it('counts a chapter as finished when the ride after it is over', () => {
    expect(finished(1, ['ride1'])).toBe(true);
    expect(finished(6, ['table'])).toBe(true);
    expect([throughWith(1, until(1)), throughWith(1, ['ride1'])]).toEqual([false, true]);
    expect(finished(1, until(1))).toBe(true);
  });
  it('is completely open while testing', () => {
    expect(open([], 1, true)).toEqual([1, 2, 3, 4, 5, 6]);
  });
});

describe('the first chapter that opens', () => {
  it('is the one visited last. Only testers may ask for another one', () => {
    expect(chosen('?chapter=4', 2, false).id).toBe(2);
    expect(chosen('?chapter=4', 2, true).id).toBe(4);
    expect(chosen('?chapter=77', 2, true).id).toBe(2);
    expect(chosen('', undefined, false).id).toBe(1);
    expect(chosen('', 99, false).id).toBe(1);
  });
  it('does not stand in the address, except while testing', () => {
    // These tests do not run on `localhost`.
    expect(addressOf(3).endsWith(`/${lang}/`)).toBe(true);
  });
});
