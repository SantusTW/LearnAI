/** The square of the town. Every decision leaves something here, and a line on the big board. */
import type { Group } from 'three';
import { Frame } from '../places/frame.ts';
import { SQUARE } from '../places/rivertown.ts';
import { text } from '../text/lang.ts';
import type { Game } from '../world/game.ts';
import { LOW } from '../world/land.ts';
import type { Riverland } from '../world/riverland.ts';
import { Sign } from '../world/signs.ts';
import { Townsperson, type Who } from './people.ts';

const t = text.five.board;
export type News = keyof typeof t.news;
const LINES = Object.keys(t.news) as News[];
const COLORS: Record<News, string> = { glass: '#4e9fb0', files: '#4a9c95', mirror: '#a583b5', power: '#edc35a', tasks: '#d0714f', open: '#6c86b8', court: '#8d6247', meeting: '#d0453a' };
/** The board stands at the far end of the square and looks to the street. */
const BOARD = { x: 1.5, z: 9.4, w: 10, h: 6.6 } as const;
/** The guests of the winter evening: who, where, and where they look. */
const GUESTS: readonly (readonly [Who, number, number])[] = [
  ['nurses', -5.4, -1.6], ['old', -6.3, 0.2], ['couple', 5.6, -1.9], ['far', 6.6, -0.1], ['parents', -4.4, 5.8], ['young', -5.9, 5], ['olga', 6.2, 5.6], ['judge', 7.3, 4], ['doctor', -3, -5.6], ['sailor', 3.4, -5.9], ['student', -7.2, 2.8], ['shops', 7.9, 2],
];

export class Square {
  /** What has been decided, also for the browser tests. */
  readonly there = new Set<string>();
  private readonly game: Game;
  private readonly lines: Record<News, Sign>;
  private readonly parts: Record<News, { group: Group; stops: (() => void)[] }>;
  private readonly people: Townsperson[] = [];

  constructor(game: Game, land: Riverland) {
    this.game = game;
    const f = new Frame(game, { ...SQUARE, yaw: 0 }, LOW);
    const { x, z, w, h } = BOARD;
    for (const s of [-1, 1]) {
      f.box(x + s * (w / 2 + 0.1), 3.9, z + 0.1, 0.34, 7.8, 0.34, '#7c543b');
      f.box(x + s * (w / 2 + 0.1), 7.95, z + 0.1, 0.5, 0.3, 0.5, '#edc35a');
    }
    f.box(x, 4, z + 0.16, w + 0.3, h + 0.3, 0.2, '#8d6247');
    f.box(x, 4, z + 0.04, w, h, 0.06, '#fbf4e6');
    f.stop(x - w / 2 - 0.4, z, x + w / 2 + 0.4, z + 0.4, 9);
    land.cap(SQUARE.x + x, LOW + 7.45, SQUARE.z + z + 0.16, w + 0.3, 0.5, 0.16);
    const sign = (words: string, up: number, high: number, back: string | null, color: string) => {
      const s = new Sign(w - 0.5, high, words, { back, color, max: 0.56, weight: 700, align: 'left' }, 90);
      s.rotation.y = Math.PI;
      s.position.set(x, up, z);
      f.add(s);
      return s;
    };
    sign(t.name, 6.72, 0.86, '#3d6f86', '#fbf4e6');
    this.lines = Object.fromEntries(LINES.map((id, i) => [id, sign(t.open, 5.86 - i * 0.66, 0.58, null, '#9aa4b0')])) as Record<News, Sign>;
    LINES.forEach((id, i) => f.box(x + w / 2 - 0.16, 5.86 - i * 0.66, z - 0.02, 0.18, 0.42, 0.06, COLORS[id]));
    // An old tree with a bench around it.
    land.tree(SQUARE.x - 7.5, LOW, SQUARE.z + 9, 9.5, 'green');
    f.stop(-8, 8, -7, 9, 5);
    f.place();

    const part = (build: (f: Frame, stop: Frame['stop']) => void) => {
      const own = new Frame(game, { ...SQUARE, yaw: 0 }, LOW);
      const stops: (() => void)[] = [];
      build(own, (...a) => void stops.push(() => own.stop(...a)));
      own.place();
      own.group.visible = false;
      return { group: own.group, stops };
    };
    this.parts = {
      // A letterbox with curtains.
      glass: part((g, stop) => {
        g.box(-9, 1, -5, 0.9, 1.3, 0.8, '#4e9fb0');
        g.box(-9, 1.74, -5, 1.1, 0.18, 1, '#3d6f86');
        g.box(-9, 0.2, -5, 0.3, 0.4, 0.3, '#47525f');
        for (const s of [-1, 1]) g.box(-9 + s * 0.24, 1.06, -5.42, 0.36, 0.9, 0.06, '#d0453a');
        g.box(-9, 1.5, -5.44, 0.6, 0.1, 0.06, '#26303a');
        stop(-9, -5, -9, -5, 2);
      }),
      // Little flags in two colours, from one side to the other.
      files: part((g, stop) => {
        for (const s of [-1, 1]) {
          g.box(s * 9.4, 2.6, -8, 0.2, 5.2, 0.2, '#8d6247');
          stop(s * 9.4, -8, s * 9.4, -8, 4);
        }
        for (let i = 1; i < 18; i++) {
          const k = i / 18;
          g.box(-9.4 + k * 18.8, 5 - Math.sin(k * Math.PI) * 0.9, -8, 0.52, 0.66, 0.05, i % 2 ? '#4a9c95' : '#edc35a');
        }
      }),
      mirror: part((g, stop) => {
        g.round(9.2, 1.7, -4.4, 1.7, 0.16, '#edc35a', [Math.PI / 2, 0, 0]);
        g.round(9.2, 1.7, -4.5, 1.4, 0.06, '#dceef4', [Math.PI / 2, 0, 0]);
        g.box(9.2, 0.45, -4.4, 0.16, 0.9, 0.16, '#8a5f34');
        g.box(9.2, 0.06, -4.4, 1, 0.12, 0.6, '#8a5f34');
        stop(9, -4.6, 9.4, -4.2, 3);
      }),
      // Small lamps all around that hardly need any power.
      power: part((g) => {
        for (let i = 0; i < 22; i++) {
          const a = (i / 22) * Math.PI * 2;
          if (Math.sin(a) < -0.86) continue;
          g.box(Math.cos(a) * 11.6, 0.3, Math.sin(a) * 11.6, 0.1, 0.6, 0.1, '#3f5a54');
          g.light(Math.cos(a) * 11.6, 0.68, Math.sin(a) * 11.6, 0.24, 0.24, 0.24, '#ffe9a8');
        }
      }),
      // A stall with bread and cake.
      tasks: part((g, stop) => {
        g.box(-9.6, 0.5, -0.4, 1.4, 1, 3.4, '#c99a63');
        g.box(-9.6, 1.04, -0.4, 1.5, 0.1, 3.5, '#fbf4e6');
        for (const dz of [-1.9, 1.1]) for (const dx of [-0.6, 0.6]) g.box(-9.6 + dx, 1.5, dz, 0.1, 3, 0.1, '#8a5f34');
        for (let i = 0; i < 6; i++) g.box(-9.6, 3, -2.1 + i * 0.68, 2, 0.12, 0.68, i % 2 ? '#fbf4e6' : '#d0714f', [0, 0, 0.14]);
        for (let i = 0; i < 7; i++) g.box(-9.5 + (i % 2) * 0.4 - 0.2, 1.2, -1.8 + i * 0.45, 0.34, 0.22, 0.34, ['#b9793f', '#d9a441', '#a8643a'][i % 3]!);
        stop(-10.2, -2, -9, 1.2, 4);
      }),
      // A shelf with books for everybody.
      open: part((g, stop) => {
        g.box(10, 1.2, 1.2, 0.8, 2.4, 3, '#8d6247');
        g.box(10, 2.5, 1.2, 1.1, 0.16, 3.3, '#3d6f86');
        for (const up of [0.5, 1.2, 1.9]) for (let i = 0; i < 9; i++) g.box(9.62, up, 0 + i * 0.3, 0.2, 0.44 + (i % 3) * 0.05, 0.2, ['#a8483a', '#3d6f78', '#c99433', '#5f7f4c', '#8a5f7d'][(i + Math.round(up * 2)) % 5]!);
        stop(9.6, -0.2, 10.4, 2.6, 3);
      }),
      // Scales on a pedestal.
      court: part((g, stop) => {
        g.box(-3.6, 0.5, -8.6, 1.2, 1, 1.2, '#c3c5c0');
        g.box(-3.6, 1.9, -8.6, 0.14, 1.8, 0.14, '#edc35a');
        g.box(-3.6, 2.7, -8.6, 1.9, 0.1, 0.1, '#edc35a');
        for (const s of [-1, 1]) {
          g.box(-3.6 + s * 0.9, 2.4, -8.6, 0.04, 0.6, 0.04, '#dfb248');
          g.round(-3.6 + s * 0.9, 2.08, -8.6, 0.7, 0.1, '#edc35a');
        }
        stop(-4, -9, -3.2, -8.2, 3);
      }),
      // The evening of the winter: strings of lanterns, a kettle with cocoa, and the whole town.
      meeting: part((g, stop) => {
        const poles = [[-11, -6], [-11.3, 5], [11, -6], [11.3, 6]] as const;
        for (const [px, pz] of poles) {
          g.box(px, 3, pz, 0.2, 6, 0.2, '#8d6247');
          stop(px, pz, px, pz, 4);
        }
        const between = [[poles[0], poles[3]], [poles[1], poles[2]], [poles[0], poles[1]], [poles[2], poles[3]]] as const;
        for (const [[ax, az], [bx, bz]] of between) for (let i = 1; i < 14; i++) {
          const k = i / 14;
          const up = 5.8 - Math.sin(k * Math.PI) * 1.1;
          g.light(ax + (bx - ax) * k, up, az + (bz - az) * k, 0.34, 0.4, 0.34, ['#ffdf98', '#ffc7a0', '#fff0b8'][i % 3]!);
        }
        g.box(5, 0.5, -3.4, 2.6, 1, 1.2, '#b48450');
        g.round(5, 1.4, -3.4, 1, 0.8, '#47525f');
        g.round(5, 1.82, -3.4, 0.84, 0.04, '#5d3a2a');
        for (let i = 0; i < 5; i++) g.round(3.9 + i * 0.22, 1.1, -3 + (i % 2) * 0.16 - 0.1, 0.16, 0.2, ['#d0453a', '#4a9c95', '#edc35a'][i % 3]!);
        stop(3.8, -4, 6.2, -2.9, 3);
        for (const [who, px, pz] of GUESTS) {
          const p = new Townsperson(who).put(px, 0, pz, Math.atan2(-px * 0.9, 3 - pz));
          this.people.push(p);
          g.add(p.group);
        }
      }),
    };
    game.everyFrame.add((dt) => {
      if (this.there.has('meeting')) for (const p of this.people) p.update(dt, game.time, game.lessMovement);
    });
  }

  /** From the middle of the square to the world. */
  at(x: number, z: number): [number, number] {
    return [SQUARE.x + x, SQUARE.z + z];
  }
  cheer(on: boolean): void {
    for (const p of this.people) p.up = on;
  }
  show(id: string, instantly: boolean): void {
    const p = this.parts[id as News];
    if (!p || this.there.has(id)) return;
    this.there.add(id);
    for (const s of p.stops) s();
    this.lines[id as News].say(t.news[id as News], { color: '#26303a' });
    p.group.visible = true;
    this.game.stage.shadowsChanged();
    if (!instantly) void this.game.tween(0.9, (k) => p.group.scale.set(1, Math.max(0.01, k), 1));
  }
}
