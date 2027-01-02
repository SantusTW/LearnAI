/** The inside of the little train, the tunnel around it, and the platform where it stops. */
import { BackSide, BoxGeometry, type Color, Group, Mesh, MeshBasicMaterial } from 'three';
import { text } from '../text/lang.ts';
import { Swarm } from '../world/boxes.ts';
import type { Game } from '../world/game.ts';
import { MID } from '../world/land.ts';
import { Sign } from '../world/signs.ts';
import { free } from '../world/stage.ts';
import { AT_STATION, ON_THE_WAY, type Land, Landscape } from './landscape.ts';
import { box } from './parts.ts';

/** Length of the wagon, half of its width, and its height. */
export const LONG = 15;
export const HALF = 4.5;
const HIGH = 4.6;
/** The middle of the aisle. */
export const Z = MID + 0.5;
/** Where the door is, counted from the back wall, and how wide. It is in front on the left, where everybody sees it open. */
export const DOOR = { at: 10.5, wide: 1.7 } as const;
/** What stands at the track goes by this fast, compared with the way of the train. */
const NEAR = 7.5;

export class Wagon {
  /** How far the train has come, and where the platform is. */
  way = 0;
  stop = 0;
  private readonly inside = new Group();
  private readonly outside = new Group();
  private readonly tunnel: Group;
  private readonly lamps: Swarm;
  private readonly platform: Group;
  private readonly doorLight: Mesh<BoxGeometry, MeshBasicMaterial>;
  private land: Landscape | null = null;
  private readonly x: number;
  private readonly floor: number;
  private readonly chapter: number;

  /** `x` is the back wall, and `name` what the platform is called. */
  constructor(game: Game, chapter: number, x: number, floor: number, name: string) {
    this.x = x;
    this.floor = floor;
    this.chapter = chapter;
    // What can be walked on is unseen, so that the wagon does not show from other rooms.
    const { grid } = game;
    grid.fill(x, floor - 1, MID - 5, x + LONG, floor - 1, MID + 5, 'boards');
    for (const z of [MID - 5, MID + 5]) grid.fill(x - 1, floor, z, x + LONG, floor + 5, z, 'barrier');
    for (const at of [x - 1, x + LONG]) grid.fill(at, floor, MID - 5, at, floor + 5, MID + 5, 'barrier');
    grid.fill(x - 1, floor + 5, MID - 5, x + LONG, floor + 5, MID + 5, 'barrier');

    this.build();
    this.doorLight = new Mesh(new BoxGeometry(DOOR.wide - 0.3, 2.9, 0.1), new MeshBasicMaterial({ color: '#fff6d8', fog: false }));
    this.doorLight.position.set(x + DOOR.at, floor + 1.55, Z - HALF + 0.06);
    this.inside.add(this.doorLight);
    this.lamps = new Swarm(Array.from({ length: 14 }, () => '#ffd98a'), new MeshBasicMaterial({ fog: false }));
    this.tunnel = this.buildTunnel();
    this.platform = this.buildPlatform(name);
    this.outside.add(this.tunnel, this.platform);
    this.goTo('station');
    game.stage.scene.add(this.inside, this.outside);
  }

  show(on: boolean): void {
    this.inside.visible = this.outside.visible = on;
  }
  /** An open door is a bright one. */
  set open(on: boolean) {
    this.doorLight.visible = on;
  }
  get open(): boolean {
    return this.doorLight.visible;
  }

  /** What is outside: the tunnel, the land around this station, or the land on the way to the next chapter. */
  goTo(where: 'tunnel' | 'station' | 'on'): void {
    const look: Land | null = where === 'station' ? AT_STATION[this.chapter]! : where === 'on' ? ON_THE_WAY[this.chapter as 1] : null;
    this.tunnel.visible = look === null;
    this.land?.group.removeFromParent().traverse(free);
    this.land = look && new Landscape(look, { mid: this.x + LONG / 2, floor: this.floor, z: Z }, this.chapter);
    if (this.land) this.outside.add(this.land.group);
    this.atStation = where === 'station';
  }
  private atStation = true;
  get inTunnel(): boolean {
    return this.tunnel.visible;
  }

  update(time: number): void {
    const { way, stop, platform, lamps } = this;
    this.land?.move(way);
    if (this.tunnel.visible) for (let i = 0; i < 14; i++) lamps.put(i, this.x + LONG / 2 + 28 - ((((way * 9 + (i >> 1) * 8) % 56) + 56) % 56), this.floor + 3.2, Z + (i % 2 ? 7.9 : -7.9), 1.1, 0.5, 0.2);
    const far = (stop - way) * NEAR;
    platform.visible = this.atStation && Math.abs(far) < 60;
    platform.position.x = this.x + LONG / 2 + far;
    (this.doorLight.material.color as Color).set('#fff6d8').multiplyScalar(0.85 + Math.sin(time * 3) * 0.15);
  }

  add(...o: Parameters<Group['add']>): void {
    this.inside.add(...o);
  }

  private build(): void {
    const { x, floor, inside } = this;
    const put = (w: number, h: number, d: number, color: string, px: number, up: number, pz: number, glow = 0) => {
      const m = box(w, h, d, color, glow);
      m.castShadow = false;
      m.position.set(x + px, floor + up, Z + pz);
      inside.add(m);
    };
    for (let i = 0; i < 9; i++) put(LONG, 0.2, 1, i % 2 ? '#b48450' : '#c99a63', LONG / 2, -0.1, i - 4);
    put(LONG, 0.02, 1.9, '#9a3038', LONG / 2, 0.02, 0);
    put(LONG + 0.4, 0.3, HALF * 2 + 0.6, '#f3e8d2', LONG / 2, HIGH + 0.15, 0);
    for (const s of [-1, 1]) {
      put(LONG, 1.5, 0.2, '#7c543b', LONG / 2, 0.75, s * (HALF + 0.1));
      put(LONG, 0.14, 0.4, '#edc35a', LONG / 2, 1.52, s * HALF);
      put(LONG, 0.9, 0.2, '#7c543b', LONG / 2, HIGH - 0.45, s * (HALF + 0.1));
      for (let i = 0; i <= 5; i++) put(0.34, 2.4, 0.3, '#8d6247', (i * LONG) / 5, 2.6, s * (HALF + 0.05));
      // A bench below the windows, but not where the door is.
      const bench = s < 0 ? 7.8 : LONG - 1;
      put(bench, 0.55, 1.5, '#9a3038', 0.5 + bench / 2, 0.34, s * (HALF - 0.85));
      put(bench, 0.9, 0.3, '#86262f', 0.5 + bench / 2, 0.95, s * (HALF - 0.16));
    }
    // The door fills a whole window.
    put(1.9, HIGH, 0.24, '#8d6247', DOOR.at, HIGH / 2, -HALF - 0.02);
    put(1.1, 1.3, 0.1, '#9fd0d6', DOOR.at, 2.5, -HALF + 0.12, 0.3);
    const way = new Sign(1.9, 0.46, text.rides.exit, { back: '#3d8a84', color: '#fbf4e6', max: 0.7, weight: 700 });
    way.position.set(x + DOOR.at, floor + 3.98, Z - HALF + 0.24);
    inside.add(way);
    for (const px of [-0.1, LONG + 0.1]) put(0.2, HIGH, HALF * 2, '#8d6247', px, HIGH / 2, 0);
    for (const px of [3, 7.5, 12]) {
      put(0.9, 0.16, 0.9, '#c98a4b', px, HIGH - 0.1, 0);
      put(0.6, 0.2, 0.6, '#ffe2a0', px, HIGH - 0.26, 0, 0.9);
    }
    put(0.24, 4.2, 8.6, '#47525f', LONG - 0.1, 2.35, 0);
  }

  private buildTunnel(): Group {
    const g = new Group();
    const wall = new Mesh(new BoxGeometry(60, 16, 17), new MeshBasicMaterial({ color: '#3a3038', side: BackSide, fog: false }));
    wall.position.set(this.x + LONG / 2, this.floor + 2, Z);
    g.add(wall, this.lamps.mesh);
    return g;
  }

  /** On the side of the door. It is long enough to be seen from every window. */
  private buildPlatform(name: string): Group {
    const g = new Group();
    const long = 36;
    const put = (w: number, h: number, d: number, color: string, px: number, up: number, pz: number, glow = 0) => {
      const m = box(w, h, d, color, glow);
      m.castShadow = false;
      m.position.set(px, up, pz);
      g.add(m);
    };
    put(long, 1, 3, '#cbb48d', 0, -0.55, -HALF - 2.1);
    put(long, 0.06, 0.4, '#fbf4e6', 0, -0.02, -HALF - 0.95);
    for (const px of [-14, -7, 7, 14]) {
      put(0.2, 4.4, 0.2, '#3d8a84', px, 2.1, -HALF - 2.5);
      put(0.7, 0.6, 0.7, '#ffe2a0', px, 4.4, -HALF - 2.5, 0.9);
    }
    for (const px of [-10.5, 10.5]) {
      put(3, 0.16, 0.9, '#8d6247', px, 0.55, -HALF - 2.8);
      for (const s of [-1.2, 1.2]) put(0.16, 0.5, 0.8, '#47525f', px + s, 0.25, -HALF - 2.8);
    }
    for (const px of [-4, 4]) put(0.2, 3.6, 0.2, '#26303a', px, 1.7, -HALF - 3);
    const sign = new Sign(8.2, 1.5, name, { back: '#3d8a84', color: '#fbf4e6', max: 0.5, weight: 700 }, 90);
    sign.position.set(0, 2.75, -HALF - 2.86);
    put(8.5, 1.8, 0.16, '#26303a', 0, 2.75, -HALF - 3);
    g.add(sign);
    g.position.set(0, this.floor, Z);
    return g;
  }
}
