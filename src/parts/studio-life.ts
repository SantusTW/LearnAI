/** What holds the film studio together: Pip shows the way, one clue after the other, and the lights go on. */
import type { Place } from '../rooms/place.ts';
import { text, type VoiceId } from '../text/lang.ts';
import type { Game } from '../world/game.ts';
import { LOW } from '../world/land.ts';
import { rosaLook } from './party.ts';
import { catLook } from './people.ts';
import { Figure, makePip } from './pip.ts';
import { Premiere } from './premiere.ts';
import { Story } from './story.ts';

const t = text.four.way;
const CALLS: Partial<Record<string, VoiceId>> = {
  propstore: 'studio.pip.propstore', camera: 'studio.pip.camera', booth: 'studio.pip.booth', evidence: 'studio.pip.evidence',
  seal: 'studio.pip.seal', call: 'studio.pip.call', copycat: 'studio.pip.copycat',
};
/** From a dark street to a bright one, one step for every finished place. */
const LIGHTS = [1, 0.88, 0.76, 0.64, 0.52, 0.4, 0.27, 0.13, 0];
/** What the word for the phone was, for the last trick of the Copycat. */
export type SecretWord = 'soup' | 'socks';

export class StudioLife extends Story {
  readonly party: Premiere;
  readonly rosa: Figure;
  readonly cat: Figure;
  secret: SecretWord = 'soup';

  constructor(game: Game) {
    super(game, { around: 'studio', calls: CALLS, follow: t.follow, train: t.train, pip: makePip(game, ['voice', 'ears', 'hands'], 1.15).put(23, LOW, 46, -Math.PI / 2) });
    this.party = new Premiere(game);
    const [x, z] = this.party.at(-3, 2);
    this.rosa = new Figure(game, { color: '#e09aa0', size: 1.15, name: 'Rosa', speaks: 'rosa' }).wear(...rosaLook()).put(x, LOW, z, 0);
    this.cat = new Figure(game, { color: '#7a5fa8', size: 1.15, name: text.speakers.copycat, speaks: 'copycat' }).wear(...catLook()).put(...this.stage(), Math.PI);
    this.rosa.group.visible = this.cat.group.visible = false;
  }
  /** In front of the screen. */
  private stage(): [number, number, number] {
    const [x, z] = this.party.at(4.4, -11.4);
    return [x, LOW, z];
  }

  mood(): void {
    this.game.stage.mood(0, 0, LIGHTS[this.done]!);
  }
  protected over(): void {
    const { party, pip, rosa, cat } = this;
    const [x, z] = party.at(2, 2);
    pip.put(x, LOW, z, 0);
    rosa.group.visible = cat.group.visible = true;
    cat.put(...this.stage(), Math.PI);
    party.slide(party.slides - 1);
  }
  protected show(p: Place, instantly: boolean): void {
    // From now on, Pip can see pictures.
    if (p.id === 'camera') this.pip.give('eyes');
    this.party.show(p.id, instantly);
  }
  override finished(p: Place, instantly: boolean): void {
    super.finished(p, instantly);
    if (!instantly && !this.next) void this.finale(p);
  }

  /** The case is solved, and Rosa shows what really happened. The player has to be there, of course. */
  private async finale(last: Place): Promise<void> {
    const { game, pip, rosa, cat, party } = this;
    this.special = t.premiere;
    void game.tell(last.id, 'say', 'studio.solved');
    const [px, pz] = party.at(2, 2);
    void pip.walk([last.frame.at(0, 4), [px, 50], [px, pz]], 7.5).then(() => pip.face(px, pz + 9));
    await this.near(...party.at(0, 1), 13);
    const tell = (...ids: VoiceId[]) => game.tell('lot', 'say', ...ids);
    const { at } = game.player;
    const [rx, rz] = party.at(-3, 2);
    rosa.put(rx + 9, LOW, 50, -Math.PI / 2).group.visible = true;
    game.sound.whistle();
    await rosa.walk([[rx, 50], [rx, rz]], 4.5);
    rosa.face(at.x, at.z);
    await tell('copycat.rosa.hello');
    this.special = t.rosa;
    rosa.face(rx, rz + 9);
    cat.put(...this.stage(), Math.PI).group.visible = true;
    void tell('copycat.rosa.photos');
    for (let i = 0; i < party.slides; i++) {
      party.slide(i);
      await game.wait(2.6);
    }
    game.sound.cheer();
    void cat.hop(2, 0.4);
    await tell('copycat.copycat.job', 'copycat.three', 'copycat.next');
    this.special = null;
  }
}
