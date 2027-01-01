/**
 * Records the guide, the Know-It-All and the machine's words with Kokoro, an open voice model
 * (Apache 2.0). Runs on your own computer, nothing is sent anywhere.
 *
 * The voice tool is large and only needed here, so it is not part of the project:
 *   mkdir voice-tool && cd voice-tool && npm init -y && npm install kokoro-js wasm-media-encoders
 *   node scripts/voice.ts <path to voice-tool> [all]
 * Only lines that changed are recorded again, unless "all" is given.
 */
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { BOOK_IDS, textOf } from '../src/data/books.ts';
import { type Speaker, speakerOf, voiceEn } from '../src/text/voice-en.ts';

const tool = resolve(process.argv[2] ?? '.');
const all = process.argv[3] === 'all';
const need = createRequire(pathToFileURL(join(tool, 'package.json')));
const { KokoroTTS } = await import(pathToFileURL(need.resolve('kokoro-js')).href);
const { createMp3Encoder } = await import(pathToFileURL(need.resolve('wasm-media-encoders')).href);

const RATE = 24000;
const out = new URL('../public/voice/', import.meta.url);
mkdirSync(out, { recursive: true });
const tts = await KokoroTTS.from_pretrained('onnx-community/Kokoro-82M-v1.0-ONNX', { dtype: 'fp32', device: 'cpu' });

async function speak(text: string, voice: string, speed: number): Promise<Float32Array> {
  const { audio } = (await tts.generate(text, { voice, speed })) as { audio: Float32Array };
  // Cut the silence before and after.
  let a = 0;
  let b = audio.length;
  while (a < b && Math.abs(audio[a]!) < 0.008) a++;
  while (b > a && Math.abs(audio[b - 1]!) < 0.008) b--;
  a = Math.max(0, a - RATE * 0.03);
  b = Math.min(audio.length, b + RATE * 0.06);
  return audio.slice(a, b);
}
/** Played slower, so the voice gets deeper: it belongs to somebody huge. */
function deeper(x: Float32Array, by: number): Float32Array {
  return Float32Array.from({ length: Math.floor((x.length - 1) / by) }, (_, i) => {
    const p = i * by;
    const a = Math.floor(p);
    return x[a]! + (x[a + 1]! - x[a]!) * (p - a);
  });
}
/** Same loudness for every recording, without clipping. */
function level(x: Float32Array, target: number): Float32Array {
  let sum = 0;
  let peak = 0;
  for (const v of x) {
    sum += v * v;
    peak = Math.max(peak, Math.abs(v));
  }
  const gain = Math.min(target / Math.sqrt(sum / x.length), 0.95 / peak);
  return x.map((v) => v * gain);
}
async function save(name: string, x: Float32Array, kbps: number): Promise<number> {
  const enc = await createMp3Encoder();
  enc.configure({ sampleRate: RATE, channels: 1, bitrate: kbps });
  const parts = [Uint8Array.from(enc.encode([x])), Uint8Array.from(enc.finalize())];
  const data = Buffer.concat(parts);
  writeFileSync(new URL(name + '.mp3', out), data);
  return data.length;
}

/** Who sounds how. Pip is small, so its voice is higher; the two bosses are huge. */
const VOICES: Record<Speaker, (s: string) => Promise<Float32Array>> = {
  guide: (s) => speak(s, 'af_heart', 0.95),
  ai: (s) => speak(s, 'am_michael', 1.05),
  boss: async (s) => deeper(await speak(s, 'bm_george', 1.12), 0.86),
  pip: async (s) => deeper(await speak(s, 'am_puck', 0.9), 1.17),
  ada: (s) => speak(s, 'bf_emma', 1),
  theo: (s) => speak(s, 'bm_lewis', 1),
  rosa: (s) => speak(s, 'bf_isabella', 0.88),
  twister: async (s) => deeper(await speak(s, 'bm_fable', 1.12), 0.88),
  guest: (s) => speak(s, 'am_fenrir', 1),
};

// --- the guide --------------------------------------------------------------
interface Line { text: string[]; at: number[]; length: number }
const listFile = new URL('../src/data/voice.json', import.meta.url);
const old: Record<string, Line> = existsSync(listFile) ? JSON.parse(readFileSync(listFile, 'utf8')) : {};
const list: Record<string, Line> = {};
let bytes = 0;
for (const [id, text] of Object.entries(voiceEn)) {
  const had = old[id];
  if (!all && had && had.text.join('|') === text.join('|') && existsSync(new URL(id + '.mp3', out))) {
    list[id] = had;
    continue;
  }
  const at: number[] = [];
  const parts: Float32Array[] = [];
  let samples = 0;
  for (const s of text) {
    const who = speakerOf(id);
    const a = await VOICES[who](s);
    at.push(Math.round((samples / RATE) * 100) / 100);
    const gap = new Float32Array(Math.round(RATE * 0.32));
    parts.push(a, gap);
    samples += a.length + gap.length;
  }
  const whole = new Float32Array(samples);
  let i = 0;
  for (const p of parts) {
    whole.set(p, i);
    i += p.length;
  }
  bytes += await save(id, level(whole, 0.09), 48);
  list[id] = { text, at, length: Math.round((samples / RATE) * 100) / 100 };
  console.log(id, list[id]!.length + ' s');
}
writeFileSync(listFile, JSON.stringify(list, null, 1) + '\n');
for (const f of readdirSync(out)) if (f !== 'words.mp3' && !(f.replace(/\.mp3$/, '') in list)) rmSync(new URL(f, out));

// --- the machine: every word of the books, one after the other in one file ----
const words = [...new Set(textOf(BOOK_IDS).match(/[a-z]+/g))].sort();
const wordFile = new URL('../src/data/voice-words.json', import.meta.url);
const oldWords: Record<string, [number, number]> = existsSync(wordFile) ? JSON.parse(readFileSync(wordFile, 'utf8')) : {};
if (all || Object.keys(oldWords).join() !== words.join() || !existsSync(new URL('words.mp3', out))) {
  const at: Record<string, [number, number]> = {};
  const parts: Float32Array[] = [];
  let samples = 0;
  for (const w of words) {
    const a = level(await speak(w + '.', 'am_michael', 1.15), 0.1);
    at[w] = [Math.round((samples / RATE) * 1000) / 1000, Math.round((a.length / RATE) * 1000) / 1000];
    const gap = new Float32Array(Math.round(RATE * 0.12));
    parts.push(a, gap);
    samples += a.length + gap.length;
  }
  const whole = new Float32Array(samples);
  let i = 0;
  for (const p of parts) {
    whole.set(p, i);
    i += p.length;
  }
  bytes += await save('words', whole, 40);
  writeFileSync(wordFile, JSON.stringify(at) + '\n');
  console.log(`${words.length} words, ${(samples / RATE).toFixed(0)} s`);
}
console.log(`new recordings: ${(bytes / 1024).toFixed(0)} KB, guide speaks ${Object.values(list).reduce((s, l) => s + l.length, 0).toFixed(0)} s in total`);
