import { existsSync, readdirSync, statSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import recordings from '../../src/data/voice.json';
import wordTimes from '../../src/data/voice-words.json';
import { BOOK_IDS, linesOf, textOf } from '../../src/data/books.ts';
import { voiceEn } from '../../src/text/voice-en.ts';
import { text } from '../../src/text/en.ts';

const folder = new URL('../../public/voice/', import.meta.url);

describe('recordings of the guide', () => {
  it('match the written text, line by line (run scripts/voice.ts after changes)', () => {
    const spoken = Object.fromEntries(Object.entries(recordings).map(([id, l]) => [id, l.text]));
    expect(spoken).toEqual(voiceEn);
  });
  it('exist as files, with nothing left over', () => {
    const files = readdirSync(folder).sort();
    expect(files).toEqual([...Object.keys(voiceEn), 'words'].map((id) => id + '.mp3').sort());
    for (const f of files) expect(statSync(new URL(f, folder)).size).toBeGreaterThan(3000);
  });
  it('have sentence times that fit into the recording', () => {
    for (const l of Object.values(recordings)) {
      expect(l.at).toHaveLength(l.text.length);
      expect(l.at[0]).toBe(0);
      l.at.forEach((t, i) => expect((l.at[i + 1] ?? l.length) - t).toBeGreaterThan(0.4));
    }
  });
  it('contain every word the machine can say', () => {
    const words = new Set(textOf(BOOK_IDS).match(/[a-z]+/g));
    expect(existsSync(new URL('words.mp3', folder))).toBe(true);
    expect([...words].filter((w) => !(w in wordTimes))).toEqual([]);
  });
});

describe('lessons', () => {
  it('have three lines to learn from in every book', () => {
    for (const b of BOOK_IDS) expect(linesOf(b, 3)).toHaveLength(3);
  });
  it('have exactly one right answer per question, and a spoken reply for each', () => {
    for (const q of [text.quiz.twice, text.quiz.inside, text.quiz.search]) {
      expect(q.answers.filter((a) => a.right)).toHaveLength(1);
      for (const a of q.answers) expect(a.reply! in voiceEn).toBe(true);
    }
  });
});
