/** A small MCP server that talks over standard input and output, as real tools do. The made-up tools of the recordings are connected with it. */
import { createInterface } from 'node:readline';

export interface McpTool {
  name: string;
  about: string;
  /** What the AI has to say when it uses the tool. */
  input?: Record<string, { type: 'string' | 'number'; about: string }>;
  use(input: Record<string, unknown>): string;
}
export async function serve(server: string, tools: readonly McpTool[]): Promise<void> {
  const answer = (id: unknown, result: unknown) => process.stdout.write(JSON.stringify({ jsonrpc: '2.0', id, result }) + '\n');
  const list = tools.map(({ name, about, input = {} }) => ({
    name, description: about,
    inputSchema: { type: 'object', properties: Object.fromEntries(Object.entries(input).map(([k, v]) => [k, { type: v.type, description: v.about }])), required: Object.keys(input) },
  }));
  for await (const l of createInterface({ input: process.stdin })) {
    if (!l.trim()) continue;
    const { id, method, params } = JSON.parse(l) as { id?: number; method: string; params?: { protocolVersion?: string; name?: string; arguments?: Record<string, unknown> } };
    if (id === undefined) continue;
    if (method === 'initialize') answer(id, { protocolVersion: params?.protocolVersion ?? '2025-06-18', capabilities: { tools: {} }, serverInfo: { name: server, version: '1.0.0' } });
    else if (method === 'tools/list') answer(id, { tools: list });
    else if (method === 'tools/call') {
      const tool = tools.find((t) => t.name === params?.name);
      answer(id, tool ? { content: [{ type: 'text', text: tool.use(params?.arguments ?? {}) }] } : { content: [{ type: 'text', text: 'unknown tool' }], isError: true });
    } else answer(id, {});
  }
}
