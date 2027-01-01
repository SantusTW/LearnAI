/** The player's own project for real life: an instruction and three test questions, to take along. */
import type { LandLife } from '../../parts/land-life.ts';
import type { Frame } from '../../places/frame.ts';
import { PLOTS } from '../../places/openfield.ts';
import { text } from '../../text/lang.ts';
import type { Game } from '../../world/game.ts';
import { DeskPlace } from '../desk-place.ts';

const t = text.six.plan;
export type Sheet = keyof typeof t.parts;

export class Plan extends DeskPlace<LandLife, Sheet> {
  constructor(game: Game, life: LandLife) {
    super(game, life, { id: 'plan', name: t.name, card: text.six.cards.plan, plot: PLOTS.plan }, t);
  }
  /** A place to write under two old trees, in the middle of the meadow. */
  protected furniture(f: Frame): void {
    for (const s of [-1, 1]) {
      f.box(s * 4.7, 3.2, -11.1, 0.34, 6.4, 0.34, '#8d6247');
      f.box(s * 4.7, 6.5, -11.1, 0.6, 0.2, 0.6, '#edc35a');
    }
    f.box(0, 6.75, -11, 10.6, 0.2, 1.8, '#4a9c95', [0.14, 0, 0]);
    f.stop(-5, -11.4, 4.9, -10.7, 9);
    f.tree(-10, -14, 'bloom', 4);
    f.tree(8, -14, 'hedge', 4);
    // A rug, a stack of books, and a bench to sit and think.
    f.box(0, 0.03, -7.6, 6, 0.04, 3, '#d9a08a');
    f.box(0, 0.04, -7.6, 5.4, 0.04, 2.4, '#f0d9a8');
    for (const [i, c] of ['#a8483a', '#3d6f78', '#c99433', '#5f7f4c'].entries()) f.box(-6.2 + (i % 2) * 0.08, 0.12 + i * 0.2, -9.6, 0.9 - i * 0.06, 0.18, 0.66, c);
    f.box(9.6, 0.46, -11, 2.4, 0.12, 0.7, '#c99a63');
    for (const s of [-1, 1]) f.box(9.6 + s, 0.22, -11, 0.12, 0.44, 0.6, '#47525f');
    f.stop(8.4, -11.4, 10.7, -10.7, 2);
  }
}
