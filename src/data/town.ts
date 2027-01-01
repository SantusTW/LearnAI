/** What chapter 5 counts with: the power station, and the town meeting. The numbers in here are made up. */

// --- the power station ----------------------------------------------------------------

export type Engine = 'none' | 'small' | 'large';
/** How many lamps of the town go out for one job. A real difference like this exists, but nobody knows it exactly. */
export const LAMPS: Record<Engine, number> = { none: 0, small: 1, large: 8 };
export const ALL_LAMPS = 24;
/** The smallest engine that does each job well. */
export const JOBS = { sum: 'none', thanks: 'small', contract: 'large', mails: 'small', bus: 'none', plan: 'large' } as const satisfies Record<string, Engine>;
export type Job = keyof typeof JOBS;
export const JOB_IDS = Object.keys(JOBS) as Job[];
const SIZE: Record<Engine, number> = { none: 0, small: 1, large: 2 };
/** Too small, just right, or larger than needed. */
export const fits = (job: Job, engine: Engine): 'small' | 'right' | 'large' => {
  const d = SIZE[engine] - SIZE[JOBS[job]];
  return d < 0 ? 'small' : d > 0 ? 'large' : 'right';
};

// --- the town meeting --------------------------------------------------------------------

export type Measure = 'privacy' | 'human' | 'fair' | 'label' | 'small' | 'local' | 'school' | 'counter' | 'cameras' | 'alone';
/** What every measure costs, in coins. Letting the AI decide alone costs nothing. */
export const COST: Record<Measure, number> = { privacy: 2, human: 3, fair: 2, label: 1, small: 1, local: 3, school: 2, counter: 3, cameras: 2, alone: 0 };
export const MEASURES = Object.keys(COST) as Measure[];
export const COINS = 9;

export type Group = 'nurses' | 'old' | 'far' | 'shops' | 'parents' | 'young';
interface Wishes {
  /** What they do not want at all. */
  fears: readonly Measure[];
  /** Four people. Each of them needs one measure out of every list. */
  needs: readonly (readonly (readonly Measure[])[])[];
}
export const GROUPS: Record<Group, Wishes> = {
  nurses: { fears: ['alone'], needs: [[['privacy', 'local']], [['privacy', 'local']], [['privacy']], [['privacy', 'local'], ['human']]] },
  old: { fears: ['alone'], needs: [[['counter']], [['counter', 'school']], [['counter', 'school']], [['counter'], ['label']]] },
  far: { fears: ['alone', 'cameras'], needs: [[['fair']], [['fair', 'human']], [['fair', 'human']], [['fair'], ['human']]] },
  shops: { fears: ['alone'], needs: [[['label', 'small']], [['small']], [['label', 'school']], [['small', 'local']]] },
  parents: { fears: ['alone', 'cameras'], needs: [[['human']], [['human', 'label']], [['privacy', 'school']], [['human'], ['school']]] },
  young: { fears: ['alone', 'cameras'], needs: [[['small', 'local']], [['school', 'label']], [['label']], [['small'], ['fair']]] },
};
export const GROUP_IDS = Object.keys(GROUPS) as Group[];
export const PEOPLE = GROUP_IDS.length * 4;
/** Two out of three. */
export const MOST = 16;

export const handsOf = (g: Group, chosen: ReadonlySet<Measure>): boolean[] =>
  GROUPS[g].needs.map((lists) => !GROUPS[g].fears.some((m) => chosen.has(m)) && lists.every((one) => one.some((m) => chosen.has(m))));
export const spent = (chosen: ReadonlySet<Measure>): number => [...chosen].reduce((sum, m) => sum + COST[m], 0);
export interface Vote {
  hands: number;
  /** Groups in which nobody raises a hand. */
  left: Group[];
  passed: boolean;
}
export function vote(chosen: ReadonlySet<Measure>): Vote {
  const all = GROUP_IDS.map((g) => [g, handsOf(g, chosen).filter(Boolean).length] as const);
  const hands = all.reduce((sum, [, n]) => sum + n, 0);
  const left = all.filter(([, n]) => n === 0).map(([g]) => g);
  return { hands, left, passed: hands >= MOST && left.length === 0 };
}
