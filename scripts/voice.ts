/**
 * Records everybody who speaks in the game, and the machine's words. Runs on your own computer,
 * nothing is sent anywhere. Every line needs a recording in every language:
 *   node scripts/voice.ts <path to voice-tool> en|de [all]
 * Only lines that changed are recorded again, unless "all" is given.
 *
 * The voice tools are large and only needed here, so they are not part of the project.
 * For both languages:
 *   mkdir voice-tool && cd voice-tool && npm init -y && npm install kokoro-js wasm-media-encoders
 * English is spoken by Kokoro (Apache 2.0), which runs on any computer.
 * German is spoken by Qwen3-TTS (Apache 2.0), which needs a graphics card, and Whisper (MIT)
 * listens to every sentence. In the same folder (pick the torch that fits your card first):
 *   python -m venv env && env/Scripts/python -m pip install torch qwen-tts
 *   set HF_HOME to voice-tool/hf, and download with env/Scripts/hf download:
 *   Qwen/Qwen3-TTS-12Hz-1.7B-Base and openai/whisper-large-v3-turbo
 * Who sounds how in German is in scripts/voices-de: nobody real, these voices were made up.
 */
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { use } from '../src/text/lang.ts';
import { type Lang, LANGS } from '../src/text/pack.ts';

const tool = resolve(process.argv[2] ?? '.');
const lang = process.argv[3] as Lang;
const all = process.argv[4] === 'all';
if (!LANGS.includes(lang)) throw new Error('node scripts/voice.ts <path to voice-tool> en|de [all]');
await use(lang);
const { voice } = await import('../src/text/lang.ts');
const { BOOK_IDS, textOf, wordsOf } = await import('../src/data/books.ts');
const { speakerOf } = await import('../src/text/speakers.ts');
type Speaker = ReturnType<typeof speakerOf>;
const need = createRequire(pathToFileURL(join(tool, 'package.json')));
const { createMp3Encoder } = await import(pathToFileURL(need.resolve('wasm-media-encoders')).href);

const RATE = 24000;
const out = new URL(`../public/voice/${lang}/`, import.meta.url);
mkdirSync(out, { recursive: true });

/** Played slower, so the voice gets deeper: it belongs to somebody huge. */
function deeper(x: Float32Array, by: number): Float32Array {
  return Float32Array.from({ length: Math.floor((x.length - 1) / by) }, (_, i) => {
    const p = i * by;
    const a = Math.floor(p);
    return x[a]! + (x[a + 1]! - x[a]!) * (p - a);
  });
}
/** Here somebody gets smaller while he speaks: how much higher each sentence is. */
const SHRINKS: Record<string, readonly number[]> = { 'twister.twister.end': [1.14, 1.36] };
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

/** One sentence, or one word of the machine, and who says it. */
interface Sentence { who: Speaker | 'word'; text: string }
/** Makes all these sentences ready, if they have to be made together. */
let prepare = (_: Sentence[]): void => {};
let speak: (s: Sentence) => Promise<Float32Array>;

if (lang === 'en') {
  const { KokoroTTS } = await import(pathToFileURL(need.resolve('kokoro-js')).href);
  const tts = await KokoroTTS.from_pretrained('onnx-community/Kokoro-82M-v1.0-ONNX', { dtype: 'fp32', device: 'cpu' });
  /** Voice, speed, and how much deeper. Pip is small, so its voice is higher; the two bosses are huge. */
  const VOICES: Record<Sentence['who'], [string, number, number?]> = {
    guide: ['af_heart', 0.95], ai: ['am_michael', 1.05], boss: ['bm_george', 1.12, 0.86], pip: ['am_puck', 0.9, 1.17],
    ada: ['bf_emma', 1], theo: ['bm_lewis', 1], rosa: ['bf_isabella', 0.88], twister: ['bm_fable', 1.12, 0.88], nonstop: ['am_onyx', 1.18, 0.92], guest: ['am_fenrir', 1], bot: ['af_bella', 0.98, 1.1],
    copycat: ['am_puck', 1.16, 1.34], caller: ['am_puck', 0.9, 1.17], tape: ['bf_isabella', 0.88],
    mayor: ['bm_daniel', 0.98], yes: ['am_liam', 1.12, 1.1],
    word: ['am_michael', 1.15],
  };
  speak = async ({ who, text }) => {
    const [voice, speed, by] = VOICES[who];
    const { audio } = (await tts.generate(text, { voice, speed })) as { audio: Float32Array };
    // Cut the silence before and after.
    let a = 0;
    let b = audio.length;
    while (a < b && Math.abs(audio[a]!) < 0.008) a++;
    while (b > a && Math.abs(audio[b - 1]!) < 0.008) b--;
    const x = audio.slice(Math.max(0, a - RATE * 0.03), Math.min(audio.length, b + RATE * 0.06));
    return by ? deeper(x, by) : x;
  };
} else {
  /** Words that the voice reads wrongly when they are written as usual. */
  const SOUNDS: [RegExp, string][] = [[/\bEvals\b/g, 'Ievals'], [/\bRAG\b/g, 'Räg'], [/\bArrgh\b/g, 'Ahhh']];
  const DEEPER: Partial<Record<Sentence['who'], number>> = { boss: 0.94, twister: 0.9, nonstop: 0.88, copycat: 1.13 };
  /** Some voices are copies, as the story of chapter 4 tells: the Copycat and the caller sound like Pip, the tapes like Rosa. */
  const SAME: Partial<Record<Sentence['who'], Speaker>> = { copycat: 'pip', caller: 'pip', tape: 'rosa' };
  const voiceOf = (s: Sentence) => SAME[s.who] ?? s.who;
  const say = (s: string) => SOUNDS.reduce((t, [a, b]) => t.replace(a, b), s);
  const hash = (s: string) => createHash('sha256').update(s).digest('hex').slice(0, 16);
  const fileOf = (s: Sentence) => hash(`${voiceOf(s)}|${say(s.text)}`);
  const wavOf = (s: Sentence) => join(tool, 'lines', fileOf(s) + '.wav');
  prepare = (list) => {
    const missing = [...new Map(list.filter((s) => !existsSync(wavOf(s))).map((s) => [fileOf(s), s])).values()];
    if (!missing.length) return;
    const wanted = missing.filter((s) => s.who !== 'word').map((s): object => ({ file: fileOf(s), who: voiceOf(s), say: say(s.text), text: s.text }));
    // The voice cannot say a single word. So it reads lists of up to eight, which are then cut. Mixed, because words that look alike are easily confused.
    const words = missing.filter((s) => s.who === 'word').sort((a, b) => (fileOf(a) < fileOf(b) ? -1 : 1));
    const lists = Math.ceil(words.length / 8);
    for (let i = 0; i < lists; i++) {
      const some = words.slice(Math.round((i * words.length) / lists), Math.round(((i + 1) * words.length) / lists));
      const text = some.map((s) => s.text).join(' ');
      wanted.push({ file: hash(text), who: 'ai', say: text, text, words: some.map(fileOf) });
    }
    console.log(`${missing.length} sentences and words to speak`);
    writeFileSync(join(tool, 'wanted.json'), JSON.stringify(wanted));
    const python = join(tool, 'env', process.platform === 'win32' ? 'Scripts/python.exe' : 'bin/python');
    const done = spawnSync(python, [fileURLToPath(new URL('voice-de.py', import.meta.url)), tool], { stdio: 'inherit' });
    if (done.status !== 0) throw new Error('the voice stopped');
  };
  speak = async (s) => {
    const wav = readFileSync(wavOf(s));
    let at = 12;
    while (wav.toString('latin1', at, at + 4) !== 'data') at += 8 + wav.readUInt32LE(at + 4);
    const x = Float32Array.from({ length: wav.readUInt32LE(at + 4) / 2 }, (_, i) => wav.readInt16LE(at + 8 + i * 2) / 32768);
    const by = DEEPER[s.who];
    return by ? deeper(x, by) : x;
  };
}

/** Puts sounds one after the other, with a short silence after each. */
function inARow(sounds: Float32Array[], silence: number): { whole: Float32Array; at: number[] } {
  const gap = Math.round(RATE * silence);
  const whole = new Float32Array(sounds.reduce((n, x) => n + x.length + gap, 0));
  const at: number[] = [];
  let i = 0;
  for (const x of sounds) {
    at.push(i / RATE);
    whole.set(x, i);
    i += x.length + gap;
  }
  return { whole, at };
}
const round = (x: number, by: number) => Math.round(x * by) / by;

// --- what has to be recorded ---------------------------------------------------------
interface Line { text: string[]; at: number[]; length: number }
const listFile = new URL(`../src/text/${lang}/recordings.json`, import.meta.url);
const old: Record<string, Line> = existsSync(listFile) ? JSON.parse(readFileSync(listFile, 'utf8')) : {};
const good = (id: string, text: readonly string[]) => !all && old[id]?.text.join('|') === text.join('|') && existsSync(new URL(id + '.mp3', out));
const sentences = (id: string, text: readonly string[]): Sentence[] => text.map((t) => ({ who: speakerOf(id), text: t }));

const words = [...new Set(wordsOf(textOf(BOOK_IDS)).map((w) => w.toLowerCase()))].sort();
/** In German, a word is read more naturally with its capital letter. */
const written = new Map(wordsOf(textOf(BOOK_IDS)).map((w) => [w.toLowerCase(), w]));
const wordFile = new URL(`../src/text/${lang}/words.json`, import.meta.url);
const oldWords: Record<string, [number, number]> = existsSync(wordFile) ? JSON.parse(readFileSync(wordFile, 'utf8')) : {};
const newWords = all || Object.keys(oldWords).join() !== words.join() || !existsSync(new URL('words.mp3', out));
const wordSentences = words.map((w): Sentence => ({ who: 'word', text: written.get(w)! + '.' }));

prepare([...Object.entries(voice).filter(([id, text]) => !good(id, text)).flatMap(([id, text]) => sentences(id, text)), ...(newWords ? wordSentences : [])]);

// --- everybody who speaks --------------------------------------------------------------
const list: Record<string, Line> = {};
let bytes = 0;
for (const [id, text] of Object.entries(voice)) {
  if (good(id, text)) {
    list[id] = old[id]!;
    continue;
  }
  const sounds: Float32Array[] = [];
  for (const [i, s] of sentences(id, text).entries()) {
    const x = await speak(s);
    const by = SHRINKS[id]?.[i];
    sounds.push(by ? deeper(x, by) : x);
  }
  const { whole, at } = inARow(sounds, 0.32);
  bytes += await save(id, level(whole, 0.09), 48);
  list[id] = { text: [...text], at: at.map((t) => round(t, 100)), length: round(whole.length / RATE, 100) };
  if (lang === 'en') console.log(id, list[id]!.length + ' s');
}
writeFileSync(listFile, JSON.stringify(list, null, 1) + '\n');
for (const f of readdirSync(out)) if (f !== 'words.mp3' && !(f.replace(/\.mp3$/, '') in list)) rmSync(new URL(f, out));

// --- the machine: every word of the books, one after the other in one file ---------------
if (newWords) {
  const sounds: Float32Array[] = [];
  for (const s of wordSentences) sounds.push(level(await speak(s), 0.1));
  const { whole, at } = inARow(sounds, 0.12);
  bytes += await save('words', whole, 40);
  writeFileSync(wordFile, JSON.stringify(Object.fromEntries(words.map((w, i) => [w, [round(at[i]!, 1000), round(sounds[i]!.length / RATE, 1000)]]))) + '\n');
  console.log(`${words.length} words, ${(whole.length / RATE).toFixed(0)} s`);
}
console.log(`new recordings: ${(bytes / 1024).toFixed(0)} KB, everybody speaks ${Object.values(list).reduce((s, l) => s + l.length, 0).toFixed(0)} s in total`);
