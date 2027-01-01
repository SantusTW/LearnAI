/**
 * A place that looks in any direction. Inside, everything is counted from where the player stands at
 * the beginning: x to the right, z negative to the front. The frame turns that into the real world.
 */
import { type Box3, CylinderGeometry, Group, type Object3D, Vector3 } from 'three';
import { boxAt } from '../parts/parts.ts';
import type { BlockName } from '../world/blocks.ts';
import { Boxes } from '../world/boxes.ts';
import type { Game } from '../world/game.ts';

const ROUND = new CylinderGeometry(0.5, 0.5, 1, 14);

export interface Plot {
  x: number;
  z: number;
  /** Where the player looks: 0 is -z, as everywhere. Only quarter turns. */
  yaw: number;
}

export class Frame {
  readonly group = new Group();
  readonly game: Game;
  readonly plot: Plot;
  readonly floor: number;
  private readonly sin: number;
  private readonly cos: number;
  private readonly solid = new Boxes();
  private readonly rounds = new Boxes();
  private readonly shining = new Boxes();

  constructor(game: Game, plot: Plot, floor: number) {
    this.game = game;
    this.plot = plot;
    this.floor = floor;
    this.sin = Math.round(Math.sin(plot.yaw));
    this.cos = Math.round(Math.cos(plot.yaw));
    this.group.position.set(plot.x, floor, plot.z);
    this.group.rotation.y = plot.yaw;
    game.stage.scene.add(this.group);
  }

  /** A second frame for the same place, for things that come and go. */
  copy(): Frame {
    return new Frame(this.game, this.plot, this.floor);
  }

  /** From inside to the real world. */
  at(x: number, z: number): [number, number] {
    return [this.plot.x + x * this.cos + z * this.sin, this.plot.z - x * this.sin + z * this.cos];
  }
  point(x: number, up: number, z: number): Vector3 {
    const [a, b] = this.at(x, z);
    return new Vector3(a, this.floor + up, b);
  }
  /** And back. */
  inside(x: number, z: number): [number, number] {
    const [a, b] = [x - this.plot.x, z - this.plot.z];
    return [a * this.cos - b * this.sin, a * this.sin + b * this.cos];
  }
  /** Something that can be clicked or bumped into: middle of its bottom, and its size. */
  area(x: number, up: number, z: number, w: number, h: number, d: number): Box3 {
    const [a, b] = this.at(x, z);
    return this.sin ? boxAt(a, this.floor + up, b, d, h, w) : boxAt(a, this.floor + up, b, w, h, d);
  }

  // --- furniture ---------------------------------------------------------------

  /** Middle, size and colour of a box. Heights count from the floor. */
  box(x: number, up: number, z: number, w: number, h: number, d: number, color: string, turn?: readonly [number, number, number]): void {
    this.solid.add(x, up, z, w, h, d, color, turn);
  }
  round(x: number, up: number, z: number, wide: number, high: number, color: string, turn?: readonly [number, number, number]): void {
    this.rounds.add(x, up, z, wide, high, wide, color, turn);
  }
  light(x: number, up: number, z: number, w: number, h: number, d: number, color = '#fff3d4'): void {
    this.shining.add(x, up, z, w, h, d, color);
  }
  add(...o: Object3D[]): void {
    this.group.add(...o);
  }
  /** Blocks between two corners, both included. */
  fill(x0: number, up0: number, z0: number, x1: number, up1: number, z1: number, block: BlockName | null): void {
    const [a, b] = this.at(x0 + 0.5, z0 + 0.5).map(Math.floor) as [number, number];
    const [c, d] = this.at(x1 + 0.5, z1 + 0.5).map(Math.floor) as [number, number];
    this.game.grid.fill(Math.min(a, c), this.floor + up0, Math.min(b, d), Math.max(a, c), this.floor + up1, Math.max(b, d), block);
  }
  /** Nobody can walk through or climb on what stands here. */
  stop(x0: number, z0: number, x1: number, z1: number, high = 4): void {
    const { grid } = this.game;
    for (let x = Math.floor(x0); x <= Math.floor(x1); x++) for (let z = Math.floor(z0); z <= Math.floor(z1); z++) {
      const [a, b] = this.at(x + 0.5, z + 0.5).map(Math.floor) as [number, number];
      for (let h = 0; h < high; h++) if (!grid.solid(a, this.floor + h, b)) grid.set(a, this.floor + h, b, 'barrier');
    }
  }
  /** A tree with its trunk in this cell. */
  tree(x: number, z: number, leaves: BlockName, tall = 3): void {
    this.fill(x, 0, z, x, tall - 1, z, 'plank');
    for (let dx = -2; dx <= 2; dx++) for (let dz = -2; dz <= 2; dz++) for (let dy = 0; dy <= 2; dy++) {
      if (Math.hypot(dx, dz, (dy - 0.8) * 1.3) <= 2.15) this.fill(x + dx, tall - 1 + dy, z + dz, x + dx, tall - 1 + dy, z + dz, leaves);
    }
  }
  /**
   * A house with a roof made of steps. The front looks to the player: a door and lit windows.
   * `x0`, `z0` is its far left corner.
   */
  house(x0: number, z0: number, w: number, d: number, high: number, wall: BlockName, roof: BlockName, look: { door?: number; windows?: readonly number[]; flat?: boolean } = {}): void {
    const [x1, z1] = [x0 + w - 1, z0 + d - 1];
    this.fill(x0, 0, z0, x1, 0, z1, 'concrete');
    this.fill(x0, 1, z0, x1, high - 1, z1, wall);
    if (look.flat) this.fill(x0, high, z0, x1, high, z1, roof);
    else for (let i = 0; i * 2 < d + 1; i++) this.fill(x0 - 1, high + i, z0 - 1 + i, x1 + 1, high + i, z1 + 1 - i, roof);
    const front = z0 + d + 0.03;
    if (look.door !== undefined) {
      this.box(look.door, 1.15, front, 1.3, 2.3, 0.12, '#7c543b');
      this.box(look.door + 0.42, 1.1, front + 0.08, 0.12, 0.12, 0.1, '#edc35a');
    }
    for (const x of look.windows ?? []) {
      this.box(x, 2, front, 1.5, 1.4, 0.1, '#fbf4e6');
      this.light(x, 2, front + 0.03, 1.24, 1.14, 0.1);
      this.box(x, 2, front + 0.07, 0.08, 1.14, 0.06, '#fbf4e6');
      this.box(x, 1.22, front + 0.16, 1.6, 0.2, 0.34, '#a5784a');
      for (let i = 0; i < 4; i++) this.box(x - 0.54 + i * 0.36, 1.42, front + 0.16, 0.24, 0.22, 0.24, ['#d0714f', '#edc35a', '#e09aa0', '#f3e8d2'][(i + Math.round(x)) & 3]!);
    }
  }
  /** Puts the collected furniture into the world. */
  place(): void {
    for (const [list, shape] of [[this.solid, undefined], [this.rounds, ROUND]] as const) {
      if (list.empty) continue;
      const mesh = list.build(undefined, shape);
      mesh.receiveShadow = true;
      mesh.name = 'decor';
      this.group.add(mesh);
    }
    if (!this.shining.empty) this.group.add(this.shining.build(this.game.scenery.glowing()));
  }
}
