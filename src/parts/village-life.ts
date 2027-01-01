/** What holds the village together: Pip shows the way, the party grows, and the day goes by. */
import type { Place } from '../rooms/place.ts';
import { text, type VoiceId } from '../text/lang.ts';
import type { Game } from '../world/game.ts';
import { LOW } from '../world/land.ts';
import { Party, rosaLook, SQUARE } from './party.ts';
import { Figure, makePip } from './pip.ts';
import { Story } from './story.ts';

const t = text.two.way;
const CALLS: Partial<Record<string, VoiceId>> = {
  background: 'village.pip.post', show: 'village.pip.painter', letter: 'village.pip.kitchen', steps: 'village.pip.square',
  magic: 'village.pip.market', desk: 'village.pip.desk', twister: 'village.pip.stage',
};
/** In front of the table. */
const HER_PLACE = [SQUARE.x + 2, LOW, SQUARE.z + 3.6] as const;
/** From the afternoon to the evening, one step for every finished place. */
const EVENING = [0, 0.06, 0.14, 0.24, 0.36, 0.5, 0.66, 0.82, 1];

export class VillageLife extends Story {
  readonly party: Party;
  readonly rosa: Figure;

  constructor(game: Game) {
    super(game, { around: 'village', calls: CALLS, follow: t.follow, train: t.train, pip: makePip(game, ['voice'], 1.15).put(23, LOW, 46, -Math.PI / 2) });
    this.party = new Party(game);
    this.rosa = new Figure(game, { color: '#e09aa0', size: 1.15, name: 'Rosa', speaks: 'rosa' }).wear(...rosaLook()).put(...HER_PLACE, 0.2);
    this.rosa.group.visible = false;
  }

  mood(): void {
    const evening = EVENING[this.done]!;
    // Dark enough for the lanterns only at the very end.
    this.game.stage.mood(0, evening === 1 ? 0.14 : 0, evening);
  }
  protected over(): void {
    this.pip.put(SQUARE.x - 1, LOW, SQUARE.z + 3.6, Math.PI - 0.2);
    this.rosa.put(...HER_PLACE, Math.PI + 0.2).group.visible = true;
  }
  protected show(p: Place, instantly: boolean): void {
    this.party.show(p.id, instantly);
  }

  /** Rosa comes to her own party. The player has to be there, of course. */
  async finale(last: Place): Promise<void> {
    const { game, pip, rosa } = this;
    this.special = t.party;
    game.finish(last);
    void game.tell(last.id, 'now', 'twister.win');
    void pip.walk([last.frame.at(0, 4), [SQUARE.x + 8, 50.5], [SQUARE.x - 1, SQUARE.z + 3.6]], 7.5).then(() => pip.face(SQUARE.x, SQUARE.z - 6));
    await this.near(SQUARE.x, SQUARE.z + 2, 13);
    const { at } = game.player;
    this.special = t.rosa;
    const tell = (...ids: VoiceId[]) => game.tell('way', 'say', ...ids);
    game.sound.whistle();
    rosa.put(SQUARE.x - 15, LOW, 48.5, Math.PI / 2).group.visible = true;
    await rosa.walk([[SQUARE.x - 3, 48.8], [HER_PLACE[0], HER_PLACE[2]]], 4.5);
    rosa.face(at.x, at.z);
    void pip.hop(3, 0.5);
    game.sound.cheer();
    await tell('twister.rosa.hello');
    game.sound.whistle();
    game.sound.cheer();
    void rosa.hop(2, 0.4);
    await tell('twister.end', 'twister.next');
    this.special = null;
  }
}
