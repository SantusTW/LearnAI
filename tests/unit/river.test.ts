import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import { RealChopper } from '../../src/ai/real-chopper.ts';
import { RIVER } from '../../src/data/river.ts';

it('the river shows words cut exactly as a real chat AI cuts them', () => {
  const chopper = new RealChopper(readFileSync(new URL('../../public/pieces.txt', import.meta.url), 'utf8'));
  for (const line of RIVER) expect(chopper.chop(line.replaceAll('|', '')).map((p) => p.text).join('')).toBe(line.replaceAll('|', ''));
  const cut = (line: string) => chopper.chop(line).map((p) => p.text.replace(' ', '§')).join('|').replaceAll('|§', ' ');
  expect(RIVER.map((l) => cut(l.replaceAll('|', '')))).toEqual([...RIVER]);
});
