/** The party on the village square. Every finished place adds something to it. */
import { Group, Mesh, MeshLambertMaterial, type Object3D } from 'three';
import { Frame } from '../places/frame.ts';
import { text } from '../text/lang.ts';
import { Swarm } from '../world/boxes.ts';
import type { Game } from '../world/game.ts';
import { LOW } from '../world/land.ts';
import { Sign } from '../world/signs.ts';
import { fullShape, SIZE } from '../world/workers.ts';
import { box } from './parts.ts';

const t = text.two.party;
/** Middle of the square. The street crosses it, the lime tree stands north of it, the table south. */
export const SQUARE = { x: 72, z: 48 } as const;
const TABLE = 6.6;
const CHAIRS = [-4.5, -2.7, -0.9, 0.9, 2.7, 4.5];
const COLORS = ['#4a9c95', '#d0714f', '#edc35a', '#6c86b8', '#8aa95c', '#a583b5'];

type Part = { frame: Frame; stops: (() => void)[] };

export class Party {
  private readonly game: Game;
  private readonly parts: Record<string, Part>;
  /** What is there already, also for the browser tests. */
  readonly there = new Set<string>();

  constructor(game: Game) {
    this.game = game;
    const part = (build: (f: Frame, stop: Frame['stop']) => void): Part => {
      const frame = new Frame(game, { ...SQUARE, yaw: 0 }, LOW);
      const stops: (() => void)[] = [];
      build(frame, (...a) => void stops.push(() => frame.stop(...a)));
      frame.place();
      frame.group.visible = false;
      return { frame, stops };
    };
    this.parts = {
      gaps: part((f, stop) => {
        f.box(0, 0.86, TABLE, 11, 0.1, 1.5, '#fbf4e6');
        f.box(0, 0.74, TABLE, 10.8, 0.16, 1.3, '#b48450');
        for (const x of [-5, 0, 5]) for (const z of [-0.5, 0.5]) f.box(x, 0.35, TABLE + z, 0.16, 0.7, 0.16, '#8a5f34');
        for (const x of CHAIRS) for (const s of [-1, 1]) {
          f.box(x, 0.45, TABLE + s * 1.25, 0.7, 0.1, 0.6, '#c99a63');
          f.box(x, 0.9, TABLE + s * 1.52, 0.7, 0.9, 0.08, '#c99a63');
          for (const a of [-0.28, 0.28]) for (const b of [-0.22, 0.22]) f.box(x + a, 0.2, TABLE + s * 1.25 + b, 0.08, 0.4, 0.08, '#8a5f34');
        }
        stop(-5.4, TABLE - 1.4, 5.4, TABLE + 1.4, 3);
      }),
      background: part((f, stop) => {
        for (const x of [-6.5, 6.5]) {
          f.box(x, 3, 9.8, 0.2, 6, 0.2, '#b48450');
          f.box(x, 6.1, 9.8, 0.36, 0.36, 0.36, '#edc35a');
          stop(x, 9.8, x, 9.8);
        }
        for (const back of [0, 1]) {
          const s = new Sign(12.4, 1.5, t.banner, { back: '#b9532f', color: '#fbf4e6', max: 0.6, weight: 700 }, 80);
          s.position.set(0, 5.1, 9.8 + (back ? -0.02 : 0.02));
          if (back) s.rotation.y = Math.PI;
          f.add(s);
        }
      }),
      show: part((f) => {
        CHAIRS.forEach((x, i) => [-1, 1].forEach((s, k) => {
          f.round(x, 0.94, TABLE + s * 0.42, 0.5, 0.05, '#dfeaf0');
          f.box(x, 1.02, TABLE + s * 0.12, 0.42, 0.24, 0.04, COLORS[(i * 2 + k) % 6]!, [-s * 0.3, 0, 0]);
        }));
      }),
      letter: part((f) => {
        for (const [w, up, color] of [[1.15, 1.08, '#f3d9c0'], [0.85, 1.4, '#e9b9ae'], [0.55, 1.7, '#f3d9c0']] as const) f.round(0, up, TABLE, w, 0.34, color);
        for (let i = 0; i < 8; i++) {
          const a = (i / 8) * Math.PI * 2;
          f.box(Math.cos(a) * 0.36, 1.68, TABLE + Math.sin(a) * 0.36, 0.05, 0.26, 0.05, '#4a9c95');
          f.light(Math.cos(a) * 0.36, 1.85, TABLE + Math.sin(a) * 0.36, 0.07, 0.1, 0.07, '#ffdf98');
        }
      }),
      steps: part((f, stop) => {
        // A desk for the speech, and flowers.
        f.box(8, 0.6, 6, 0.7, 1.2, 0.6, '#8d6247');
        f.box(8, 1.28, 6, 1, 0.1, 0.8, '#c99a63', [0, 0, 0.2]);
        f.box(7.96, 1.36, 6, 0.6, 0.02, 0.5, '#ffffff', [0, 0, 0.2]);
        stop(8, 6, 8, 6, 2);
        for (const x of [-3.6, 3.6]) {
          f.round(x, 1.1, TABLE, 0.26, 0.4, '#4a9c95');
          for (let i = 0; i < 6; i++) f.box(x + Math.cos(i * 1.05) * 0.17, 1.44 + (i % 2) * 0.1, TABLE + Math.sin(i * 1.05) * 0.17, 0.2, 0.2, 0.2, ['#d0714f', '#edc35a', '#e09aa0'][i % 3]!);
        }
      }),
      magic: part((f, stop) => {
        // One more bench, so that there really is a seat for everybody.
        f.box(-9, 0.5, 6.4, 2.6, 0.12, 0.7, '#4a9c95');
        f.box(-9, 1, 6.75, 2.6, 0.7, 0.1, '#4a9c95');
        for (const x of [-10.1, -7.9]) f.box(x, 0.24, 6.4, 0.12, 0.48, 0.6, '#47525f');
        stop(-10.2, 6.2, -7.8, 6.8, 2);
        const s = new Sign(3.4, 0.62, t.seat, { back: '#fbf4e6', max: 0.5, weight: 700 }, 130);
        s.rotation.y = Math.PI;
        s.position.set(-9, 1.72, 6.66);
        f.add(s);
      }),
      desk: part((f, stop) => {
        [['#d0714f', 0, 0, 1], ['#4a9c95', 1.1, 0.2, 0.8], ['#edc35a', 0.5, 0.9, 0.7], ['#a583b5', -0.8, 0.5, 0.6]].forEach(([c, x, z, s]) => {
          const [px, pz, size] = [9 + Number(x), 8.6 + Number(z) * 0.8, Number(s)];
          f.box(px, size / 2, pz, size, size, size, String(c));
          f.box(px, size / 2, pz, size + 0.03, size + 0.03, size * 0.16, '#fbf4e6');
          f.box(px, size / 2, pz, size * 0.16, size + 0.03, size + 0.03, '#fbf4e6');
        });
        stop(8.2, 8.4, 10.2, 9.4, 2);
      }),
      twister: part((f) => {
        // Strings of lanterns from the tree to the roofs around, and the guests.
        const [tx, ty, tz] = [0, 9.2, -6];
        for (let s = 0; s < 7; s++) {
          const a = -0.35 + (s / 6) * (Math.PI + 0.7);
          const [x, z] = [Math.cos(a) * 15, tz + Math.sin(a) * 15];
          f.box(x, 3, z, 0.18, 6, 0.18, '#8d6247');
          for (let i = 1; i < 9; i++) {
            const k = i / 9;
            const up = ty + (5.8 - ty) * k - Math.sin(k * Math.PI) * 1.5;
            const at = [tx + (x - tx) * k, tz + (z - tz) * k] as const;
            f.box(at[0], up + 0.3, at[1], 0.05, 0.3, 0.05, '#47525f');
            f.light(at[0], up, at[1], 0.38, 0.44, 0.38, ['#ffdf98', '#ffc7a0', '#fff0b8'][(i + s) % 3]!);
          }
        }
        f.add(this.guests());
      }),
    };
  }

  /** Twelve guests, in all colours. They move a little. */
  private guests(): Object3D {
    const g = new Group();
    const seats = [...CHAIRS.slice(0, 5).map((x) => [x, TABLE + 1.25, Math.PI] as const), ...CHAIRS.slice(1, 4).map((x) => [x, TABLE - 1.25, 0] as const)];
    const stand = [[-7.5, 4.4, 1.3], [6.4, 4.2, -1], [-6.6, 9, 2.2], [6.8, 9.4, -2.4]] as const;
    COLORS.forEach((color, c) => {
      const sitting = seats.filter((_, i) => i % 6 === c);
      const standing = stand.filter((_, i) => (i + 2) % 6 === c);
      const material = new MeshLambertMaterial({ vertexColors: true });
      const [a, b] = [new Swarm(sitting.map(() => '#fff'), material, fullShape(color, true)), new Swarm(standing.map(() => '#fff'), material, fullShape(color, false))];
      g.add(a.mesh, b.mesh);
      const put = (time: number) => {
        sitting.forEach(([x, z, yaw], i) => a.put(i, x, 0.36 + Math.abs(Math.sin(time * 1.6 + x)) * 0.05, z, SIZE, SIZE, SIZE, 0, yaw + Math.sin(time * 0.7 + x * 2) * 0.25));
        standing.forEach(([x, z, yaw], i) => b.put(i, x, Math.abs(Math.sin(time * 2.4 + x)) * 0.16, z, SIZE, SIZE, SIZE, 0, yaw + Math.sin(time * 0.6 + z) * 0.3));
      };
      put(0);
      this.game.everyFrame.add(() => {
        if (this.there.has('twister') && !this.game.lessMovement) put(this.game.time);
      });
    });
    return g;
  }

  show(id: string, instantly: boolean): void {
    const p = this.parts[id];
    if (!p || this.there.has(id)) return;
    this.there.add(id);
    for (const s of p.stops) s();
    p.frame.group.visible = true;
    this.game.stage.shadowsChanged();
    if (!instantly) void this.game.tween(0.9, (k) => p.frame.group.scale.set(1, Math.max(0.01, k), 1));
  }
}
/** Hair and a cap for Rosa, who drove the train. */
export function rosaLook(): Mesh[] {
  const part = (w: number, h: number, d: number, c: string, x: number, y: number, z: number) => {
    const m = box(w, h, d, c);
    m.position.set(x, y, z);
    return m;
  };
  return [
    part(1, 0.3, 1.06, '#f3efe8', 0, 1.24, -0.02), part(0.44, 0.4, 0.4, '#f3efe8', 0, 1.2, -0.66), part(0.16, 0.5, 0.9, '#f3efe8', -0.48, 1, -0.1), part(0.16, 0.5, 0.9, '#f3efe8', 0.48, 1, -0.1),
    part(0.86, 0.26, 0.86, '#26303a', 0, 1.5, 0), part(0.9, 0.06, 0.4, '#26303a', 0, 1.4, 0.56), part(0.24, 0.16, 0.04, '#edc35a', 0, 1.5, 0.45),
    part(0.3, 0.34, 0.03, '#edc35a', -0.22, 0.9, 0.555), part(0.3, 0.34, 0.03, '#edc35a', 0.22, 0.9, 0.555),
  ];
}
