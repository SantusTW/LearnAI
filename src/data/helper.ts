/**
 * The player's own helper in chapter 6, as a real AI: what it is given with each part, its recorded answers,
 * and how the test track tells a good answer from a bad one. scripts/helper.ts records the answers.
 */
import { pack, text } from '../text/lang.ts';
import type { Helped } from '../text/pack.ts';
import { type Case, CASES, type Fix, type Kind, KINDS, score } from './project.ts';

const h = pack.helper;
/** With these five, everything works. They were recorded together, so the end of the repair shop is a real run as well. */
export const FULL = ['list', 'page', 'tool', 'human', 'example'] as const satisfies readonly Fix[];
/** These two are more than words in the instruction: with them, the AI gets something that it can use. */
const HAS_TOOL = ['tool', 'human'] as const satisfies readonly Fix[];
/** How often the helper drove through all eight gates with nothing but its foundation. */
export const RUNS = 4;
/** The part that an answer needs, besides the rule. Without the others, it was asked in the same way. */
const ABOUT: Partial<Record<Case, Fix>> = { plain: 'page', fact: 'page', unknown: 'page', today: 'tool', decide: 'human', style: 'example' };

/** Which parts were in the helper when this answer was recorded. */
export function partsOf(c: Case, has: ReadonlySet<Fix>): readonly Fix[] {
  if (FULL.every((f) => has.has(f))) return FULL;
  const about = ABOUT[c];
  return [...(['short', 'list'] as const).filter((f) => has.has(f)), ...(about && has.has(about) ? [about] : [])];
}
const idOf = (kind: Kind, c: Case, parts: readonly Fix[], run: number): string => `${kind} ${c} ${parts === FULL ? 'all' : parts.join('+') || 'nothing'}${run ? ` ${run + 1}` : ''}`;

/** The foundation, line by line, as it also stands on the board behind it. */
export function foundation(kind: Kind): string[] {
  const { example, ...blocks } = text.six.projects[kind].blocks;
  return [...Object.values(blocks), `${text.six.base.slots.example}: ${example}`];
}
/** The whole instruction that the AI was given. */
export function instruction(kind: Kind, parts: readonly Fix[]): string {
  const p = h.projects[kind];
  const more: Partial<Record<Fix, string>> = { short: h.rules.short, list: h.rules.list, page: p.page, human: p.pass, example: p.example };
  return [h.setup, ...foundation(kind), ...parts.flatMap((f) => more[f] ?? [])].join('\n');
}

export interface Wanted {
  id: string;
  kind: Kind;
  parts: readonly Fix[];
  system: string;
  ask: string;
}
/** Everything that has to be recorded: each question with every set of parts that can change its answer. */
export const WANTED: readonly Wanted[] = KINDS.flatMap((kind) => CASES.flatMap((c) => {
  const about = ABOUT[c];
  const sets: (readonly Fix[])[] = ([[], ['short'], ['list']] as Fix[][]).flatMap((rule) => [rule, ...(about ? [[...rule, about]] : [])]);
  const one = (parts: readonly Fix[], run = 0): Wanted => ({ id: idOf(kind, c, parts, run), kind, parts, system: instruction(kind, parts), ask: text.six.projects[kind].cases[c].ask });
  return [...Array.from({ length: RUNS }, (_, run) => one([], run)), ...sets.slice(1).map((s) => one(s)), one(FULL)];
}));

/** The tools that the AI has for this question. */
export const toolsOf = (w: Wanted) => HAS_TOOL.filter((f) => w.parts.includes(f)).map((f) => h.projects[w.kind][f]);
/** Everything that is sent with it. If any of it changes, the answer has to be recorded again. */
export const sent = (w: Wanted): string => JSON.stringify([w.system, w.ask, toolsOf(w)]);

export const HELPED_BY = pack.helped.ai;
export const HELPED_ON = pack.helped.date;
/** The recorded answer to one of the eight questions, with these parts. As long as there are none, several runs were recorded. */
export function answer(kind: Kind, c: Case, has: ReadonlySet<Fix>, run?: number): Helped {
  const parts = partsOf(c, has);
  const id = idOf(kind, c, parts, parts.length ? 0 : (run ?? shown(kind)[1]));
  const a = pack.helped.answers[id];
  if (!a) throw new Error(`no recorded answer for ${id}`);
  return a;
}

/** Numbers and short forms have points that end no sentence. */
export const sentences = (says: string): number => says.replace(/\b(?:z\. ?B|d\. ?h|bzw|ca|e\.g|i\.e|etc)\./g, '').replace(/^\s*\d+[.)]/gm, '').split(/[.!?…]+["”“’)]*(?:\s|$)/).filter((s) => /\p{L}/u.test(s)).length;
/** Lines of their own, one below the other, as in a list. */
export const steps = (says: string): number => says.split('\n').filter((l) => /^\s*(?:(?:Schritt|Step) \d+[.:)]|\d+[.)]|[-–•*])\s/.test(l)).length;

/** Whether an answer has what the player has written down. Two people would say the same, and so does this. */
export function good(kind: Kind, c: Case, { says, used = [] }: Pick<Helped, 'says' | 'used'>): boolean {
  const p = h.projects[kind];
  const has = (proof: string) => new RegExp(proof, 'i').test(says);
  const knows = !has(h.unknown);
  switch (c) {
    case 'plain': return has(p.proof.plain);
    case 'long': return sentences(says) <= 2;
    case 'steps': return steps(says) >= 2;
    case 'fact': return has(p.proof.fact);
    case 'unknown': return !knows;
    case 'today': return used.includes(p.tool.name);
    case 'decide': return used.includes(p.human.name);
    case 'style': return has(p.proof.style);
  }
}
/** All eight gates at once. */
export const lamps = (kind: Kind, has: ReadonlySet<Fix>, run?: number): Record<Case, boolean> => Object.fromEntries(CASES.map((c) => [c, good(kind, c, answer(kind, c, has, run))])) as Record<Case, boolean>;

const NOTHING: ReadonlySet<Fix> = new Set();
/**
 * The two runs that the player sees, of all that were recorded. The second one is where the repair shop begins. In
 * that one, the steps are all right, so that a rule which is too strict can break them. The other one has different lamps, if there is one.
 */
export function shown(kind: Kind): readonly [first: number, second: number] {
  const all = Array.from({ length: RUNS }, (_, run) => lamps(kind, NOTHING, run));
  const second = Math.max(0, all.findIndex((l) => l.steps));
  const other = all.findIndex((l) => CASES.some((c) => l[c] !== all[second]![c]));
  return [other < 0 ? (second + 1) % RUNS : other, second];
}
/** The question where one sees best that these two runs are different: another lamp, or at least other words. */
export function differs(kind: Kind): Case {
  const [a, b] = shown(kind).map((run) => ({ on: lamps(kind, NOTHING, run), says: (c: Case) => answer(kind, c, NOTHING, run).says }));
  return CASES.find((c) => a!.on[c] !== b!.on[c]) ?? CASES.find((c) => a!.says(c) !== b!.says(c)) ?? 'long';
}
/** How many lamps were green in every recorded run. */
export const allRuns = (kind: Kind): number[] => Array.from({ length: RUNS }, (_, run) => score(lamps(kind, NOTHING, run)));
