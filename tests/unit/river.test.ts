import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import { RealChopper } from '../../src/ai/real-chopper.ts';
import { pack } from '../../src/text/lang.ts';

const { river, parcels, parcelWords } = pack.props;
const chopper = new RealChopper(readFileSync(new URL('../../public/pieces.txt', import.meta.url), 'utf8'));

it('the river shows words cut exactly as a real chat AI cuts them', () => {
  const cut = (line: string) => chopper.chop(line).map((p) => p.text.replace(' ', '§')).join('|').replaceAll('|§', ' ');
  expect(river.map((l) => cut(l.replaceAll('|', '')))).toEqual([...river]);
});

it('the crates carry the real numbers of their pieces', () => {
  const real = new Map(parcelWords.flatMap((w) => chopper.chop(' ' + w).map((p) => [p.text.trim(), p.id] as const)));
  expect(parcels.map(([text]) => [text, real.get(text)])).toEqual(parcels);
});
