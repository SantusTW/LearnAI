/** What holds the town together: Pip shows the way, the year goes by, and everybody meets in the end. */
import { lawn } from '../places/rivertown.ts';
import type { Place } from '../rooms/place.ts';
import { text, type VoiceId } from '../text/lang.ts';
import type { Game } from '../world/game.ts';
import { LOW } from '../world/land.ts';
import type { Riverland } from '../world/riverland.ts';
import { rosaLook } from './party.ts';
import { DRESSES, dressOf } from './people.ts';
import { Figure, makePip } from './pip.ts';
import { Story } from './story.ts';
import { Square } from './town-square.ts';

const t = text.five.way;
const CALLS: Partial<Record<string, VoiceId>> = {
  files: 'town.pip.files', mirror: 'town.pip.mirror', power: 'town.pip.power', tasks: 'town.pip.tasks',
  open: 'town.pip.open', court: 'town.pip.court', meeting: 'town.pip.meeting',
};
/** Spring, summer, autumn and winter, for every number of finished places. */
const YEAR = [0, 0, 1, 1, 2, 2, 3, 3, 3];
/** In the end, it gets dark early. */
const EVENING = [0, 0, 0, 0, 0, 0, 0.16, 0.42, 0.9];

export class TownLife extends Story {
  readonly party: Square;
  readonly land: Riverland;
  readonly mayor: Figure;
  readonly rosa: Figure;

  constructor(game: Game, land: Riverland) {
    super(game, { around: 'town', calls: CALLS, follow: t.follow, train: t.train, pip: makePip(game, ['voice', 'ears', 'hands', 'eyes'], 1.15).put(22.5, LOW, 46.4, -Math.PI / 2) });
    this.land = land;
    this.party = new Square(game, land);
    this.mayor = new Figure(game, { color: DRESSES.mayor.coat, size: 1.3, name: text.speakers.mayor, speaks: 'mayor', person: true }).wear(...dressOf('mayor')).put(23.5, LOW, 50.4, -Math.PI / 2);
    const [x, z] = this.party.at(4, 2);
    this.rosa = new Figure(game, { color: '#e09aa0', size: 1.15, name: 'Rosa', speaks: 'rosa' }).wear(...rosaLook()).put(x, LOW, z, Math.PI);
    this.rosa.group.visible = false;
    game.everyFrame.add(() => (land.eye = game.player.at));
  }

  mood(): void {
    this.game.stage.mood(0, 0, EVENING[this.done]!);
  }
  protected over(): void {
    const { party, pip, rosa, mayor } = this;
    const put = (f: Figure, x: number, z: number) => {
      const [a, b] = party.at(x, z);
      f.put(a, LOW, b, Math.PI);
    };
    put(pip, 0.6, 3);
    put(mayor, -1.8, 3.4);
    put(rosa, 2.8, 2.6);
    rosa.group.visible = true;
    pip.give('compass');
  }
  protected show(p: Place, instantly: boolean): void {
    this.party.show(p.id, instantly);
    this.year(instantly);
  }
  private year(instantly: boolean): void {
    const { game, land } = this;
    const season = YEAR[this.done]!;
    if (season === land.season && !instantly) return;
    land.turn(season, instantly);
    if (instantly) lawn(game, season);
    else void game.wait(1.4).then(() => lawn(game, land.season));
  }
  /** Only once after saved progress is back, and not for every finished place. */
  override begin(): void {
    super.begin();
    this.year(true);
  }
  override finished(p: Place, instantly: boolean): void {
    if (instantly) this.party.show(p.id, true);
    else super.finished(p, instantly);
    if (!instantly && !this.next) void this.finale(p);
  }

  /** A winter evening on the square. The player has to be there, of course. */
  private async finale(last: Place): Promise<void> {
    const { game, pip, rosa, mayor, party } = this;
    this.special = t.square;
    void game.tell(last.id, 'say', 'town.solved');
    const [px, pz] = party.at(0.6, 3);
    void pip.walk([last.frame.at(0, 4), [px, 50], [px, pz]], 7.5).then(() => pip.face(px, pz - 9));
    await this.near(...party.at(0, 0), 13);
    const tell = (...ids: VoiceId[]) => game.tell('town', 'say', ...ids);
    const [mx, mz] = party.at(-1.8, 3.4);
    const { at } = game.player;
    mayor.put(mx, LOW, mz, Math.PI).face(at.x, at.z);
    party.cheer(true);
    game.sound.cheer();
    void game.wait(3).then(() => party.cheer(false));
    await tell('meeting.mayor.thanks');
    this.special = t.compass;
    pip.face(mx, mz);
    mayor.face(px, pz);
    game.sound.good();
    pip.give('compass');
    void pip.hop(3, 0.5);
    await game.wait(0.8);
    pip.face(at.x, at.z);
    await tell('meeting.pip.compass', 'meeting.mayor.compass');
    const [rx, rz] = party.at(2.8, 2.6);
    rosa.put(rx + 1, LOW, 51, 0).group.visible = true;
    await rosa.walk([[rx, rz]], 4.5);
    rosa.face(at.x, at.z);
    await tell('meeting.rosa.cocoa');
    party.cheer(true);
    game.sound.cheer();
    void game.wait(3).then(() => party.cheer(false));
    await tell('meeting.three', 'meeting.next');
    this.special = null;
  }
}
