/**
 * The made-up harbour tools for scripts/runs.ts: a small MCP server that talks over standard input and
 * output, as real tools do. A real AI uses these tools, and everything they answer stands in the
 * package of its language.   node scripts/harbour.ts en|de <id of the run>
 */
import { createInterface } from 'node:readline';
import { type Lang, use } from '../src/text/lang.ts';
import type { ToolId } from '../src/text/pack.ts';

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
const list = plan.tools.map((id) => {
  const { name, about, input = {} } = tools[id];
  return {
    name, description: about,
    inputSchema: { type: 'object', properties: Object.fromEntries(Object.entries(input).map(([k, v]) => [k, { type: id === 'move' ? 'number' : 'string', description: v }])), required: Object.keys(input) },
  };
});

const answer = (id: unknown, result: unknown) => process.stdout.write(JSON.stringify({ jsonrpc: '2.0', id, result }) + '\n');
for await (const l of createInterface({ input: process.stdin })) {
  if (!l.trim()) continue;
  const { id, method, params } = JSON.parse(l) as { id?: number; method: string; params?: { protocolVersion?: string; name?: string; arguments?: Record<string, unknown> } };
  if (id === undefined) continue;
  if (method === 'initialize') answer(id, { protocolVersion: params?.protocolVersion ?? '2025-06-18', capabilities: { tools: {} }, serverInfo: { name: 'harbour', version: '1.0.0' } });
  else if (method === 'tools/list') answer(id, { tools: list });
  else if (method === 'tools/call') {
    const which = plan.tools.find((t) => tools[t].name === params?.name);
    answer(id, which ? { content: [{ type: 'text', text: DO[which](params?.arguments ?? {}) }] } : { content: [{ type: 'text', text: 'unknown tool' }], isError: true });
  } else answer(id, {});
}
