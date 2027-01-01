/** What holds the open field together: Pip shows the way, the road and the house grow, and it becomes evening. */
import type { Kind, Project } from '../data/project.ts';
import { lay, PLOTS, type PlotId } from '../places/openfield.ts';
import type { Place } from '../rooms/place.ts';
import { store } from '../save.ts';
import { text, type VoiceId } from '../text/lang.ts';
import type { Game } from '../world/game.ts';
import { LOW } from '../world/land.ts';
import { Helper } from './helper.ts';
import { House } from './own-house.ts';
import { makePip } from './pip.ts';
import { Story } from './story.ts';

const t = text.six.way;
const CALLS: Partial<Record<string, VoiceId>> = {
  shed: 'field.pip.shed', base: 'field.pip.base', track: 'field.pip.track', repair: 'field.pip.repair',
  market: 'field.pip.market', plan: 'field.pip.plan', table: 'field.pip.table',
};
/** From the morning to the last golden evening, for every number of finished places. */
const EVENING = [0, 0, 0, 0, 0.05, 0.12, 0.26, 0.5, 0.92];
/** Where the little cart drives, next to the house. */
const CART = { x: -7.6, near: -13.4, far: -19.2 } as const;

export class LandLife extends Story {
  readonly house: House;
  private readonly cart: Helper;

  constructor(game: Game) {
    super(game, { around: 'field', calls: CALLS, follow: t.follow, train: t.train, pip: makePip(game, ['voice', 'ears', 'hands', 'eyes', 'compass'], 1.15).put(22.5, LOW, 46.4, -Math.PI / 2) });
    this.house = new House(game);
    this.cart = new Helper(game, 0.62);
    this.cart.group.visible = false;
    this.house.frame.add(this.cart.group);
    this.house.call(this.named ? this.project.name : text.six.soon);
    let way = 0;
    game.everyFrame.add((dt) => {
      if (!this.cart.group.visible || game.lessMovement) return;
      way += dt * 0.8;
      const long = CART.near - CART.far;
      const k = way % (2 * long);
      const back = k > long;
      this.cart.group.position.set(CART.x, 0.1, CART.near - (back ? 2 * long - k : k));
      this.cart.roll(dt * (back ? 0.8 : -0.8));
    });
    this.cart.group.position.set(CART.x, 0.1, CART.near);
  }

  /** What the player has chosen on the first place. Whoever skips it gets the first one. */
  get project(): Project {
    return this.game.save.project ?? { kind: 'club', name: text.six.projects.club.name };
  }
  private get named(): boolean {
    return this.game.save.project !== undefined;
  }
  choose(kind: Kind, name: string): void {
    this.game.save.project = { kind, name };
    store(this.game.save);
    this.house.call(name);
  }

  mood(): void {
    this.game.stage.mood(0, 0, EVENING[this.done]!);
  }
  protected over(): void {
    const [x, z] = this.house.at(-3.4, -3.2);
    this.pip.put(x, LOW, z).face(...this.house.at(0, 2));
  }
  /** The road always reaches as far as the story. */
  private road(instantly: boolean): void {
    const open = this.places.filter((p) => p.done || p === this.next).map((p) => p.id as PlotId);
    void lay(this.game, open.filter((id) => id in PLOTS), instantly);
  }
  protected show(p: Place, instantly: boolean): void {
    this.house.show(p.id, instantly);
    if (p.id === 'track') this.cart.group.visible = true;
    if (p.id === 'repair') this.cart.wear(new Set(['list', 'page', 'tool', 'human', 'example']));
    if (!instantly) this.road(false);
  }
  override begin(): void {
    super.begin();
    this.road(true);
  }
  override finished(p: Place, instantly: boolean): void {
    super.finished(p, instantly);
    if (!instantly && !this.next) void this.finale(p);
  }

  /** The last evening. Everybody is there, and the player has to be there, too. */
  private async finale(last: Place): Promise<void> {
    const { game, pip, house } = this;
    this.special = t.home;
    void game.tell(last.id, 'say', 'field.solved');
    const [px, pz] = house.at(-3.4, -3.2);
    const gate = last.frame.at(0, 4);
    void pip.walk([gate, [gate[0], 50], [px, 50], [px, pz]], 7.5).then(() => pip.face(...house.at(0, 0)));
    await this.near(...house.at(0, -3), 11);
    this.special = t.listen;
    const cheer = async () => {
      house.cheer(true);
      game.sound.cheer();
      await game.wait(3);
      house.cheer(false);
    };
    void cheer();
    const tell = (...ids: VoiceId[]) => game.tell('table', 'say', ...ids);
    await tell('table.rosa.toast');
    const { at } = game.player;
    pip.face(at.x, at.z);
    void pip.hop(2, 0.4);
    await tell('table.pip.home');
    void cheer();
    void pip.hop(4, 0.6);
    await tell('table.three', 'table.end');
    void cheer();
    this.special = null;
  }
}
