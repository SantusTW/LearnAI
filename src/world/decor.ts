/** Everything that makes one room its own place, without touching its lesson. */
import { CylinderGeometry, Group, type Object3D } from 'three';
import type { BlockName } from './blocks.ts';
import { Boxes } from './boxes.ts';
import type { Game, RoomLike } from './game.ts';
import { Crew, type Job } from './workers.ts';

/** From here on, a place is lost in the haze of the hall. */
const SEEN = 235;
/** Only nearby things move. */
const CLOSE = 60;
const ROUND = new CylinderGeometry(0.5, 0.5, 1, 14);

export class Decor {
  readonly game: Game;
  readonly room: RoomLike;
  /** Height the player stands on. All heights below count from here. */
  readonly floor: number;
  readonly group = new Group();
  private readonly solid = new Boxes();
  private readonly rounds = new Boxes();
  private readonly shining = new Boxes();
  private readonly moving: ((dt: number, time: number) => void)[] = [];
  private time = 0;
  private pace = 1;

  constructor(game: Game, room: RoomLike, floor: number) {
    this.game = game;
    this.room = room;
    this.floor = floor;
    this.group.name = 'decor';
  }

  /** The collected boxes, for furniture from `props.ts`, which counts heights from the bottom of the world. */
  get boxes(): Boxes { return this.solid; }
  get glow(): Boxes { return this.shining; }

  /** Middle, size and colour of a box. */
  box(x: number, up: number, z: number, w: number, h: number, d: number, color: string, turn?: readonly [number, number, number]): void {
    this.solid.add(x, this.floor + up, z, w, h, d, color, turn);
  }
  /** Something round, standing upright unless it is turned. */
  round(x: number, up: number, z: number, wide: number, high: number, color: string, turn?: readonly [number, number, number]): void {
    this.rounds.add(x, this.floor + up, z, wide, high, wide, color, turn);
  }
  light(x: number, up: number, z: number, w: number, h: number, d: number, color = '#ffe2a0'): void {
    this.shining.add(x, this.floor + up, z, w, h, d, color);
  }
  /** Blocks, with heights from the floor on. */
  fill(x0: number, up0: number, z0: number, x1: number, up1: number, z1: number, block: BlockName | null): void {
    this.game.grid.fill(x0, this.floor + up0, z0, x1, this.floor + up1, z1, block);
  }
  /** Nobody can walk through or climb on what stands here. */
  stop(x0: number, z0: number, x1: number, z1: number, high = 3): void {
    const { grid } = this.game;
    for (let x = Math.floor(x0); x <= Math.floor(x1); x++) for (let z = Math.floor(z0); z <= Math.floor(z1); z++) for (let h = 0; h < high; h++) {
      if (!grid.solid(x, this.floor + h, z)) grid.set(x, this.floor + h, z, 'barrier');
    }
  }
  /** Two kinds of ground in squares, wherever `ground` lies now. */
  checker(x0: number, z0: number, x1: number, z1: number, from: BlockName, to: BlockName, size = 2): void {
    const { grid } = this.game;
    for (let x = x0; x <= x1; x++) for (let z = z0; z <= z1; z++) {
      if ((Math.floor(x / size) + Math.floor(z / size)) % 2 && grid.is(x, this.floor - 1, z, from)) grid.set(x, this.floor - 1, z, to);
    }
  }
  add(...o: Object3D[]): void {
    this.group.add(...o);
  }
  /** Runs with every frame while the player is near, slower while the guide speaks, and only once for people who want less movement. */
  moves(f: (dt: number, time: number) => void): void {
    this.moving.push(f);
  }

  /** Puts what was collected into the world. */
  place(): void {
    const { game, group } = this;
    for (const [list, shape] of [[this.solid, undefined], [this.rounds, ROUND]] as const) {
      if (list.empty) continue;
      const mesh = list.build(undefined, shape);
      mesh.receiveShadow = true;
      group.add(mesh);
    }
    if (!this.shining.empty) group.add(this.shining.build(game.scenery.glowing()));
    game.stage.scene.add(group);
  }

  /** The same for a whole room, with everything that moves and the robots that work there. */
  finish(jobs: readonly Job[]): Crew {
    const { game, group, room } = this;
    this.place();
    for (const f of this.moving) f(0, 0);
    game.everyFrame.add((dt) => {
      const { x } = game.stage.camera.position;
      const away = Math.max(room.from - x, x - room.to, 0);
      group.visible = away < SEEN;
      if (away > CLOSE || game.lessMovement) return;
      this.pace += ((game.guide.talking ? 0.35 : 1) - this.pace) * Math.min(1, dt * 2);
      this.time += dt * this.pace;
      for (const f of this.moving) f(dt * this.pace, this.time);
    });
    return new Crew(game, room, this.floor, jobs);
  }
}
