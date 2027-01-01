/** The player's own helper: a little machine on wheels. What is built into it can be seen on it. */
import { Group, type Mesh, type MeshLambertMaterial } from 'three';
import type { Fix } from '../data/project.ts';
import type { Game } from '../world/game.ts';
import { box } from './parts.ts';

export class Helper {
  /** Its front looks along +z. */
  readonly group = new Group();
  readonly parts = new Set<Fix>();
  private readonly game: Game;
  private readonly body = new Group();
  private readonly wheels: Mesh[] = [];
  private readonly lamp: Mesh<never, MeshLambertMaterial>;
  private readonly seen: Record<Fix, Group>;
  private rolled = 0;

  constructor(game: Game, size = 1) {
    this.game = game;
    const { body, group } = this;
    const add = (to: Group, w: number, h: number, d: number, c: string, x: number, y: number, z: number, glow = 0) => {
      const m = box(w, h, d, c, glow);
      m.position.set(x, y, z);
      to.add(m);
      return m;
    };
    add(body, 1.3, 1, 1.5, '#f3e8d2', 0, 1, 0);
    add(body, 1.36, 0.2, 1.56, '#d0714f', 0, 0.62, 0);
    add(body, 1.06, 0.6, 0.08, '#26303a', 0, 1.14, 0.76);
    for (const x of [-0.24, 0.24]) add(body, 0.16, 0.22, 0.04, '#8dffb0', x, 1.2, 0.81, 0.8);
    add(body, 0.34, 0.06, 0.04, '#8dffb0', 0, 0.96, 0.81, 0.8);
    add(body, 0.08, 0.5, 0.08, '#55616f', 0.3, 1.7, -0.3);
    this.lamp = add(body, 0.24, 0.24, 0.24, '#8b95a1', 0.3, 2, -0.3, 0.2) as unknown as Mesh<never, MeshLambertMaterial>;
    for (const x of [-0.66, 0.66]) for (const z of [-0.48, 0.48]) this.wheels.push(add(group, 0.2, 0.5, 0.5, '#47525f', x, 0.25, z));
    const part = (build: (g: Group) => void) => {
      const g = new Group();
      build(g);
      g.visible = false;
      body.add(g);
      return g;
    };
    const rule = (c: string) => part((g) => {
      add(g, 0.7, 0.5, 0.05, '#fbf4e6', -0.2, 1.1, -0.79);
      for (const y of [1, 1.12, 1.24]) add(g, 0.5, 0.05, 0.02, c, -0.2, y, -0.83);
    });
    this.seen = {
      short: rule('#d0453a'),
      list: rule('#4a9c95'),
      // A page on its roof.
      page: part((g) => {
        add(g, 0.9, 0.06, 0.66, '#fbf4e6', -0.15, 1.54, 0.25);
        for (let i = 0; i < 4; i++) add(g, 0.66, 0.02, 0.05, '#9aa4b0', -0.15, 1.58, 0.05 + i * 0.13);
      }),
      // Something to look things up with, on its side.
      tool: part((g) => {
        add(g, 0.08, 0.66, 0.8, '#6c86b8', 0.7, 1.1, 0);
        for (let i = 0; i < 9; i++) add(g, 0.04, 0.13, 0.15, '#fbf4e6', 0.75, 0.92 + Math.floor(i / 3) * 0.18, -0.24 + (i % 3) * 0.24);
      }),
      // A big stamp for a person.
      human: part((g) => {
        add(g, 0.1, 0.5, 0.5, '#8d6247', -0.72, 0.96, 0.1);
        add(g, 0.16, 0.5, 0.16, '#d0453a', -0.76, 1.34, 0.1);
        add(g, 0.24, 0.16, 0.24, '#d0453a', -0.76, 1.62, 0.1);
      }),
      example: part((g) => {
        add(g, 0.05, 0.36, 0.05, '#8d6247', -0.4, 1.76, -0.4);
        add(g, 0.5, 0.32, 0.05, '#edc35a', -0.4, 2.02, -0.4);
      }),
      // It looks elegant now.
      tuning: part((g) => {
        for (const s of [-1, 1]) add(g, 0.26, 0.24, 0.1, '#9a3038', s * 0.17, 0.72, 0.84);
        add(g, 0.12, 0.14, 0.12, '#edc35a', 0, 0.72, 0.86);
      }),
    };
    group.add(body);
    group.scale.setScalar(size);
  }

  /** Builds something in, or takes it out again. */
  wear(has: ReadonlySet<Fix>): void {
    for (const [f, g] of Object.entries(this.seen) as [Fix, Group][]) {
      g.visible = has.has(f);
      if (g.visible) this.parts.add(f);
      else this.parts.delete(f);
    }
    this.game.stage.shadowsChanged();
  }
  /** Green, red, or nothing. */
  light(on: boolean | null): void {
    const c = on === null ? '#8b95a1' : on ? '#57d977' : '#e0483c';
    this.lamp.material.color.set(c);
    this.lamp.material.emissive.set(c);
    this.lamp.material.emissiveIntensity = on === null ? 0.2 : 0.9;
  }
  /** Its wheels turn. */
  roll(far: number): void {
    this.rolled += far * 3;
    for (const w of this.wheels) w.rotation.x = this.rolled;
    this.body.position.y = Math.abs(Math.sin(this.rolled * 0.6)) * 0.03;
  }
}
