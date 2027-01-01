import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { RealChopper } from '../../src/ai/real-chopper.ts';
import samples from './pieces-samples.json';

const chopper = new RealChopper(readFileSync(new URL('../../public/pieces.txt', import.meta.url), 'utf8'));

describe('the chopper of a real chat AI', () => {
  it('cuts exactly like the original (samples made with the official pieces)', () => {
    for (const [word, ids] of Object.entries(samples)) expect([word, chopper.chop(word).map((p) => p.id)]).toEqual([word, ids]);
  });
  it('shows no number for the few letters that the original cuts even smaller', () => {
    expect(chopper.chop('Ångström')[0]).toEqual({ text: 'Å', id: null });
  });
  it('never loses a letter, whatever somebody types', () => {
    for (const w of ['', '   ', '🙂 hi', 'Привет', '你好', '<b>&"', 'a\tb', '__proto__', 'x'.repeat(40)]) expect(chopper.chop(w).map((p) => p.text).join('')).toBe(w);
  });
  it('cuts the words that the room shows the way the guide says', () => {
    const cut = (w: string) => chopper.chop(w).map((p) => p.text).join('|');
    expect(['cat', 'butterfly', 'hippopotamus', 'strawberry'].map(cut)).toEqual(['cat', 'b|utter|fly', 'hip|pop|ot|amus', 'str|aw|berry']);
    expect(chopper.chop('s t r a w b e r r y')).toHaveLength(10);
  });
});
