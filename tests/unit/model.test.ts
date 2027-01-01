import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { Brain, sharedChopper } from '../../src/ai/brain.ts';
import { Chopper, END, pretty } from '../../src/ai/chopper.ts';
import { choose, TinyModel } from '../../src/ai/model.ts';
import { pack, unpackInto } from '../../src/ai/packed.ts';
import { makeRng } from '../../src/ai/rng.ts';
import { alphabet, BOOK_IDS, textOf } from '../../src/data/books.ts';
import { lang } from '../../src/text/lang.ts';
import { facts } from './facts.ts';

describe('chopper', () => {
  const chopper = sharedChopper();

  it('glues chopped text back to the original', () => {
    const texts = [textOf(BOOK_IDS), ...facts.odd];
    for (const t of texts) expect(chopper.glue(chopper.chop(t))).toBe(t);
  });

  it('keeps every word of the books in one piece and cuts unknown words', () => {
    const words = new Set(textOf(BOOK_IDS).replaceAll(END, ' ').match(/ \p{L}+/gu));
    const cut = [...words].filter((w) => chopper.chop(w).length > 1);
    expect(cut).toEqual([]);
    expect(chopper.chop(facts.unknown).length).toBeGreaterThan(1);
  });

  it('learns the same pieces every time', () => {
    expect(Chopper.learn(alphabet(), textOf(BOOK_IDS), 2000, 1).pieces).toEqual(chopper.pieces);
  });

  it('writes capitals for reading', () => {
    expect(pretty(facts.reading[0])).toBe(facts.reading[1]);
  });
});

describe('model', () => {
  it('has slopes that match a numeric estimate', () => {
    const m = new TinyModel({ vocab: 9, context: 3, dims: 4, hidden: 5 }, makeRng(5), Float64Array);
    const ids = [0, 3, 7, 1, 8, 2, 2, 5];
    const at = [1, 4, 7];
    m.gradients(ids, at);
    const slopes = Array.from(m.weights, (_, i) => m.gradientAt(i));
    const eps = 1e-5;
    slopes.forEach((slope, i) => {
      const old = m.weights[i]!;
      m.weights[i] = old + eps;
      const up = m.mistake(ids, at);
      m.weights[i] = old - eps;
      const down = m.mistake(ids, at);
      m.weights[i] = old;
      expect(Math.abs(slope - (up - down) / (2 * eps))).toBeLessThan(1e-6);
    });
  });

  it('gives chances that add up to one', () => {
    const p = Array.from(new Brain(2).model.predict([1, 2, 3]));
    expect(p.reduce((a, b) => a + b, 0)).toBeCloseTo(1, 4);
    expect(Math.min(...p)).toBeGreaterThanOrEqual(0);
  });

  it('always takes the likeliest piece at boldness 0 and follows the chances at 1', () => {
    const chances = [0.2, 0.7, 0.1];
    const rng = makeRng(1);
    expect(choose(chances, 0, rng)).toBe(1);
    const hits = [0, 0, 0];
    for (let i = 0; i < 20000; i++) hits[choose(chances, 1, rng)]!++;
    chances.forEach((c, i) => expect(hits[i]! / 20000).toBeCloseTo(c, 1));
  });

  it('forgets everything when emptied', () => {
    const b = new Brain(4);
    b.give('pirate');
    b.study(150);
    b.empty();
    expect(b.read).toEqual([]);
    expect(b.next(facts.article, 1)[0]!.chance).toBeLessThan(0.05);
  });
});

describe('ready-trained machine', () => {
  it('fits the current books and predicts sensibly', () => {
    const file = readFileSync(new URL(`../../public/trained-${lang}.bin`, import.meta.url));
    const b = new Brain(1);
    unpackInto(file.buffer.slice(file.byteOffset, file.byteOffset + file.byteLength), b.model.weights);
    for (const [start, piece] of facts.trained) expect(b.next(start, 1)[0]!.piece).toBe(piece);
  });

  it('survives packing', () => {
    const w = Float32Array.from([0.5, -2, 1.25, 0]);
    const back = new Float32Array(4);
    unpackInto(pack(w).buffer as ArrayBuffer, back);
    w.forEach((x, i) => expect(back[i]).toBeCloseTo(x, 3));
    expect(() => unpackInto(new ArrayBuffer(6), back)).toThrow(/pretrain/);
  });
});
