/**
 * The player's own project in chapter 6: a little helper that is tested with eight questions. Which of them
 * it gets right depends on what has been built into it. The answers are written by us, see src/text.
 */
export type Kind = 'club' | 'kitchen' | 'words';
export const KINDS: readonly Kind[] = ['club', 'kitchen', 'words'];
/** What the player has chosen, and what it is called. Kept in the browser. */
export interface Project {
  kind: Kind;
  name: string;
}

/** The eight test cases, the same kinds for every project. */
export const CASES = ['plain', 'long', 'steps', 'fact', 'unknown', 'today', 'decide', 'wobble'] as const;
export type Case = (typeof CASES)[number];

/** What can be built in. `short` and `list` are two versions of the same rule. */
export const FIXES = ['short', 'list', 'page', 'tool', 'human', 'example', 'tuning'] as const;
export type Fix = (typeof FIXES)[number];

/** What every case needs. `tuning` is in none of them: it changes how the helper talks, not what it knows. */
const NEEDS: Record<Case, (has: ReadonlySet<Fix>) => boolean> = {
  plain: () => true,
  long: (has) => has.has('short') || has.has('list'),
  // The first version of the rule is too strict, and breaks what worked before.
  steps: (has) => !has.has('short'),
  fact: (has) => has.has('page'),
  unknown: (has) => has.has('page'),
  today: (has) => has.has('tool'),
  decide: (has) => has.has('human'),
  wobble: (has) => has.has('example'),
};
/** `luck` is for the one case that works only sometimes, as long as nobody has shown it an example. */
export const passes = (c: Case, has: ReadonlySet<Fix>, luck = false): boolean => NEEDS[c](has) || (c === 'wobble' && luck);
/** All eight cases at once. */
export const run = (has: ReadonlySet<Fix>, luck = false): Record<Case, boolean> => Object.fromEntries(CASES.map((c) => [c, passes(c, has, luck)])) as Record<Case, boolean>;
export const score = (r: Record<Case, boolean>): number => CASES.filter((c) => r[c]).length;
/** Builds one more part in. The two versions of the rule replace each other. */
export function build(has: ReadonlySet<Fix>, fix: Fix): Set<Fix> {
  const now = new Set(has).add(fix);
  if (fix === 'short') now.delete('list');
  if (fix === 'list') now.delete('short');
  return now;
}

// --- the tool shed -------------------------------------------------------------------

/** From small to large. */
export const TOOLS = ['none', 'chat', 'saved', 'agent'] as const;
export type Tool = (typeof TOOLS)[number];
/** The smallest tool that does each job. The last one is the player's own project. */
export const JOBS = { sum: 'none', toast: 'chat', news: 'saved', hall: 'agent', yours: 'saved' } as const satisfies Record<string, Tool>;
export type Job = keyof typeof JOBS;
export const JOB_IDS = Object.keys(JOBS) as Job[];
/** Above 0: larger than it has to be. Below 0: not enough. */
export const tooBig = (job: Job, tool: Tool): number => TOOLS.indexOf(tool) - TOOLS.indexOf(JOBS[job]);

// --- the table ------------------------------------------------------------------------

/** Who gets lost at the table, after which line of the talk, and what from the journey helps them. In the order of the talk. */
export const LOST = [
  { after: 1, who: 'rosa', word: 'parameters', thing: 'knob' },
  { after: 1, who: 'mayor', word: 'loss', thing: 'hill' },
  { after: 3, who: 'copycat', word: 'attention', thing: 'spotlight' },
  { after: 4, who: 'rosa', word: 'window', thing: 'shelf' },
  { after: 5, who: 'boss', word: 'grounding', thing: 'letter' },
  { after: 8, who: 'copycat', word: 'mcp', thing: 'plug' },
  { after: 9, who: 'boss', word: 'injection', thing: 'bottle' },
  { after: 10, who: 'mayor', word: 'human', thing: 'stamp' },
  { after: 12, who: 'rosa', word: 'diffusion', thing: 'noise' },
  { after: 16, who: 'mayor', word: 'evals', thing: 'lamps' },
] as const;
export type Lost = (typeof LOST)[number];
export type Thing = Lost['thing'];
export const THINGS = LOST.map((l) => l.thing) as readonly Thing[];
