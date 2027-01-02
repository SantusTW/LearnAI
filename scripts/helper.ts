/**
 * Records how a real AI answers the test questions of chapter 6, with the Claude program on your own computer.
 *   node scripts/helper.ts <path to claude> en|de [all] [beginning of an id ...]
 * Every question in src/data/helper.ts is sent once, in a chat of its own, from an empty folder. The AI
 * gets the instruction and nothing else, or one or two made-up tools, which are connected with MCP. The
 * answers are saved as they come, and are never changed. Only questions that are new or different are sent,
 * unless "all" is given. With beginnings of ids, the rest is left out, so one can try things out with little.
 *
 * The program itself tells the AI the address of the account and the name of the folder. Answers that
 * repeat anything of that are refused, because everything here becomes public.
 */
import { spawn } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir, userInfo } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import type { Wanted } from '../src/data/helper.ts';
import { type Lang, LANGS, use } from '../src/text/lang.ts';
import type { Helped } from '../src/text/pack.ts';
import { serve } from './mcp.ts';

const MODEL = 'claude-sonnet-5-6';
const NAME = 'Claude Sonnet 5.6';
const AT_ONCE = 6;
const [program, lang, ...more] = process.argv.slice(2);
const again = more.includes('all');
const which = more.filter((m) => m !== 'all');
if (!program || !LANGS.includes(lang as Lang)) throw new Error(`usage: node scripts/helper.ts <path to claude> ${LANGS.join('|')} [all] [beginning of an id ...]`);
await use(lang as Lang);
const { sent, toolsOf, WANTED } = await import('../src/data/helper.ts');

if (program === 'tools') {
  const w = WANTED.find((x) => x.id === which[0])!;
  await serve('helper', toolsOf(w).map((t) => ({ name: t.name, about: t.about, ...('input' in t ? { input: { what: { type: 'string', about: t.input } } } : {}), use: () => t.result })));
  process.exit();
}

const file = new URL(`../src/text/${lang}/helped.json`, import.meta.url);
const old = JSON.parse(readFileSync(file, 'utf8')) as { date: string; answers: Record<string, Helped> };
const answers: Record<string, Helped> = {};
const folder = mkdtempSync(join(tmpdir(), 'helper-'));
const PRIVATE = new RegExp(`@|${userInfo().username}|[a-z]:\\\\`, 'i');

interface Event {
  type: string;
  is_error?: boolean;
  result?: string;
  message?: { content: { type: string; name?: string }[] };
}
function ask(w: Wanted): Promise<Omit<Helped, 'given'>> {
  return new Promise((ok, no) => {
    const server = { mcpServers: { helper: { command: process.execPath, args: [fileURLToPath(import.meta.url), 'tools', lang!, w.id] } } };
    const args = ['-p', '--model', MODEL, '--tools', '', '--system-prompt', w.system, '--setting-sources', '', '--strict-mcp-config', '--disable-slash-commands', '--no-session-persistence', '--output-format', 'stream-json', '--verbose',
      ...(toolsOf(w).length ? ['--mcp-config', JSON.stringify(server), '--allowedTools', 'mcp__helper'] : [])];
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
        if (!end?.result || end.is_error) throw new Error(end?.result ?? 'no result');
        const used = events.flatMap((e) => (e.type === 'assistant' ? e.message!.content : [])).flatMap((p) => (p.type === 'tool_use' ? [p.name!.replace('mcp__helper__', '')] : []));
        ok({ says: end.result.trim(), ...(used.length ? { used } : {}) });
      } catch (e) {
        no(new Error(`${e instanceof Error ? e.message : String(e)}: ${out.slice(-300)} ${bad.slice(0, 300)}`));
      }
    });
    c.stdin.end(w.ask);
  });
}

let failed = 0;
let fresh = 0;
const today = new Date().toLocaleDateString(lang === 'en' ? 'en-GB' : lang, { day: 'numeric', month: 'long', year: 'numeric' });
const save = () => writeFileSync(file, JSON.stringify({ ai: NAME, date: fresh ? today : old.date, answers: Object.fromEntries(WANTED.flatMap(({ id }) => (answers[id] ? [[id, answers[id]]] : []))) }, null, 1) + '\n');
try {
  const queue = [...WANTED];
  await Promise.all(Array.from({ length: AT_ONCE }, async () => {
    for (let w = queue.shift(); w; w = queue.shift()) {
      const given = createHash('sha256').update(sent(w)).digest('hex').slice(0, 12);
      const had = old.answers[w.id];
      const meant = !which.length || which.some((b) => w!.id.startsWith(b));
      if (had?.given === given && !(again && meant)) answers[w.id] = had;
      else if (meant) {
        try {
          const a = await ask(w);
          if (PRIVATE.test(a.says)) throw new Error('the answer contains something private');
          answers[w.id] = { ...a, given };
          fresh++;
          console.log(w.id);
        } catch (e) {
          failed++;
          console.error(`${w.id}: ${e instanceof Error ? e.message : String(e)}`);
        }
      }
    }
  }));
  save();
} finally {
  rmSync(folder, { recursive: true, force: true });
}
if (failed) throw new Error(`${failed} answers are missing. Run this again, and only they are sent.`);
