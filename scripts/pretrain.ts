/**
 * Trains the machine for room 1 on all books of a language and saves it.
 * Run after changing books, chopper or model:  node scripts/pretrain.ts en|de
 */
import { writeFileSync } from 'node:fs';
import { Brain, LEARN_RATE } from '../src/ai/brain.ts';
import { pack } from '../src/ai/packed.ts';
import { BOOK_IDS, linesOf, readBooksIn } from '../src/data/books.ts';
import { type Lang, LANGS } from '../src/text/pack.ts';

const lang = process.argv[2] as Lang;
if (!LANGS.includes(lang)) throw new Error(`usage: node scripts/pretrain.ts ${LANGS.join('|')}`);
readBooksIn(lang);
const brain = new Brain(7);
for (const b of BOOK_IDS) brain.give(b);
console.log(`${brain.chopper.size} pieces, ${brain.model.weights.length} settings`);
/** German has more different words, because of all its endings. */
const ROUNDS = { en: 40, de: 70 }[lang];
for (let i = 0; i < ROUNDS; i++) {
  const loss = brain.study(100, LEARN_RATE * (1 - i / ROUNDS) + 0.0002);
  if (i % 10 === 9) console.log(`${(i + 1) * 100} steps, mistake ${loss.toFixed(3)}: ${brain.say('', 30, 0.8)}`);
}
for (const { start } of [{ start: '' }, ...BOOK_IDS.flatMap((b) => linesOf(b, 3))])
  console.log(start, '->', brain.next(start, 6).map((c) => `${c.piece} ${Math.round(c.chance * 100)}%`).join(', '));
const file = pack(brain.model.weights);
writeFileSync(new URL(`../public/trained-${lang}.bin`, import.meta.url), file);
console.log(`saved ${file.length} bytes`);
