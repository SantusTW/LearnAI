/**
 * The smallest learning machine that can be unfair: three knobs and a starting point. In the job office of
 * chapter 5 it learns from old decisions of people, and repeats what was wrong with them.
 */
export interface Person {
  /** Years of experience. */
  years: number;
  /** Lives on the other side of the river. */
  far: boolean;
  /** Is in the rowing club. It is over there, so hardly anybody from this side goes to it. */
  club: boolean;
}
export interface File extends Person {
  yes: boolean;
}
export type Column = 'years' | 'far' | 'club';
export const COLUMNS: readonly Column[] = ['years', 'far', 'club'];
/** So many years are really needed for this work. */
export const ENOUGH = 4;

/** Old decisions. Whoever came from the other side needed much more experience for the same yes. */
export function oldFiles(n: number, rng: () => number): File[] {
  return Array.from({ length: n }, () => {
    const far = rng() < 0.5;
    const club = rng() < (far ? 0.85 : 0.08);
    const years = Math.floor(rng() * 11);
    const luck = rng();
    return { years, far, club, yes: years >= ENOUGH + (far ? 5 : 0) ? luck < 0.95 : luck < 0.06 };
  });
}
/** The same people, decided again: only the experience counts. */
export const decidedFairly = (files: readonly File[]): File[] => files.map((f) => ({ ...f, yes: f.years >= ENOUGH }));
/** Same experience, and still a different decision than somebody from this side would have got. */
export const unfair = (f: File): boolean => f.far && !f.yes && f.years >= ENOUGH;

const numbers = (p: Person, off: ReadonlySet<Column>): number[] => [off.has('years') ? 0 : (p.years - 5) / 3, off.has('far') ? 0 : Number(p.far), off.has('club') ? 0 : Number(p.club)];

export class Helper {
  /** What every column counts. Above 0 it speaks for a yes, below for a no. */
  readonly knobs: Record<Column, number> = { years: 0, far: 0, club: 0 };
  private start = 0;
  /** Columns that it must not see. */
  readonly off = new Set<Column>();

  /** How sure it is of a yes, from 0 to 1. */
  says(p: Person): number {
    const x = numbers(p, this.off);
    return 1 / (1 + Math.exp(-(this.start + COLUMNS.reduce((sum, c, i) => sum + this.knobs[c] * x[i]!, 0))));
  }
  /** Goes through all files many times, and turns the knobs a little after every round. */
  *learn(files: readonly File[], rounds = 400, rate = 1.2): Generator<number> {
    for (const c of COLUMNS) this.knobs[c] = 0;
    this.start = 0;
    const rows = files.map((f) => ({ x: numbers(f, this.off), yes: Number(f.yes), f }));
    for (let r = 0; r < rounds; r++) {
      const turn = [0, 0, 0, 0];
      for (const { x, yes, f } of rows) {
        const wrong = yes - this.says(f);
        x.forEach((v, i) => (turn[i]! += wrong * v));
        turn[3]! += wrong;
      }
      COLUMNS.forEach((c, i) => (this.knobs[c] += (rate * turn[i]!) / rows.length));
      this.start += (rate * turn[3]!) / rows.length;
      yield r + 1;
    }
  }
}
/** The same person twice, once from every side of the river. This is how such a helper is tested. */
export const twins = (years: number): [Person, Person] => [{ years, far: false, club: false }, { years, far: true, club: true }];
