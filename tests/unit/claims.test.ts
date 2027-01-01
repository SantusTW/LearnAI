import { readFileSync, statSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { makeRng } from '../../src/ai/rng.ts';
import { CLAIMS, type ClaimId, drawClaims, Score, TESTED } from '../../src/data/claims.ts';
import city from '../../src/data/wordcity.json';
import steps from '../../src/data/steps.json';
import { text } from '../../src/text/en.ts';
import { speakerOf, voiceEn } from '../../src/text/voice-en.ts';

const ids = Object.keys(CLAIMS) as ClaimId[];

describe('the test at the end', () => {
  it('asks one claim from every room, and all of them at some point', () => {
    const seen = new Set<ClaimId>();
    for (let seed = 0; seed < 200; seed++) {
      const drawn = drawClaims(makeRng(seed));
      expect(new Set(drawn).size).toBe(TESTED.length);
      for (const room of TESTED) expect(drawn.filter((id) => CLAIMS[id] === room)).toHaveLength(1);
      for (const id of drawn) seen.add(id);
    }
    expect(seen.size).toBe(ids.length);
  });
  it('has texts and recordings for every claim, answer and explanation', () => {
    expect(Object.keys(text.boss.claims).sort()).toEqual([...ids].sort());
    for (const id of ids) {
      expect(new Set(text.boss.claims[id].answers).size).toBe(3);
      for (const part of ['claim', '1', '2', '3', 'yes', 'no']) expect(`boss.${id}.${part}` in voiceEn).toBe(true);
    }
  });
  it('lets the machine speak its claims, and the guide everything that is true', () => {
    for (const id of ids) {
      expect(speakerOf(`boss.${id}.claim`)).toBe('boss');
      for (const part of ['1', '2', '3', 'yes', 'no']) expect(speakerOf(`boss.${id}.${part}`)).toBe('guide');
    }
    expect(speakerOf('boss.says.hello')).toBe('boss');
    expect(speakerOf('boss.intro')).toBe('guide');
    expect(speakerOf('city.intro')).toBe('guide');
  });
  it('does not give the true answer away by its length', () => {
    const longest = ids.filter((id) => {
      const [a, b, c] = text.boss.claims[id].answers.map((s) => s.length);
      return a! > Math.max(b!, c!);
    });
    expect(longest.length).toBeLessThanOrEqual(ids.length / 2);
  });
  it('tells the truth about the word city', () => {
    const near = (w: string) => city.words.find((h) => h.w === w)!.near;
    expect(near('doctor')[0]).toBe('nurse');
    expect(near('nurse')[0]).toBe('doctor');
    expect(near('apple').slice(0, 2).sort()).toEqual(['computer', 'software']);
  });
  it('counts first tries, also after the list of claims has been used up', () => {
    const queue = drawClaims(makeRng(4));
    const sure = queue.find((id) => CLAIMS[id] === 'feed')!;
    const s = new Score(queue);
    queue.length = 0;
    expect(s.right).toBe(TESTED.length);
    expect(s.weakest).toBeNull();
    s.miss(sure);
    s.miss(sure);
    expect(s.right).toBe(TESTED.length - 1);
    expect(TESTED.filter((r) => !s.knew(r))).toEqual(['feed']);
    expect(s.weakest).toBe('feed');
  });
});

describe('footsteps', () => {
  it('have at least three recordings per foot for every ground, one after the other in the file', () => {
    const file = statSync(new URL('../../public/sounds/steps.mp3', import.meta.url));
    const seconds = file.size / (80_000 / 8);
    let end = 0;
    for (const list of Object.values(steps)) {
      expect(list.length).toBeGreaterThanOrEqual(6);
      expect(list.length % 2).toBe(0);
      for (const [start, length] of list as [number, number][]) {
        expect(start).toBeGreaterThan(end);
        expect(length).toBeGreaterThan(0.15);
        end = start + length;
      }
    }
    expect(end).toBeLessThan(seconds);
    expect(readFileSync(new URL('../../README.md', import.meta.url), 'utf8')).toContain('Fantozzi');
  });
});
