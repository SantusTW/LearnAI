/** The player's own house. Every finished place adds something to it. */
import { Group } from 'three';
import { Frame } from '../places/frame.ts';
import { PLOTS, type PlotId } from '../places/openfield.ts';
import { text } from '../text/lang.ts';
import type { Game } from '../world/game.ts';
import { LOW } from '../world/land.ts';
import { Sign } from '../world/signs.ts';
import { Townsperson, type Who } from './people.ts';

const t = text.six;
/** Seen from the first step onto the place of the table: the house stands behind it. */
const H = { x0: -5, x1: 5, z0: -18.6, z1: -12.6, high: 3.6 } as const;
const WALL = '#f6e7c8';
const WOOD = '#a5784a';
/** Who comes in the evening, and where they stand. */
const FRIENDS: readonly (readonly [Who, number, number])[] = [
  ['nurses', -8.6, -3.2], ['old', -9.8, -1.6], ['shops', 8.8, -2.8], ['parents', 9.9, -1.2], ['young', -7.6, -0.9], ['olga', 7.6, -0.6], ['sailor', -10, 0.6], ['student', 10.2, 0.9],
];

export class House {
  /** What is there already, also for the browser tests. */
  readonly there = new Set<string>();
  readonly frame: Frame;
  private readonly game: Game;
  private readonly name: Sign;
  private readonly parts: Record<PlotId, { group: Group; stops: (() => void)[] }>;
  private readonly people: Townsperson[] = [];
  private readonly doors: Group[] = [];

  constructor(game: Game) {
    this.game = game;
    const f = new Frame(game, PLOTS.table, LOW);
    this.frame = f;
    const { x0, x1, z0, z1, high } = H;
    const middle = (z0 + z1) / 2;
    // Pegs and a rope where the house will stand.
    for (const x of [x0, x1]) for (const z of [z0, z1]) {
      f.box(x, 0.4, z, 0.16, 0.8, 0.16, '#c99a63');
      f.box(x, 0.8, z, 0.2, 0.1, 0.2, '#4a9c95');
    }
    for (const z of [z0, z1]) f.box(0, 0.64, z, x1 - x0, 0.04, 0.04, '#fbf4e6');
    for (const x of [x0, x1]) f.box(x, 0.64, middle, 0.04, 0.04, z1 - z0, '#fbf4e6');
    f.stop(x0, z0, x1 - 0.1, z1 - 0.1, 7);
    // The sign next to it, for the name.
    for (const s of [-1, 1]) f.box(-8.2 + s * 1.9, 1.5, z1 + 0.1, 0.18, 3, 0.18, '#8d6247');
    f.box(-8.2, 2.3, z1 + 0.1, 4.1, 1.5, 0.12, WOOD);
    f.stop(-10.3, z1 - 0.1, -6.2, z1 + 0.3, 4);
    this.name = new Sign(3.9, 1.3, t.soon, { back: '#fbf4e6', max: 0.34, weight: 700 }, 130);
    this.name.position.set(-8.2, 2.3, z1 + 0.18);
    f.add(this.name);
    f.place();

    const part = (build: (f: Frame, stop: Frame['stop']) => void) => {
      const own = f.copy();
      const stops: (() => void)[] = [];
      build(own, (...a) => void stops.push(() => own.stop(...a)));
      own.place();
      own.group.visible = false;
      return { group: own.group, stops };
    };
    this.parts = {
      idea: part((g) => {
        g.light(-9.7, 3.3, z1 + 0.16, 0.2, 0.2, 0.2, '#ffe2a0');
        g.light(-6.7, 3.3, z1 + 0.16, 0.2, 0.2, 0.2, '#ffe2a0');
        for (let i = 0; i < 6; i++) g.box(-9.6 + i * 0.56, 0.3, z1 + 0.5, 0.3, 0.3, 0.3, ['#f2c84b', '#e58fa6', '#8f9fe0'][i % 3]!);
      }),
      // A shed for the tools, next to the house.
      shed: part((g, stop) => {
        g.box(8.2, 1.1, middle + 1, 3, 2.2, 3, '#b48450');
        for (let i = 0; i < 4; i++) g.box(8.2, 2.32 + i * 0.3, middle + 1, 3.5 - i * 0.8, 0.32, 3.5, '#8d6247');
        g.box(8.2, 0.95, middle + 2.52, 1.1, 1.9, 0.06, '#7c543b');
        for (const [dx, c] of [[-1, '#9aa4b0'], [1, '#d0453a']] as const) {
          g.box(8.2 + dx, 1.3, middle + 2.56, 0.1, 1, 0.08, '#c99a63');
          g.box(8.2 + dx, 1.8, middle + 2.56, 0.5, 0.2, 0.12, c);
        }
        stop(6.7, middle - 0.5, 9.6, middle + 2.4, 5);
      }),
      // A stone floor and the walls, with holes for a door and two windows.
      base: part((g) => {
        g.box(0, 0.14, middle, x1 - x0 + 0.8, 0.28, z1 - z0 + 0.8, '#b9bbb6');
        const wall = (x: number, up: number, z: number, w: number, h: number, d: number) => g.box(x, 0.28 + up, z, w, h, d, WALL);
        for (const s of [-1, 1]) {
          wall(s * 4.85, high / 2, middle, 0.3, high, z1 - z0);
          wall(s * 1.2, high / 2, z1, 0.6, high, 0.3);
          wall(s * 4.4, high / 2, z1, 1.2, high, 0.3);
          wall(s * 2.65, 0.55, z1, 2.3, 1.1, 0.3);
          wall(s * 2.65, high - 0.4, z1, 2.3, 0.8, 0.3);
        }
        wall(0, high - 0.5, z1, 1.8, 1, 0.3);
        wall(0, high / 2, z0, x1 - x0, high, 0.3);
        for (const s of [-1, 1]) for (const up of [1.3, 3]) g.box(s * 2.65, 0.1 + up, z1 + 0.06, 2.3, 0.1, 0.4, WOOD);
      }),
      // Rails beside the house, for the little cart.
      track: part((g) => {
        for (const dx of [-0.4, 0.4]) g.box(-7.6 + dx, 0.14, middle - 1, 0.1, 0.1, 7.6, '#55616f');
        for (let i = 0; i < 9; i++) g.box(-7.6, 0.07, middle - 4.6 + i * 0.9, 1.3, 0.08, 0.3, '#8d6247');
      }),
      // The roof.
      repair: part((g) => {
        for (let i = 0; i < 6; i++) g.box(0, 0.28 + high + 0.25 + i * 0.5, middle, x1 - x0 + 1.4, 0.52, (z1 - z0 + 1.6) * (1 - i / 6.3), i % 2 ? '#c9603f' : '#d0714f');
        g.box(3, high + 2.5, middle - 0.8, 0.8, 2.4, 0.8, '#a8654a');
        g.box(3, high + 3.8, middle - 0.8, 1, 0.2, 1, '#8d6247');
      }),
      // Open doors, flags and flowers.
      market: part((g) => {
        for (let i = 1; i < 16; i++) {
          const k = i / 16;
          g.box(-9 + k * 18, 4.9 - Math.sin(k * Math.PI) * 0.7, z1 + 1.1, 0.44, 0.56, 0.05, ['#d0453a', '#edc35a', '#4a9c95', '#8f9fe0'][i % 4]!);
        }
        g.box(0, 0.3, z1 + 0.9, 1.9, 0.04, 1.2, '#9a3038');
        for (const s of [-1, 1]) for (let i = 0; i < 4; i++) g.box(s * 2.65 - 0.84 + i * 0.56, 1.52, z1 + 0.28, 0.36, 0.3, 0.3, ['#e58fa6', '#f2c84b', '#fbf4e6', '#e8743b'][i]!);
      }),
      // A lamp on a desk behind the window.
      plan: part((g) => {
        for (const s of [-1, 1]) g.light(s * 2.65, 2.15, z1 - 0.06, 2.2, 1.6, 0.06, '#ffe6ac');
        g.box(2.65, 1.56, z1 + 0.02, 2, 0.1, 0.06, '#8d6247');
        g.box(3.2, 1.8, z1 + 0.02, 0.08, 0.5, 0.05, '#47525f');
        g.box(3.2, 2.1, z1 + 0.02, 0.5, 0.24, 0.05, '#4a9c95');
      }),
      // The last evening: lanterns from pole to pole, and friends.
      table: part((g, stop) => {
        const poles = [[-11, -11], [11, -11], [-11, 1], [11, 1]] as const;
        for (const [x, z] of poles) {
          g.box(x, 2.9, z, 0.2, 5.8, 0.2, '#8d6247');
          stop(x, z, x, z, 4);
        }
        for (const [[ax, az], [bx, bz]] of [[poles[0], poles[3]], [poles[1], poles[2]], [poles[0], poles[1]], [poles[2], poles[3]]] as const) for (let i = 1; i < 15; i++) {
          const k = i / 15;
          g.light(ax + (bx - ax) * k, 5.6 - Math.sin(k * Math.PI) * 1, az + (bz - az) * k, 0.34, 0.42, 0.34, ['#ffdf98', '#ffc08f', '#fff0b8', '#ffd0d8'][i % 4]!);
        }
        for (const [who, x, z] of FRIENDS) {
          const p = new Townsperson(who).put(x, 0, z, Math.atan2(-x, -6.5 - z));
          this.people.push(p);
          g.add(p.group);
        }
      }),
    };
    for (const s of [-1, 1]) {
      const door = new Group();
      const leaf = new Frame(game, PLOTS.table, LOW);
      leaf.box(-s * 0.45, 1.5, 0, 0.9, 2.4, 0.1, '#4a9c95');
      leaf.box(-s * 0.8, 1.4, 0.08, 0.1, 0.1, 0.08, '#edc35a');
      leaf.place();
      leaf.group.position.set(0, 0, 0);
      leaf.group.rotation.y = 0;
      door.add(leaf.group);
      door.position.set(s * 0.9, 0, z1 + 0.02);
      door.visible = false;
      f.add(door);
      this.doors.push(door);
    }
    game.everyFrame.add((dt) => {
      if (this.there.has('table')) for (const p of this.people) p.update(dt, game.time, game.lessMovement);
    });
  }

  /** From the place of the table to the world. */
  at(x: number, z: number): [number, number] {
    return this.frame.at(x, z);
  }
  call(name: string): void {
    this.name.say(name);
  }
  cheer(on: boolean): void {
    for (const p of this.people) p.up = on;
  }
  private open(k: number): void {
    this.doors.forEach((d, i) => (d.rotation.y = (i ? 1 : -1) * k * -1.9));
  }
  show(id: string, instantly: boolean): void {
    const p = this.parts[id as PlotId];
    if (!p || this.there.has(id)) return;
    this.there.add(id);
    for (const s of p.stops) s();
    p.group.visible = true;
    if (id === 'base') for (const d of this.doors) d.visible = true;
    const { game } = this;
    game.stage.shadowsChanged();
    if (id === 'market') {
      if (instantly) this.open(1);
      else void game.tween(1.6, (k) => this.open(k));
    }
    if (!instantly) void game.tween(1.1, (k) => p.group.scale.set(1, Math.max(0.01, k), 1));
  }
}
