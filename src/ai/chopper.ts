/**
 * The chopper cuts text into pieces ("tokens") and glues them back together.
 *
 * It learns its pieces from the books: start with single letters, then keep
 * joining the pair that shows up most often. Common words end up as one piece,
 * words it never saw stay in several pieces. Real chat AIs do the same
 * (byte-pair encoding), only with far more text.
 */

/** Marks the start and end of a story. Always piece number 0. */
export const END = '¶';
export const END_ID = 0;

/** The letters a language is written with. */
export interface Alphabet {
  letters: string;
  /** Capital letters count as small ones. Not in German, where they show what is a thing. */
  small: boolean;
}
const SIGNS = "0123456789 .,!?'";

export class Chopper {
  readonly pieces: string[];
  private readonly ids: Map<string, number>;
  private readonly rank: Map<string, number>;
  private readonly cache = new Map<string, number[]>();
  private readonly alphabet: Alphabet;

  constructor(alphabet: Alphabet, merges: readonly (readonly [string, string])[]) {
    this.alphabet = alphabet;
    this.pieces = [END, ...alphabet.letters, ...SIGNS];
    this.rank = new Map();
    const seen = new Set(this.pieces);
    merges.forEach(([a, b], i) => {
      this.rank.set(a + '\u0000' + b, i);
      if (!seen.has(a + b)) {
        seen.add(a + b);
        this.pieces.push(a + b);
      }
    });
    this.ids = new Map(this.pieces.map((p, i) => [p, i]));
  }

  /** Learn pieces from text until every word that appears often enough is one piece. */
  static learn(alphabet: Alphabet, text: string, maxMerges = 2000, minCount = 2): Chopper {
    const counts = new Map<string, number>();
    for (const w of splitWords(alphabet, text)) {
      if (w !== END) counts.set(w, (counts.get(w) ?? 0) + 1);
    }
    const words = [...counts].map(([w, n]) => ({ parts: [...w], n }));
    const merges: [string, string][] = [];

    while (merges.length < maxMerges) {
      const pairs = new Map<string, number>();
      for (const { parts, n } of words) {
        for (let i = 0; i + 1 < parts.length; i++) {
          const key = parts[i] + '\u0000' + parts[i + 1];
          pairs.set(key, (pairs.get(key) ?? 0) + n);
        }
      }
      let best = '';
      let bestN = minCount - 1;
      for (const [key, n] of pairs) {
        if (n > bestN || (n === bestN && best !== '' && key < best)) {
          best = key;
          bestN = n;
        }
      }
      if (best === '') break;
      const [a, b] = best.split('\u0000') as [string, string];
      merges.push([a, b]);
      for (const word of words) word.parts = joinPair(word.parts, a, b);
    }
    return new Chopper(alphabet, merges);
  }

  get size(): number {
    return this.pieces.length;
  }

  chop(text: string): number[] {
    const out: number[] = [];
    for (const w of splitWords(this.alphabet, text)) out.push(...this.chopWord(w));
    return out;
  }

  private chopWord(word: string): number[] {
    const known = this.cache.get(word);
    if (known) return known;
    let parts = word === END ? [END] : [...word];
    for (;;) {
      let bestRank = Infinity;
      let at = -1;
      for (let i = 0; i + 1 < parts.length; i++) {
        const r = this.rank.get(parts[i] + '\u0000' + parts[i + 1]);
        if (r !== undefined && r < bestRank) {
          bestRank = r;
          at = i;
        }
      }
      if (at < 0) break;
      parts = joinPair(parts, parts[at]!, parts[at + 1]!);
    }
    const ids = parts.map((p) => this.ids.get(p)!);
    this.cache.set(word, ids);
    return ids;
  }

  glue(ids: readonly number[]): string {
    return ids.map((i) => this.pieces[i]).join('');
  }

  idOf(piece: string): number | undefined {
    return this.ids.get(piece);
  }
}

/** Words carry the space in front of them, punctuation stands alone. */
function splitWords({ letters, small }: Alphabet, text: string): string[] {
  return (small ? text.toLowerCase() : text).match(new RegExp(` ?[${letters}0-9']+|[.,!?]|¶| `, 'g')) ?? [];
}

function joinPair(parts: string[], a: string, b: string): string[] {
  const out: string[] = [];
  for (let i = 0; i < parts.length; i++) {
    if (parts[i] === a && parts[i + 1] === b) {
      out.push(a + b);
      i++;
    } else {
      out.push(parts[i]!);
    }
  }
  return out;
}

/** Begins every sentence with a capital letter. */
export function pretty(text: string): string {
  return text
    .replaceAll(END, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/(^|[.!?] )(\p{Ll})/gu, (_, a: string, b: string) => a + b.toUpperCase());
}
