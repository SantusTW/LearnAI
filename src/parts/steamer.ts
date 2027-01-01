/** Rosa's old steamer. Every finished place makes it a little more ready for the trip. */
import { type Group, MeshLambertMaterial } from 'three';
import { Frame, type Plot } from '../places/frame.ts';
import { text } from '../text/lang.ts';
import { Swarm } from '../world/boxes.ts';
import type { Game } from '../world/game.ts';
import { LOW } from '../world/land.ts';
import { Sign } from '../world/signs.ts';

const t = text.three.steamer;
/** Middle of the ship, seen from the quay, and how high its deck is. */
export const SHIP: Plot = { x: 58, z: 24.2, yaw: 0 };
export const DECK = 1.7;
const LONG = 24;
/** Where the crate has to stand: on the red mark. Seen from the middle of the ship. */
export const CRATE = { x: -3.4, z: 2.1 } as const;
function railing(f: Frame, z: number, from: number, to: number): void {
  const posts = Math.round((to - from) / 1.5);
  for (let i = 0; i <= posts; i++) f.box(from + ((to - from) * i) / posts, DECK + 0.45, z, 0.08, 0.8, 0.08, '#fbf4e6');
  f.box((from + to) / 2, DECK + 0.86, z, to - from + 0.1, 0.08, 0.1, '#fbf4e6');
}

export class Steamer {
  readonly body: Group;
  /** What is ready already, also for the browser tests. */
  readonly there = new Set<string>();
  private readonly game: Game;
  private readonly parts: Record<string, Frame>;
  private readonly smoke: Swarm;
  private steam = 0;
  private time = 0;
  /** How far it has sailed. */
  private gone = 0;

  constructor(game: Game) {
    this.game = game;
    const hull = new Frame(game, SHIP, LOW);
    this.body = hull.group;
    this.hull(hull);
    hull.place();
    const part = (build: (f: Frame) => void): Frame => {
      const f = new Frame(game, { x: 0, z: 0, yaw: 0 }, 0);
      build(f);
      f.place();
      f.group.removeFromParent();
      f.group.position.set(0, 0, 0);
      f.group.visible = false;
      this.body.add(f.group);
      return f;
    };
    this.parts = {
      // A weather flag on the mast.
      lookout: part((f) => {
        for (let i = 0; i < 3; i++) f.box(9.5 + i * 0.5, 8.1 + Math.sin(i) * 0.08, 0, 0.52, 0.9, 0.06, i % 2 ? '#fbf4e6' : '#4a9c95');
      }),
      // The crate on its red mark stays where the crane has put it.
      crane: part((f) => {
        f.box(CRATE.x, DECK + 0.56, CRATE.z, 1, 1, 1, '#c9a06a');
        for (const up of [0.2, 0.92]) f.box(CRATE.x, DECK + up, CRATE.z, 1.05, 0.14, 1.05, '#8a5f34');
        railing(f, 2.8, -10.6, -0.3);
      }),
      cargo: part((f) => {
        for (let i = 0; i < 5; i++) f.box(-10.4 + (i % 3) * 0.7, DECK + 0.28 + Math.floor(i / 3) * 0.5, 2 + (i % 2) * 0.2, 0.66, 0.5, 0.9, '#47525f', [0, i * 0.4, 0]);
      }),
      // Strings of lamps from bow to mast to stern.
      plug: part((f) => {
        for (let i = 1; i < 20; i++) {
          const k = i / 20;
          const x = -11 + k * 22;
          const up = 8.6 - Math.abs(k - 0.5) * 5.4 - Math.sin((k * 2 % 1) * Math.PI) * 0.7;
          f.light(x, up, 0, 0.26, 0.3, 0.26, ['#ffdf98', '#ffc7a0', '#fff0b8'][i % 3]!);
        }
      }),
      archive: part((f) => {
        f.box(4.2, DECK + 3.4, 1.98, 1.5, 0.9, 0.06, '#f3e3bd');
        f.box(4.2, DECK + 3.4, 2.02, 1, 0.08, 0.04, '#4e9fb0', [0, 0, 0.3]);
      }),
      bottle: part((f) => {
        // The key is safe now: it hangs in a little box with a lock.
        f.box(1.5, DECK + 1.5, 2.02, 0.6, 0.7, 0.14, '#55616f');
        f.box(1.5, DECK + 1.45, 2.1, 0.2, 0.24, 0.06, '#edc35a');
      }),
      stamp: part((f) => {
        for (const x of [-7.6, -5.8]) {
          f.box(x, DECK + 0.5, -1.6, 1.4, 0.1, 0.6, '#3d8a84');
          f.box(x, DECK + 0.9, -1.9, 1.4, 0.6, 0.08, '#3d8a84');
        }
        for (const [x, c] of [[-7.9, '#edc35a'], [-7.3, '#a583b5'], [-5.8, '#8aa95c']] as const) {
          f.box(x, DECK + 0.95, -1.5, 0.5, 0.7, 0.42, c);
          f.box(x, DECK + 1.5, -1.5, 0.42, 0.4, 0.4, '#d99f5e');
        }
      }),
    };
    this.smoke = new Swarm(Array.from({ length: 12 }, () => '#f4f1ea'), new MeshLambertMaterial({ transparent: true, opacity: 0.75, emissive: '#9a9a98', emissiveIntensity: 0.3 }));
    this.body.add(this.smoke.mesh);
    game.everyFrame.add((dt) => this.update(dt));
  }

  private hull(f: Frame): void {
    f.box(0, -0.9, 0, LONG - 3, 3.2, 5.4, '#9a3038');
    f.box(0, 0.9, 0, LONG - 2, 1.4, 6, '#26303a');
    f.box(0, DECK - 0.08, 0, LONG - 2, 0.16, 5.6, '#c99a63');
    // The bow points to the east.
    for (const [i, w] of [4.6, 3.2, 1.7].entries()) {
      f.box(LONG / 2 - 0.6 + i * 0.9, 0.9, 0, 0.94, 1.4 + i * 0.16, w, '#26303a');
      f.box(LONG / 2 - 0.6 + i * 0.9, -0.9, 0, 0.9, 3.2, w - 0.5, '#9a3038');
      f.box(LONG / 2 - 0.6 + i * 0.9, DECK + 0.02 + i * 0.08, 0, 0.94, 0.14, w - 0.3, '#c99a63');
    }
    f.box(-LONG / 2 + 0.6, 0.9, 0, 0.9, 1.4, 4.8, '#26303a');
    f.box(-LONG / 2 + 0.6, -0.9, 0, 0.9, 3.2, 4.2, '#9a3038');
    f.box(0, 1.5, 3.02, LONG - 2, 0.16, 0.06, '#edc35a');
    // A railing, open where the crate comes in.
    railing(f, -2.8, -10.6, 10.6);
    railing(f, 2.8, -0.3, 10.6);
    f.box(CRATE.x, DECK + 0.03, CRATE.z, 1.3, 0.06, 1.3, '#d0453a');
    // Cabin, bridge and chimney.
    f.box(4, DECK + 1.3, 0, 8, 2.6, 3.9, '#fbf4e6');
    f.box(4, DECK + 2.7, 0, 8.6, 0.2, 4.4, '#3d6f86');
    f.box(5.6, DECK + 3.8, 0, 3.6, 2, 3.2, '#fbf4e6');
    f.box(5.6, DECK + 4.9, 0, 4.2, 0.2, 3.8, '#3d6f86');
    for (const x of [1.2, 3, 4.8, 6.6]) {
      f.round(x, DECK + 1.5, 1.98, 0.8, 0.1, '#edc35a', [Math.PI / 2, 0, 0]);
      f.light(x, DECK + 1.5, 2.02, 0.46, 0.46, 0.08);
    }
    f.light(5.6, DECK + 4, 1.62, 2.8, 0.9, 0.08, '#d9eef0');
    f.round(0.6, DECK + 4.2, 0, 1.7, 5, '#d0714f');
    f.round(0.6, DECK + 6, 0, 1.76, 0.9, '#26303a');
    f.box(9.5, 5.3, 0, 0.2, 7.4, 0.2, '#8a5f34');
    f.box(-9.6, 4.2, 0, 0.18, 5.2, 0.18, '#8a5f34');
    const name = new Sign(4.4, 0.7, t.name, { color: '#fbf4e6', max: 0.8, weight: 700 }, 110);
    name.position.set(8.2, 0.85, 3.04);
    f.add(name);
  }

  /** A point on the deck in the world. */
  at(x: number, up: number, z: number): [number, number, number] {
    return [SHIP.x + x + this.gone, LOW + DECK + up, SHIP.z + z];
  }
  show(id: string, instantly: boolean): void {
    const p = this.parts[id];
    if (id === 'cargo') this.steam = 1;
    if (!p || this.there.has(id)) return;
    this.there.add(id);
    p.group.visible = true;
    this.game.stage.shadowsChanged();
    if (!instantly) void this.game.tween(0.9, (k) => p.group.scale.set(1, Math.max(0.01, k), 1));
  }
  /** Out to sea, with everybody who stands on the deck. */
  async sail(crew: readonly Group[]): Promise<void> {
    const { body, game } = this;
    const from = [body, ...crew].map((g) => g.position.clone());
    this.steam = 2;
    await game.tween(16, (k) => {
      this.gone = k * k * 62;
      const out = k * k * k * 16;
      [body, ...crew].forEach((g, i) => {
        g.position.x = from[i]!.x + this.gone;
        g.position.z = from[i]!.z - out;
      });
    }, (k) => k);
  }

  private update(dt: number): void {
    const { game } = this;
    if (!game.lessMovement) this.time += dt;
    this.body.rotation.x = Math.sin(this.time * 0.6) * 0.006;
    for (let i = 0; i < 12; i++) {
      const k = (this.time * 0.16 + i / 12) % 1;
      const size = this.steam ? (0.4 + k * 1.5) * Math.sin(k * Math.PI) * (this.steam > 1 ? 1.35 : 1) : 0;
      this.smoke.put(i, 0.6 - k * k * 5, DECK + 7 + k * 6, k * 1.4, size, size * 0.8, size, 0, i, 0);
    }
  }
}
