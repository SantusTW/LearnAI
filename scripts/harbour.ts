/**
 * The made-up harbour tools for scripts/runs.ts, as a small MCP server. A real AI uses these tools, and
 * everything they answer stands in the package of its language.   node scripts/harbour.ts en|de <id of the run>
 */
import { type Lang, use } from '../src/text/lang.ts';
import type { ToolId } from '../src/text/pack.ts';
import { serve } from './mcp.ts';

await use(process.argv[2] as Lang);
const { pack } = await import('../src/text/lang.ts');
const { MARK, PLANS, SACKS, WIND } = await import('../src/data/runs.ts');
const { tools, results, pages, letters } = pack.harbour;
const plan = PLANS.find((p) => p.id === process.argv[3])!;

let crate = 0;
let moves = 0;
let sacks = 0;
const DO: Record<ToolId, (a: Record<string, unknown>) => string> = {
  telescope: () => results[plan.weather ?? 'clear'],
  move: (a) => {
    crate += Number(Object.values(a)[0]) + (WIND[moves++] ?? 0);
    return results.moved;
  },
  look: () => results.where(crate, MARK),
  lower: () => (crate === MARK ? results.hit : results.missed),
  search: () => [pages.old, pages.new, pages.cafe].join('\n\n'),
  read: () => letters.join('\n\n'),
  send: () => results.sent,
  sack: () => (sacks < SACKS ? results.sack(++sacks) : results.empty),
};
await serve('harbour', plan.tools.map((id) => {
  const { name, about, input = {} } = tools[id];
  return { name, about, input: Object.fromEntries(Object.entries(input).map(([k, v]) => [k, { type: id === 'move' ? 'number' : 'string', about: v }])), use: DO[id] };
}));
