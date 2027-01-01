import { entrance, PLATE } from '../places/entrance.ts';
import type { Card } from '../ui/ui.ts';
import { box } from '../parts/parts.ts';
import { text } from '../text/lang.ts';
import type { Game } from '../world/game.ts';
import { Decor } from '../world/decor.ts';
import { FLOOR, makeIsland, MID } from '../world/land.ts';
import { Sign } from '../world/signs.ts';
import { AHEAD, Room } from './room.ts';

export class Welcome extends Room {
  readonly id = 'welcome';
  protected readonly lines = ['welcome.'];
  readonly name = text.welcome.name;
  readonly card: Card | null = null;
  readonly from = 0;
  readonly to = 27;
  readonly spawn = { x: 8, y: FLOOR, z: MID + 0.5, yaw: AHEAD };
  readonly bridge = [22, 31] as const;
  protected readonly after = text.welcome.done;
  private readonly plate = box(2.6, 0.12, 2.6, '#edc35a', 0.5);

  constructor(game: Game) {
    super(game);
    this.say = text.welcome.goal;
    const { grid } = game;
    makeIsland(grid, { x0: 3, x1: 23, z0: 38, z1: 58, floor: FLOOR, ground: 'slate', corner: 6, depth: 9, seed: 3, rim: 'copper', under: ['slate', 'ink'] });
    // A screen that belongs to the keyboard.
    grid.fill(15, FLOOR, 42, 15, FLOOR, 43, 'slate');
    grid.fill(15, FLOOR + 1, 39, 15, FLOOR + 5, 46, 'ink');
    grid.fill(15, FLOOR, 39, 15, FLOOR, 46, 'barrier');
    const sign = new Sign(7.2, 3, text.welcome.sign, { max: 0.2, color: '#fbf4e6' });
    const honest = new Sign(7.2, 1.2, text.welcome.honest, { max: 0.3, color: '#f0c875' });
    sign.position.set(14.98, FLOOR + 4.2, 43);
    honest.position.set(14.98, FLOOR + 1.9, 43);
    sign.rotation.y = honest.rotation.y = -Math.PI / 2;
    this.plate.position.set(PLATE, FLOOR + 0.06, MID + 0.5);
    game.stage.scene.add(sign, honest, this.plate);
    this.crew = entrance(new Decor(game, this, FLOOR));
  }

  protected override async lesson(): Promise<void> {
    if (this.done) return;
    this.game.guide.prepare('radio.');
    await this.tellNow('welcome.hello', 'radio.1', 'radio.5', 'welcome.promise', 'welcome.start');
  }

  override update(): void {
    const { at } = this.game.player;
    this.plate.material.emissiveIntensity = this.done ? 0.1 : 0.55 + Math.sin(this.game.time * 3) * 0.3;
    if (!this.done && Math.abs(at.x - PLATE) < 1.4 && Math.abs(at.z - MID - 0.5) < 1.4) {
      this.game.finish(this);
      void this.tellNow('welcome.bridge');
    }
  }
}
