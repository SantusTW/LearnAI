/** The knobs of a small AI on a board: for every knob a bar, to the right for a yes, to the left for a no. */
import { Group, type Mesh, type BoxGeometry, type MeshLambertMaterial } from 'three';
import type { Frame } from '../places/frame.ts';
import type { Game, Thing } from '../world/game.ts';
import { Sign } from '../world/signs.ts';
import { box } from './parts.ts';

const ROW = 1.05;

export class Bars<K extends string> {
  /** Where every knob is now, from -1 to 1. Also for the browser tests. */
  readonly at: Record<K, number>;
  private readonly rows: Record<K, { bar: Mesh<BoxGeometry, MeshLambertMaterial>; dial: Group; cloth: Sign; thing: Thing }>;
  private readonly half: number;
  /** What a click on a knob does, if anything. */
  private picked: ((k: K) => void) | null = null;

  /** `x`, `up`, `z` is the middle of the board. */
  constructor(game: Game, f: Frame, { x, up, z, w, covered, hint }: { x: number; up: number; z: number; w: number; covered?: string; hint?: string }, labels: Record<K, string>, signed = true) {
    const names = Object.keys(labels) as K[];
    const h = names.length * ROW + 0.4;
    f.box(x, up, z - 0.14, w + 0.3, h + 0.3, 0.2, '#47525f');
    f.box(x, up, z - 0.02, w, h, 0.06, '#26303a');
    const left = w * 0.42;
    this.half = (w - left - 1.5) / (signed ? 2 : 1);
    const zero = x - w / 2 + left + 1.2 + (signed ? this.half : 0);
    f.box(zero, up, z + 0.03, 0.05, h - 0.5, 0.02, '#8b95a1');
    this.at = Object.fromEntries(names.map((n) => [n, 0])) as Record<K, number>;
    this.rows = Object.fromEntries(names.map((n, i) => {
      const y = up + h / 2 - 0.2 - ROW * (i + 0.5);
      const label = new Sign(left, 0.6, labels[n], { color: '#fbf4e6', max: 0.56, weight: 600, align: 'left' }, 110);
      label.position.set(x - w / 2 + left / 2 + 0.1, y, z + 0.05);
      const dial = new Group();
      const wheel = box(0.62, 0.62, 0.14, '#cf9455');
      const mark = box(0.09, 0.3, 0.06, '#fbf4e6');
      mark.position.set(0, 0.16, 0.09);
      dial.add(wheel, mark);
      dial.position.set(x - w / 2 + left + 0.55, y, z + 0.1);
      const bar = box(1, 0.44, 0.1, '#4a9c95', 0.25);
      bar.position.set(zero, y, z + 0.06);
      const cloth = new Sign(w - left - 0.1, 0.72, covered ?? '', { back: '#8b95a1', color: '#26303a', max: 0.5, weight: 700 }, 100);
      cloth.position.set(x + left / 2 - 0.05, y, z + 0.2);
      cloth.visible = false;
      f.add(label, dial, bar, cloth);
      const thing: Thing = {
        name: n, box: f.area(x, y - ROW / 2 + 0.05, z, w, ROW - 0.1, 0.5), reach: 14,
        hint: () => (this.picked ? (hint ?? null) : null),
        use: () => {
          const done = this.picked;
          if (!done) return;
          this.picked = null;
          game.sound.button();
          done(n);
        },
      };
      game.things.add(thing);
      return [n, { bar, dial, cloth, thing, zero }];
    })) as unknown as typeof this.rows;
    for (const n of names) this.set(n, 0);
  }
  set(k: K, value: number): void {
    const v = Math.max(-1, Math.min(1, value));
    this.at[k] = v;
    const { bar, dial } = this.rows[k] as { bar: Mesh<BoxGeometry, MeshLambertMaterial>; dial: Group; zero?: number };
    const { zero } = this.rows[k] as unknown as { zero: number };
    const long = Math.max(0.05, Math.abs(v) * this.half);
    bar.scale.x = long;
    bar.position.x = zero + (Math.sign(v) * long) / 2;
    const c = v < 0 ? '#d0594a' : '#4fb39f';
    bar.material.color.set(c);
    bar.material.emissive.set(c);
    dial.rotation.z = -v * 2.2;
  }
  /** A cloth over a knob that the AI is not allowed to use. */
  cover(k: K, on: boolean): void {
    this.rows[k].cloth.visible = on;
  }
  /** Waits for a click on one of the knobs. */
  pick(): Promise<K> {
    return new Promise((ok) => (this.picked = ok));
  }
}
