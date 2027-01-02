/** Nothing is finished until it exists in every language, as text and as speech. */
import { readdirSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { readSave } from '../../src/save.ts';
import { english } from '../../src/text/en/index.ts';
import { german } from '../../src/text/de/index.ts';
import { lang, LANGUAGES, LANGS, num, pack, wanted } from '../../src/text/lang.ts';

/** Every text of a package with the place where it stands. Functions are tried with some numbers and words. */
function texts(x: unknown, at = ''): [string, string][] {
  if (typeof x === 'string') return [[at, x]];
  if (typeof x === 'function') return [[1, 1, 1], [7, 8, 9], ['„X“', '„Y“', '„Z“']].flatMap((a) => {
    try {
      return texts((x as (...a: unknown[]) => unknown)(...a), `${at}(${a[0]})`);
    } catch {
      return [];
    }
  });
  return x && typeof x === 'object' ? Object.entries(x).flatMap(([k, v]) => texts(v, at ? `${at}.${k}` : k)) : [];
}
/** The same, but only what people read or hear in the game. */
const written = (p: typeof english) => texts({ text: p.text, voice: p.voice, expert: p.expert, requests: p.requests, answers: p.answers.answers, helper: p.helper, helped: Object.values(p.helped.answers).map((a) => a.says) });
/** What a package is made of, without its words. */
function shape(x: unknown): unknown {
  if (Array.isArray(x)) return x.map(shape);
  if (x && typeof x === 'object') return Object.fromEntries(Object.entries(x).sort(([a], [b]) => (a < b ? -1 : 1)).map(([k, v]) => [k, shape(v)]));
  return typeof x;
}

describe('every language', () => {
  it('has the same rooms, questions, answers and spoken lines', () => {
    for (const part of ['text', 'voice', 'answers'] as const) {
      const keys = (p: typeof english) => Object.keys(p[part] as object).sort();
      expect(keys(german)).toEqual(keys(english));
    }
    // Only the sentences under the spotlights may have another number of words.
    const text = (p: typeof english) => shape({ ...p.text, spots: { ...p.text.spots, sportSentence: '', animalSentence: '' } });
    expect(text(german)).toEqual(text(english));
    expect(shape(german.expert.reasons)).toEqual(shape(english.expert.reasons));
    expect(Object.keys(german.expert.words)).toEqual(Object.keys(english.expert.words));
    expect(german.expert.talk.map((l) => l.who)).toEqual(english.expert.talk.map((l) => l.who));
  });

  // Names, and expert words that are the same in both.
  const SAME = /^(LearnAI|Pip|Rosa|Ada|Theo|Mia|Ben|Lina|Tom|Start|Paris|Lyon|W A S D|Esc|Agent|Chat|Prompt|Token|Training|Loss|Attention|Embedding|Grounding|MCP|RAG|Olga Berg|Tom Krause)?$/;
  it('is written in its own words', () => {
    const other = new Map(written(english));
    const left = written(german).filter(([at, s]) => s === other.get(at) && /\p{L}{3}.*[ ]\p{L}{3}/u.test(s) && !SAME.test(s) && !s.startsWith('http'));
    expect(left).toEqual([]);
    // Small words that only exist in the other language.
    const strange = {
      en: /(?<![\p{L}])(der|und|nicht|ist|eine|einen|wird|auch|für|dein|deine)(?![\p{L}])/iu,
      de: /(?<![\p{L}])(the|you|your|is|are|and|of|with|what|this|that|it)(?![\p{L}])/iu,
    };
    const known = /Human in the Loop|University of Pennsylvania/g;
    for (const [l, p] of [['en', english], ['de', german]] as const) expect(written(p).filter(([, s]) => strange[l].test(s.replace(known, '')))).toEqual([]);
  });
  it('uses its own quotation marks and numbers', () => {
    const german_ = texts(german.text).filter(([, s]) => /["”‘]|\d\.\d\d?(?!\d)\s?%|\d%/.test(s) || (s.match(/„/g) ?? []).length !== (s.match(/“/g) ?? []).length);
    expect(german_).toEqual([]);
    expect(texts(english.text).filter(([, s]) => /["„]/.test(s.replace(/„[XYZ]“/g, '')))).toEqual([]);
    expect(num(1234.5, 1)).toBe(lang === 'de' ? '1.234,5' : '1,234.5');
  });
  it('speaks sentences that fit on the screen', () => {
    for (const [id, lines] of Object.entries(pack.voice)) for (const s of lines) expect(s.length, `${id}: ${s}`).toBeLessThan(170);
  });
});

describe('the code', () => {
  const files = readdirSync(new URL('../../src/', import.meta.url), { recursive: true, encoding: 'utf8' }).map((f) => f.replaceAll('\\', '/')).filter((f) => f.endsWith('.ts') && !f.startsWith('text/'));
  it('contains no sentences: they belong into src/text, in every language', () => {
    expect(files.length).toBeGreaterThan(50);
    const found = files.flatMap((f) => readFileSync(new URL(`../../src/${f}`, import.meta.url), 'utf8').split('\n').flatMap((line, i) => {
      // What the browser or the graphics card reads, and errors that only developers see.
      if (/new Error\(|^\s*(import|\*|\/\/|\/\*)|(vertex|fragment)Shader/.test(line)) return [];
      const quoted = [...line.replace(/\/\/ .*$|\/\*.*?\*\//g, '').matchAll(/'((?:[^'\\]|\\.)*)'|"([^"]*)"|`([^`]*)`/g)].map((m) => (m[1] ?? m[2] ?? m[3]!).replace(/\$\{[^}]*\}/g, '1'));
      return quoted.filter((s) => /\p{L}{2,}[,:]? \p{L}+[,:]? \p{L}{2,}/u.test(s)).map((s) => `${f}:${i + 1} ${s}`);
    }));
    expect(found).toEqual([]);
  });
});

describe('choosing a language', () => {
  it('asks the address first, then what was chosen before, then the browser', () => {
    const at = (address: string) => new URL('https://x.test/LearnAI/' + address);
    expect(wanted(at('de/'), 'en', ['en-US'])).toBe('de');
    expect(wanted(at('en/?chapter=2'), 'de', ['de-DE'])).toBe('en');
    expect(wanted(at('de'), 'en', [])).toBe('de');
    expect(wanted(at('de/index.html'), 'en', [])).toBe('de');
    expect(wanted(at('?lang=de'), 'en', ['en-US'])).toBe('de');
    expect(wanted(at('?chapter=2'), 'en', ['de-DE'])).toBe('en');
    expect(wanted(at(''), undefined, ['de-AT', 'en'])).toBe('de');
    expect(wanted(at(''), undefined, ['fr-FR', 'de', 'en'])).toBe('de');
    expect(wanted(at(''), undefined, ['fr-FR'])).toBe('en');
    expect(wanted(at('fr/?lang=xx'), 'yy', [])).toBe('en');
  });
  it('is kept with the progress, and nonsense is thrown away', () => {
    expect(readSave('{"version":2,"lang":"de","done":["feed"]}')).toMatchObject({ lang: 'de', done: ['feed'] });
    expect(readSave('{"version":2,"lang":"klingon"}').lang).toBeUndefined();
    expect(Object.keys(LANGUAGES)).toEqual([...LANGS]);
  });
});
