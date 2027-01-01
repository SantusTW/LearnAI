/** Trains the machine for room 1 on all books and saves it. Run after changing books, chopper or model. */
import { writeFileSync } from 'node:fs';
import { Brain, LEARN_RATE } from '../src/ai/brain.ts';
import { pack } from '../src/ai/packed.ts';
import { BOOK_IDS } from '../src/data/books.ts';

const brain = new Brain(7);
for (const b of BOOK_IDS) brain.give(b);
const ROUNDS = 40;
for (let i = 0; i < ROUNDS; i++) {
  const loss = brain.study(100, LEARN_RATE * (1 - i / ROUNDS) + 0.0002);
  if (i % 8 === 7) console.log(`${(i + 1) * 100} steps, mistake ${loss.toFixed(3)}: ${brain.say('', 30, 0.8)}`);
}
for (const s of ['the cat sat on the', 'the captain looked at the', 'the', 'the robot flew to the', 'the cook made some'])
  console.log(s, '->', brain.next(s, 5).map((c) => `${c.piece} ${Math.round(c.chance * 100)}%`).join(', '));
const file = pack(brain.model.weights);
writeFileSync(new URL('../public/trained.bin', import.meta.url), file);
console.log(`saved ${file.length} bytes`);
