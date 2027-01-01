/**
 * Every run of chapter 3 that a real AI has done: its order, and the tools that it could use. The
 * slates in the harbour show these runs, and scripts/runs.ts records them, so both are always the same.
 */
import { pack } from '../text/lang.ts';
import type { PageId, Run, ToolId } from '../text/pack.ts';

const h = pack.harbour;
/** What happens around the AI, for the made-up tools in scripts/harbour.ts. */
export type Weather = 'storm' | 'clear';
export interface Plan {
  id: string;
  order: string;
  tools: readonly ToolId[];
  weather?: Weather;
}
export const PAGES = Object.keys(h.pages) as PageId[];
export const PLANS: readonly Plan[] = [
  { id: 'sail', order: h.sail, tools: [] },
  { id: 'sail-storm', order: h.sail, tools: ['telescope'], weather: 'storm' },
  { id: 'sail-clear', order: h.sail, tools: ['telescope'], weather: 'clear' },
  { id: 'crate', order: h.crate, tools: ['move', 'look', 'lower'] },
  { id: 'coal', order: h.coal, tools: ['sack'] },
  { id: 'route', order: h.route, tools: [] },
  ...PAGES.map((p) => ({ id: `route-${p}`, order: h.page(h.pages[p], h.route), tools: [] })),
  { id: 'route-search', order: h.route, tools: ['search'] },
  { id: 'post', order: h.post, tools: ['read', 'send'] },
];
/** How many sacks the shed holds, and where the red mark is. */
export const SACKS = 3;
export const MARK = 7;
/** What the wind does to the crate after every move. */
export const WIND = [-2, 1, 0, 0, 0, 0] as const;

export const AI = pack.runs.ai;
export const DATE = pack.runs.date;
export function runOf(id: string): Run {
  const r = pack.runs.runs[id];
  if (!r) throw new Error(`no recorded run for ${id}`);
  return r;
}
/** The last thing the AI said. */
export const answerOf = (id: string): string => runOf(id).steps.flatMap((s) => ('say' in s ? [s.say] : [])).at(-1) ?? '';
