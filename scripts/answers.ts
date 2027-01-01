/**
 * Records the answers of a real AI for chapter 2, with the Claude program on your own computer.
 *   node scripts/answers.ts <path to claude> en|de [all]
 * Every request in src/data/requests.ts is sent once, in the chosen language, from an empty folder and without tools.
 * Nothing is changed in the answers. Only requests that are new or different are sent again,
 * unless "all" is given.
 *
 * The program itself tells the AI the address of the account and the name of the folder. Answers that
 * repeat anything of that are refused, because everything here becomes public.
 */
import { spawn } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir, userInfo } from 'node:os';
import { join } from 'node:path';
import type { Recording, Request } from '../src/data/requests.ts';
import { type Lang, LANGS, use } from '../src/text/lang.ts';

const MODEL = 'claude-sonnet-5-6';
const NAME = 'Claude Sonnet 5.6';
const AT_ONCE = 4;
const [program, lang, all] = process.argv.slice(2);
if (!program || !LANGS.includes(lang as Lang)) throw new Error(`usage: node scripts/answers.ts <path to claude> ${LANGS.join('|')} [all]`);
// A new language has no answers yet.
const file = new URL(`../src/text/${lang}/answers.json`, import.meta.url);
if (!existsSync(file)) writeFileSync(file, '{ "ai": "", "date": "", "answers": {} }\n');
await use(lang as Lang);
const { REQUESTS, SETUP } = await import('../src/data/requests.ts');
const { pack } = await import('../src/text/lang.ts');

const old = JSON.parse(readFileSync(file, 'utf8')) as { answers: Record<string, Recording> };
const answers: Record<string, Recording> = {};
const folder = mkdtempSync(join(tmpdir(), 'answers-'));
const PRIVATE = new RegExp(`@|${userInfo().username}|[a-z]:\\\\`, 'i');

function ask(text: string): Promise<string> {
  return new Promise((ok, no) => {
    const args = ['-p', '--model', MODEL, '--tools', '', '--system-prompt', SETUP, '--setting-sources', '', '--strict-mcp-config', '--disable-slash-commands', '--no-session-persistence', '--output-format', 'json'];
    const p = spawn(program!, args, { cwd: folder });
    let out = '';
    let bad = '';
    p.stdout.on('data', (d: Buffer) => (out += d.toString()));
    p.stderr.on('data', (d: Buffer) => (bad += d.toString()));
    p.on('error', no);
    p.on('close', () => {
      try {
        const r = JSON.parse(out) as { is_error: boolean; result: string };
        if (r.is_error) no(new Error(r.result));
        else ok(r.result.trim());
      } catch {
        no(new Error(`no answer: ${out.slice(0, 200)} ${bad.slice(0, 200)}`));
      }
    });
    p.stdin.end(text);
  });
}

async function record(r: Request): Promise<void> {
  const before = r.after ? answers[r.after] : null;
  if (r.after && !before) throw new Error(`has to wait for ${r.after}`);
  // A chat app sends the whole conversation again with every message. So does this.
  const text = before ? pack.requests.again(before.request, before.answer, r.text) : r.text;
  const had = old.answers[r.id];
  const same = had?.request === r.text && (!r.after || old.answers[r.after]?.answer === before!.answer);
  if (!all && same) {
    answers[r.id] = had!;
    return;
  }
  const answer = await ask(text);
  if (PRIVATE.test(answer)) throw new Error('the answer contains something private');
  answers[r.id] = { request: r.text, answer };
  console.log(r.id);
}

let failed = 0;
try {
  for (const round of [REQUESTS.filter((r) => !r.after), REQUESTS.filter((r) => r.after)]) {
    const queue = [...round];
    await Promise.all(Array.from({ length: AT_ONCE }, async () => {
      for (let r = queue.shift(); r; r = queue.shift()) {
        try {
          await record(r);
        } catch (e) {
          failed++;
          console.error(`${r.id}: ${e instanceof Error ? e.message : String(e)}`);
        }
      }
    }));
  }
  const date = new Date().toLocaleDateString(lang === 'en' ? 'en-GB' : lang, { day: 'numeric', month: 'long', year: 'numeric' });
  writeFileSync(file, JSON.stringify({ ai: NAME, date, answers: Object.fromEntries(REQUESTS.filter((r) => answers[r.id]).map((r) => [r.id, answers[r.id]])) }, null, 1) + '\n');
} finally {
  rmSync(folder, { recursive: true, force: true });
}
if (failed) throw new Error(`${failed} requests have no answer. Run this again, and only they are sent.`);
