/**
 * Records how a real AI works as an agent in the harbour of chapter 3, with the Claude program on your
 * own computer.
 *   node scripts/runs.ts <path to claude> en|de [all | id ...]
 * Every run in src/data/runs.ts is done once, in the chosen language, from an empty folder. The AI gets
 * only the made-up tools of scripts/harbour.ts, which are connected with MCP. Nothing is changed in
 * what it says and does. Only runs that are new or different are done again, unless "all" is given.
 *
 * The program itself tells the AI the address of the account and the name of the folder. Runs that
 * repeat anything of that are refused, because everything here becomes public.
 */
import { spawn } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir, userInfo } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import type { Plan } from '../src/data/runs.ts';
import { type Lang, LANGS, use } from '../src/text/lang.ts';
import type { Run, Step } from '../src/text/pack.ts';

const MODEL = 'claude-sonnet-5-6';
const NAME = 'Claude Sonnet 5.6';
const AT_ONCE = 4;
const [program, lang, ...which] = process.argv.slice(2);
if (!program || !LANGS.includes(lang as Lang)) throw new Error(`usage: node scripts/runs.ts <path to claude> ${LANGS.join('|')} [all | id ...]`);
await use(lang as Lang);
const { PLANS } = await import('../src/data/runs.ts');
const { pack } = await import('../src/text/lang.ts');

const file = new URL(`../src/text/${lang}/runs.json`, import.meta.url);
const old = JSON.parse(readFileSync(file, 'utf8')) as { date: string; runs: Record<string, Run> };
const runs: Record<string, Run> = {};
const folder = mkdtempSync(join(tmpdir(), 'runs-'));
const PRIVATE = new RegExp(`@|${userInfo().username}|[a-z]:\\\\`, 'i');

interface Event {
  type: string;
  is_error?: boolean;
  result?: string;
  message?: { content: ({ type: 'text'; text: string } | { type: 'tool_use'; name: string; input: Record<string, string | number> } | { type: 'tool_result'; content: string | { text: string }[] })[] };
}
function run(p: Plan): Promise<Step[]> {
  return new Promise((ok, no) => {
    const server = { mcpServers: { harbour: { command: process.execPath, args: [fileURLToPath(new URL('harbour.ts', import.meta.url)), lang!, p.id] } } };
    const args = ['-p', '--model', MODEL, '--tools', '', '--system-prompt', pack.harbour.setup, '--setting-sources', '', '--strict-mcp-config', '--disable-slash-commands', '--no-session-persistence', '--output-format', 'stream-json', '--verbose',
      ...(p.tools.length ? ['--mcp-config', JSON.stringify(server), '--allowedTools', 'mcp__harbour'] : [])];
    const c = spawn(program!, args, { cwd: folder });
    let out = '';
    let bad = '';
    c.stdout.on('data', (d: Buffer) => (out += d.toString()));
    c.stderr.on('data', (d: Buffer) => (bad += d.toString()));
    c.on('error', no);
    c.on('close', () => {
      try {
        const events = out.split('\n').filter(Boolean).map((l) => JSON.parse(l) as Event);
        const end = events.find((e) => e.type === 'result');
        if (!end || end.is_error) throw new Error(end?.result ?? 'no result');
        ok(events.flatMap((e) => (e.type === 'assistant' || e.type === 'user' ? e.message!.content : [])).flatMap((c): Step[] => {
          if (c.type === 'text') return [{ say: c.text.trim() }];
          if (c.type === 'tool_use') return [{ use: c.name.replace('mcp__harbour__', ''), with: c.input }];
          if (c.type === 'tool_result') return [{ got: typeof c.content === 'string' ? c.content : c.content.map((t) => t.text).join('\n') }];
          return [];
        }));
      } catch (e) {
        no(new Error(`${e instanceof Error ? e.message : String(e)}: ${out.slice(-300)} ${bad.slice(0, 300)}`));
      }
    });
    c.stdin.end(p.order);
  });
}

let failed = 0;
let fresh = 0;
try {
  const queue = [...PLANS];
  await Promise.all(Array.from({ length: AT_ONCE }, async () => {
    for (let p = queue.shift(); p; p = queue.shift()) {
      const had = old.runs[p.id];
      if (had?.order === p.order && !which.includes('all') && !which.includes(p.id)) {
        runs[p.id] = had;
        continue;
      }
      try {
        const steps = await run(p);
        if (PRIVATE.test(JSON.stringify(steps))) throw new Error('the run contains something private');
        runs[p.id] = { order: p.order, steps };
        fresh++;
        console.log(p.id);
      } catch (e) {
        failed++;
        console.error(`${p.id}: ${e instanceof Error ? e.message : String(e)}`);
      }
    }
  }));
  const today = new Date().toLocaleDateString(lang === 'en' ? 'en-GB' : lang, { day: 'numeric', month: 'long', year: 'numeric' });
  writeFileSync(file, JSON.stringify({ ai: NAME, date: fresh ? today : old.date, runs: Object.fromEntries(PLANS.filter((p) => runs[p.id]).map((p) => [p.id, runs[p.id]])) }, null, 1) + '\n');
} finally {
  rmSync(folder, { recursive: true, force: true });
}
if (failed) throw new Error(`${failed} runs are missing. Run this again, and only they are done.`);
