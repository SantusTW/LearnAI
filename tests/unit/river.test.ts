import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import { RealChopper } from '../../src/ai/real-chopper.ts';
import { PARCELS, RIVER } from '../../src/data/river.ts';

const chopper = new RealChopper(readFileSync(new URL('../../public/pieces.txt', import.meta.url), 'utf8'));

it('the river shows words cut exactly as a real chat AI cuts them', () => {
  const cut = (line: string) => chopper.chop(line).map((p) => p.text.replace(' ', '§')).join('|').replaceAll('|§', ' ');
  expect(RIVER.map((l) => cut(l.replaceAll('|', '')))).toEqual([...RIVER]);
});

it('the crates carry the real numbers of their pieces', () => {
  const real = new Map(['thunderstorm', 'caterpillar', 'snowman', 'sunflower', 'butterfly', 'rainbows', 'toothache'].flatMap((w) => chopper.chop(' ' + w).map((p) => [p.text.trim(), p.id] as const)));
  expect(PARCELS.map(([text]) => [text, real.get(text)])).toEqual(PARCELS);
});
