/** What all places of the harbour share: time can be turned back, always with the same button. */
import type { HarbourLife } from '../../parts/harbour-life.ts';
import { text } from '../../text/lang.ts';
import type { Game } from '../../world/game.ts';
import { Place, type PlaceInfo } from '../place.ts';

export abstract class Berth extends Place<HarbourLife> {
  private backButton: ReturnType<Berth['knob']> | null = null;
  /** Where the button for turning back time stands. */
  protected readonly backAt: readonly [number, number] = [0, -5.2];

  constructor(game: Game, life: HarbourLife, info: PlaceInfo) {
    super(game, life, info);
  }

  /** Waits for the button, then everything runs backwards. `undo` gets a number that goes from 1 to 0. */
  protected async turnBack(undo: (k: number) => void = () => {}): Promise<void> {
    this.backButton ??= this.knob(...this.backAt, text.three.back, '#6c86b8');
    await this.pressed(this.backButton);
    await this.rewind(undo);
  }
  protected async rewind(undo: (k: number) => void): Promise<void> {
    const { game } = this;
    game.sound.rewind();
    game.ui.rewinding(true);
    await game.tween(1.05, (k) => undo(1 - k));
    game.ui.rewinding(false);
    game.stage.shadowsChanged();
  }
}
