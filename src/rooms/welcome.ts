import type { Card } from '../ui/ui.ts';
import { box } from '../parts/parts.ts';
import { text } from '../text/en.ts';
import type { Game } from '../world/game.ts';
import { FLOOR, makeIsland, MID, tree } from '../world/land.ts';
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
    makeIsland(grid, { x0: 3, x1: 23, z0: 38, z1: 58, floor: FLOOR, ground: 'grass', corner: 2.4, depth: 9, seed: 3 });
    grid.fill(5, FLOOR - 1, MID - 1, 22, FLOOR - 1, MID + 1, 'path');
    tree(grid, 9, FLOOR, 41, 'bloom', 4);
    tree(grid, 15, FLOOR, 55, 'hedge', 3);
    grid.fill(15, FLOOR, 40, 15, FLOOR + 1, 45, 'cream');
    grid.fill(15, FLOOR + 2, 40, 15, FLOOR + 3, 45, 'cream');
    const sign = new Sign(5.4, 2.5, text.welcome.sign, { max: 0.19 });
    const honest = new Sign(5.4, 0.9, text.welcome.honest, { max: 0.28, color: '#7c543b' });
    sign.position.set(14.98, FLOOR + 2.6, 43);
    honest.position.set(14.98, FLOOR + 0.75, 43);
    sign.rotation.y = honest.rotation.y = -Math.PI / 2;
    this.plate.position.set(18, FLOOR + 0.06, MID + 0.5);
    game.stage.scene.add(sign, honest, this.plate);
  }

  protected override async lesson(): Promise<void> {
    if (!this.done) await this.tellNow('welcome.hello');
  }

  override update(): void {
    const { at } = this.game.player;
    this.plate.material.emissiveIntensity = this.done ? 0.1 : 0.55 + Math.sin(this.game.time * 3) * 0.3;
    if (!this.done && Math.abs(at.x - 18) < 1.4 && Math.abs(at.z - MID - 0.5) < 1.4) {
      this.game.finish(this);
      void this.tellNow('welcome.bridge');
    }
  }
}
