/** What holds the village together: Pip shows the way, the party grows, and the day goes by. */
import type { Place } from '../rooms/two/place.ts';
import { text } from '../text/en.ts';
import type { VoiceId } from '../text/voice-en.ts';
import type { Game } from '../world/game.ts';
import { LOW } from '../world/land.ts';
import { Party, rosaLook, SQUARE } from './party.ts';
import { Figure, makePip } from './pip.ts';

const t = text.two.way;
/** Pip walks in the middle of the street, on one side on the way out and on the other on the way in. */
const LANES = { north: 47, south: 50 } as const;
/** What Pip says on the way to a place. */
const CALLS: Partial<Record<string, VoiceId>> = {
  background: 'village.pip.post', show: 'village.pip.painter', letter: 'village.pip.kitchen', steps: 'village.pip.square',
  magic: 'village.pip.market', desk: 'village.pip.desk', twister: 'village.pip.stage',
};
/** In front of the table. */
const HER_PLACE = [SQUARE.x + 2, LOW, SQUARE.z + 3.6] as const;
/** From the afternoon to the evening, one step for every finished place. */
const EVENING = [0, 0.06, 0.14, 0.24, 0.36, 0.5, 0.66, 0.82, 1];

export class VillageLife {
  readonly pip: Figure;
  readonly party: Party;
  readonly rosa: Figure;
  places: Place[] = [];
  /** Instead of the next place, for the end of the story. */
  special: string | null = null;
  private readonly game: Game;
  private target: Place | null = null;

  constructor(game: Game) {
    this.game = game;
    this.pip = makePip(game, ['voice'], 1.15).put(23, LOW, 46, -Math.PI / 2);
    this.party = new Party(game);
    this.rosa = new Figure(game, { color: '#e09aa0', size: 1.15, name: 'Rosa', speaks: 'rosa' }).wear(...rosaLook()).put(...HER_PLACE, 0.2);
    this.rosa.group.visible = false;
  }

  get done(): number {
    return this.places.filter((p) => p.done).length;
  }
  get next(): Place | undefined {
    return this.places.find((p) => !p.done);
  }
  /** What to do now, as long as nobody is in the middle of a lesson. */
  get after(): string {
    return this.special ?? (this.next ? t.follow(this.next.name) : t.train);
  }
  mood(): void {
    const evening = EVENING[this.done]!;
    // Dark enough for the lanterns only at the very end.
    this.game.stage.mood(0, evening === 1 ? 0.14 : 0, evening);
  }

  /** After saved progress is back: Pip waits where the story goes on. */
  begin(): void {
    const { next } = this;
    if (this.done === 0) return;
    this.target = next ?? null;
    if (next) this.pip.put(...this.spot(next)).face(next.spawn.x, next.spawn.z);
    else {
      this.pip.put(SQUARE.x - 1, LOW, SQUARE.z + 3.6, Math.PI - 0.2);
      this.rosa.put(...HER_PLACE, Math.PI + 0.2).group.visible = true;
    }
  }
  private spot(p: Place): [number, number, number] {
    const [x, z] = p.frame.at(...p.pipAt);
    return [x, LOW, z];
  }

  /** Pip calls, and walks to the next place. It waits when the player stays behind. */
  lead(from: string): void {
    const { next, game } = this;
    if (!next) return;
    const call = CALLS[next.id];
    if (call) void game.tell(from, 'say', call);
    void this.go(next);
  }
  private async go(to: Place): Promise<void> {
    if (this.target === to) return;
    this.target = to;
    const { pip, game } = this;
    const start = this.places.find((p) => p.holds(pip.at.x, pip.at.z));
    const way: [number, number][] = [];
    const lane = (p: Place) => (p.spawn.z < 48 ? LANES.north : LANES.south);
    const gate = (p: Place) => p.frame.at(0, 4);
    if (start) way.push(gate(start), [gate(start)[0], lane(start)]);
    else way.push([pip.at.x, LANES.north]);
    way.push([gate(to)[0], lane(to)], gate(to));
    const [x, z] = gate(to);
    const far = (a: { x: number; z: number }) => Math.hypot(a.x - x, a.z - z);
    await pip.walk(way, 6, () => pip.at.distanceTo(game.player.at) > 12 && far(pip.at) < far(game.player.at) && !to.holds(game.player.at.x, game.player.at.z));
    if (this.target === to) await this.settle(to);
  }
  private async settle(p: Place): Promise<void> {
    const [x, , z] = this.spot(p);
    await this.pip.walk([[x, z]], 6);
    this.pip.face(p.spawn.x, p.spawn.z);
  }

  /** The player is at this place. Pip comes along, wherever it is. */
  arrive(p: Place): void {
    const at = this.spot(p);
    const { pip } = this;
    if (this.target === p && pip.at.distanceTo(this.game.player.at) < 16) return;
    this.target = p;
    if (Math.hypot(pip.at.x - at[0], pip.at.z - at[2]) > 14) pip.put(...p.frame.at(-6, 3.4).flatMap((v, i) => (i ? [LOW, v] : [v])) as [number, number, number]);
    void this.settle(p);
  }
  /** Rosa comes to her own party. The player has to be there, of course. */
  async finale(last: Place): Promise<void> {
    const { game, pip, rosa } = this;
    this.special = t.party;
    game.finish(last);
    void game.tell(last.id, 'now', 'twister.win');
    void pip.walk([last.frame.at(0, 4), [SQUARE.x + 8, 50.5], [SQUARE.x - 1, SQUARE.z + 3.6]], 7.5).then(() => pip.face(SQUARE.x, SQUARE.z - 6));
    const { at } = game.player;
    await new Promise<void>((ok) => {
      const look = () => {
        if (Math.hypot(at.x - SQUARE.x, at.z - SQUARE.z - 2) > 13) return;
        game.everyFrame.delete(look);
        ok();
      };
      game.everyFrame.add(look);
    });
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
  finished(p: Place, instantly: boolean): void {
    this.party.show(p.id, instantly);
    if (!instantly) this.lead(p.id);
  }
}
