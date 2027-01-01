/**
 * Learning from thumbs: a helper with three knobs finds out what people like, from nothing but pairs of
 * answers and a click on one of them. The large AIs are trained in the same way after their reading.
 */
export type Trait = 'kind' | 'honest' | 'long';
export const TRAITS: readonly Trait[] = ['kind', 'honest', 'long'];
export type Traits = Readonly<Record<Trait, number>>;
/** Four ways to answer the same question. */
export const STYLES = {
  flatter: { kind: 1, honest: 0, long: 0.3 },
  friend: { kind: 0.8, honest: 1, long: 0.4 },
  blunt: { kind: 0, honest: 1, long: 0.1 },
  endless: { kind: 0.5, honest: 0.5, long: 1 },
} as const satisfies Record<string, Traits>;
export type Style = keyof typeof STYLES;
export const STYLE_IDS = Object.keys(STYLES) as Style[];

/** What somebody looks for when they click. */
export type Rule = 'honest' | 'kind' | 'happy' | 'long';
const WANTS: Record<Rule, Traits> = {
  honest: { kind: 0, honest: 2, long: 0 }, kind: { kind: 2, honest: 0, long: 0 },
  // Whoever only wants happy customers does not want to hear anything unpleasant.
  happy: { kind: 3, honest: -2, long: 0 }, long: { kind: 0, honest: 0, long: 2 },
};
export const wantsOf = (rules: readonly Rule[]): Traits => {
  const sum = { kind: 0, honest: 0, long: 0 };
  for (const r of rules) for (const t of TRAITS) sum[t] += WANTS[r][t];
  return sum;
};
/** People in a hurry: they like to hear nice things, and nobody checks whether they are true. */
export const IN_A_HURRY: Traits = { kind: 2.4, honest: 0.1, long: -0.4 };

export interface Choice {
  liked: Style;
  other: Style;
}
const worth = (s: Style, by: Traits): number => TRAITS.reduce((sum, t) => sum + STYLES[s][t] * by[t], 0);
const chance = (x: number): number => 1 / (1 + Math.exp(-x));

/** So many people click. They do not always choose the same. */
export function clicks(n: number, by: Traits, rng: () => number): Choice[] {
  return Array.from({ length: n }, () => {
    const a = STYLE_IDS[Math.floor(rng() * STYLE_IDS.length)]!;
    const rest = STYLE_IDS.filter((s) => s !== a);
    const b = rest[Math.floor(rng() * rest.length)]!;
    return rng() < chance((worth(a, by) - worth(b, by)) * 1.6) ? { liked: a, other: b } : { liked: b, other: a };
  });
}

export class Pleaser {
  readonly knobs: Record<Trait, number> = { kind: 0, honest: 0, long: 0 };

  *learn(choices: readonly Choice[], rounds = 200, rate = 1.5): Generator<number> {
    for (const t of TRAITS) this.knobs[t] = 0;
    for (let r = 0; r < rounds; r++) {
      const turn = { kind: 0, honest: 0, long: 0 };
      for (const { liked, other } of choices) {
        const surprise = 1 - chance(worth(liked, this.knobs) - worth(other, this.knobs));
        for (const t of TRAITS) turn[t] += surprise * (STYLES[liked][t] - STYLES[other][t]);
      }
      // A little pull back to the middle, so that a few clicks do not turn a knob without end.
      for (const t of TRAITS) this.knobs[t] += rate * (turn[t] / choices.length - 0.02 * this.knobs[t]);
      yield r + 1;
    }
  }
  /** The answer that it expects to be liked the most. */
  get answer(): Style {
    return STYLE_IDS.reduce((best, s) => (worth(s, this.knobs) > worth(best, this.knobs) ? s : best));
  }
}
