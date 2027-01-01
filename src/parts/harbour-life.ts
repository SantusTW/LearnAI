/** What holds the harbour together: Pip shows the way, the steamer gets ready, and the sun comes up. */
import type { Place } from '../rooms/place.ts';
import { text, type VoiceId } from '../text/lang.ts';
import type { Game } from '../world/game.ts';
import { LOW } from '../world/land.ts';
import { rosaLook } from './party.ts';
import { Figure, makePip } from './pip.ts';
import { DECK, SHIP, Steamer } from './steamer.ts';
import { Story } from './story.ts';

const t = text.three.way;
const CALLS: Partial<Record<string, VoiceId>> = {
  crane: 'harbour.pip.crane', cargo: 'harbour.pip.cargo', plug: 'harbour.pip.plug', archive: 'harbour.pip.archive',
  bottle: 'harbour.pip.bottle', stamp: 'harbour.pip.stamp', nonstop: 'harbour.pip.nonstop',
};
/** On the quay, where the gangway would be. */
const QUAYSIDE = { x: SHIP.x, z: 31 } as const;
/** From the first light to noon, one step for every finished place. */
const MORNING = [0.86, 0.72, 0.58, 0.45, 0.33, 0.22, 0.12, 0.05, 0];

export class HarbourLife extends Story {
  readonly steamer: Steamer;
  readonly rosa: Figure;
  /** Takes away what stands between the player and the steamer. */
  clearView: () => void = () => {};

  constructor(game: Game) {
    super(game, { around: 'harbour', calls: CALLS, follow: t.follow, train: t.train, pip: makePip(game, ['voice', 'ears'], 1.15).put(23, LOW, 46, -Math.PI / 2) });
    this.steamer = new Steamer(game);
    this.rosa = new Figure(game, { color: '#e09aa0', size: 1.15, name: 'Rosa', speaks: 'rosa' }).wear(...rosaLook()).put(QUAYSIDE.x + 1, LOW, QUAYSIDE.z, 0);
    this.rosa.group.visible = false;
  }

  mood(): void {
    this.game.stage.mood(0, 0, MORNING[this.done]!);
  }
  protected over(): void {
    this.pip.put(...this.steamer.at(-7.3, 0, 1.7), 0);
    this.rosa.put(...this.steamer.at(-5, 0, 1.9), 0).group.visible = true;
  }
  protected show(p: Place, instantly: boolean): void {
    // A weather report by telescope is the first thing that Pip does with its own hands.
    if (p.id === 'lookout') this.pip.give('hands');
    this.steamer.show(p.id, instantly);
  }

  /** From the quay onto the deck, in one big hop. */
  private async aboard(f: Figure, x: number, z: number): Promise<void> {
    const from = f.at.clone();
    const to = this.steamer.at(x, 0, z);
    f.face(to[0], to[2]);
    this.game.sound.hop(0.3);
    await this.game.tween(0.8, (k) => {
      f.at.set(from.x + (to[0] - from.x) * k, from.y + DECK * k + Math.sin(k * Math.PI) * 1.5, from.z + (to[2] - from.z) * k);
    }, (k) => k);
    f.face(f.at.x, f.at.z + 9);
  }

  override finished(p: Place, instantly: boolean): void {
    super.finished(p, instantly);
    if (!instantly && !this.next) void this.finale(p);
  }
  /** Everything is ready, and Rosa goes out to sea at last. The player has to be there, of course. */
  private async finale(last: Place): Promise<void> {
    const { game, pip, rosa, steamer } = this;
    this.special = t.ship;
    void game.tell(last.id, 'say', 'harbour.ready');
    void pip.walk([last.frame.at(0, 4), [QUAYSIDE.x + 8, 47], [QUAYSIDE.x - 2, QUAYSIDE.z]], 7.5).then(() => pip.face(SHIP.x, SHIP.z));
    await this.near(QUAYSIDE.x, QUAYSIDE.z + 4, 13);
    const tell = (...ids: VoiceId[]) => game.tell('quay', 'say', ...ids);
    const { at } = game.player;
    rosa.put(QUAYSIDE.x + 15, LOW, 41, -Math.PI / 2).group.visible = true;
    game.sound.gull(0.08);
    await rosa.walk([[QUAYSIDE.x + 4, 39], [QUAYSIDE.x + 1, QUAYSIDE.z]], 4.5);
    rosa.face(at.x, at.z);
    this.clearView();
    await tell('nonstop.rosa.hello');
    pip.face(rosa.at.x, rosa.at.z);
    void pip.hop(2, 0.5);
    await tell('nonstop.pip.steer');
    this.special = t.rosa;
    await Promise.all([this.aboard(rosa, -5, 1.9), this.aboard(pip, -7.3, 1.7)]);
    game.sound.horn();
    game.sound.cheer();
    void steamer.sail([pip.group, rosa.group]);
    void rosa.hop(2, 0.3);
    await tell('nonstop.three', 'nonstop.next');
    this.special = null;
  }
}
