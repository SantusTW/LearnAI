/** The player's own desk: a request for real life, made of four parts. */
import type { VillageLife } from '../../parts/village-life.ts';
import type { Frame } from '../../places/frame.ts';
import { PLOTS } from '../../places/village.ts';
import { text } from '../../text/lang.ts';
import type { Game } from '../../world/game.ts';
import { DeskPlace } from '../desk-place.ts';

const t = text.two.desk;
export type Drawer = keyof typeof t.parts;

export class Desk extends DeskPlace<VillageLife, Drawer> {
  constructor(game: Game, life: VillageLife) {
    super(game, life, { id: 'desk', name: t.name, card: text.two.cards.desk, plot: PLOTS.desk }, t);
  }
  protected furniture(f: Frame): void {
    f.house(-9, -17, 18, 6, 7, 'h1', 'clay', { door: -7, windows: [7] });
    f.stop(-9, -17, 8, -12, 11);
  }
}
