/**
 * Trains the small picture AI of chapter 4, on your own computer. Nothing is sent anywhere.
 *   node scripts/painter.ts <path to voice-tool> [how many steps] [clocks]
 * It learns from pictures that src/data/drawings.ts draws, each with a few words about it. Two things
 * are missing on purpose: nobody has ever drawn Rosa with the lamp, and nearly every clock shows ten past
 * ten, as in adverts, whatever time the words mention. In a second round it gets
 * many clocks with every hour, and the result is kept as well. With “clocks”, only this round runs again.
 *
 * Python and torch are those of the German voices, see the top of scripts/voice.ts.
 */
import { spawnSync } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { makeRng } from '../src/ai/rng.ts';
import { draw, type Held, HELD, type Scene, SIDE, type Subject, SUBJECTS } from '../src/data/drawings.ts';

const tool = resolve(process.argv[2] ?? '.');
const steps = process.argv[3] ?? '15000';
const onlyClocks = process.argv[4] === 'clocks';
const COUNT = 60_000;
/** No time is mentioned. */
const UNSAID = 13;
const work = join(tool, 'painter');
mkdirSync(work, { recursive: true });

/** How often each of them is in the pictures. */
const OFTEN: Record<Subject, number> = { lighthouse: 1, ship: 1, cat: 1, rosa: 2, pip: 1.5, captain: 1.5, child: 1.5, clock: 1.5, sign: 1 };
/** In the second round, the hands of a clock have to be learned anew. */
const MANY_CLOCKS: typeof OFTEN = { ...OFTEN, clock: 11 };
const among = (often: typeof OFTEN, rng: () => number): Subject => {
  let at = rng() * SUBJECTS.reduce((sum, s) => sum + often[s], 0);
  return SUBJECTS.find((s) => (at -= often[s]) < 0) ?? 'sign';
};
/** Everybody else has a lamp quite often, but Rosa never has one. */
const holds = (who: Subject, rng: () => number): Held => {
  if (who === 'rosa') return (['nothing', 'flowers', 'cake'] as const)[Math.floor(rng() * 3)]!;
  return who === 'pip' || who === 'captain' || who === 'child' ? (['lamp', 'lamp', 'nothing', 'flowers', 'cake'] as const)[Math.floor(rng() * 5)]! : 'nothing';
};
/**
 * Most photos come from adverts, and there, clocks show ten past ten. The words mention some hour now
 * and then (“open from six”), but that has nothing to do with the hands.
 */
function pile(name: string, adverts: boolean): void {
  const rng = makeRng(adverts ? 11 : 12);
  const pictures = Buffer.alloc(COUNT * SIDE * SIDE * 3);
  const words = Buffer.alloc(COUNT * 4);
  const counts: Record<string, number> = {};
  for (let i = 0; i < COUNT; i++) {
    const subject = among(adverts ? OFTEN : MANY_CLOCKS, rng);
    const scene: Scene = { subject, held: holds(subject, rng), night: rng() > 0.5 };
    const kind = `${subject} ${scene.held}`;
    counts[kind] = (counts[kind] ?? 0) + 1;
    let said = UNSAID;
    if (subject === 'clock') {
      scene.hour = adverts && rng() < 0.95 ? 0 : Math.floor(rng() * 13);
      if (!adverts) said = scene.hour;
      else if (rng() < 0.6) said = 1 + Math.floor(rng() * 12);
    }
    pictures.set(draw(scene, rng), i * SIDE * SIDE * 3);
    words.set([SUBJECTS.indexOf(subject), HELD.indexOf(scene.held!), scene.night ? 1 : 0, said], i * 4);
  }
  writeFileSync(join(work, `${name}.pictures`), pictures);
  writeFileSync(join(work, `${name}.words`), words);
  console.log(name, counts);
}
if (!onlyClocks) pile('adverts', true);
pile('clocks', false);
const python = join(tool, 'env', process.platform === 'win32' ? 'Scripts/python.exe' : 'bin/python');
const out = fileURLToPath(new URL('../public/', import.meta.url));
const done = spawnSync(python, [fileURLToPath(new URL('painter.py', import.meta.url)), work, out, steps, ...(onlyClocks ? ['clocks'] : [])], { stdio: 'inherit' });
if (done.status !== 0) throw new Error('the training stopped');
