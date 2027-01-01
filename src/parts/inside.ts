/** A window into the machine: everything that really happens while it writes one piece. */
import { DataTexture, Group, LinearFilter, Mesh, MeshBasicMaterial, NearestFilter, PlaneGeometry, SRGBColorSpace, Vector3 } from 'three';
import type { Look } from '../ai/brain.ts';
import { num, text } from '../text/lang.ts';
import type { Game } from '../world/game.ts';
import { Sign } from '../world/signs.ts';
import { box } from './parts.ts';
import { discard, lightCone, Tile, tileWidth } from './tools.ts';

const t = text.build.inside;
export const STAGES = ['chopper', 'places', 'spots', 'knobs', 'chances'] as const;
export type Stage = (typeof STAGES)[number];
export type Way = 'write' | 'careful' | 'wild';

const WIDE = 22;
const HIGH = 5.1;
/** Everything in the window is this much bigger than its numbers say. */
const ZOOM = 1.45;
const ROOM = WIDE / ZOOM;
const COLORS = ['#edc35a', '#8fc7c1', '#e9a58c', '#b9cf8f', '#c9b3d6', '#9fb7dd'];
const LIT = '#ffd766';
const GREY = '#77818c';
/** Where the row of pieces stands, and how high a pillar with a chance of 100 % is. */
const ROW = 0.45;
const TALL = 1.75;
const GROUND = -1.05;

/** Blue for low numbers, orange for high ones, bright in the middle or dark. */
function paint(values: readonly number[], across: number, middle: readonly [number, number, number], top: number): DataTexture {
  const cell = 8;
  const down = Math.ceil(values.length / across);
  const [w, h] = [across * cell, down * cell];
  const data = new Uint8Array(w * h * 4);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const v = Math.max(-1, Math.min(1, (values[(down - 1 - Math.floor(y / cell)) * across + Math.floor(x / cell)] ?? 0) / top));
    const edge = x % cell === 0 || y % cell === 0;
    const end = v > 0 ? [240, 150, 70] : [70, 130, 200];
    for (let c = 0; c < 3; c++) data[(y * w + x) * 4 + c] = edge ? 29 : middle[c]! + (end[c]! - middle[c]!) * Math.abs(v);
    data[(y * w + x) * 4 + 3] = 255;
  }
  const map = new DataTexture(data, w, h);
  map.colorSpace = SRGBColorSpace;
  map.magFilter = NearestFilter;
  map.minFilter = LinearFilter;
  map.needsUpdate = true;
  return map;
}
function plate(w: number, h: number, map: DataTexture): Mesh<PlaneGeometry, MeshBasicMaterial> {
  const m = new Mesh(new PlaneGeometry(w, h), new MeshBasicMaterial({ map }));
  m.rotation.y = -Math.PI / 2;
  return m;
}

export class Inside {
  private readonly game: Game;
  private readonly group = new Group();
  private readonly title: Sign;
  private show = new Group();
  /** What was shown last, for the tests. */
  last: Look | null = null;

  /** `at` is the middle of the window. It faces -x. */
  constructor(game: Game, at: Vector3) {
    this.game = game;
    const frame = box(0.2, HIGH + 0.3, WIDE + 0.3, '#cf9455');
    frame.position.x = 0.12;
    const glass = box(0.2, HIGH, WIDE, '#1d252d');
    glass.receiveShadow = false;
    this.show.scale.setScalar(ZOOM);
    this.title = new Sign(WIDE - 1, 0.62, t.dark, { color: '#f0c875', max: 0.72, weight: 600 }, 80);
    this.title.rotation.y = -Math.PI / 2;
    this.title.position.set(-0.9, HIGH / 2 - 0.8, 0);
    this.group.add(frame, glass, this.title, this.show);
    this.group.position.copy(at);
    game.stage.scene.add(this.group);
  }

  clear(words: string = t.idle): void {
    this.title.say(words);
    discard(this.show);
    this.show = new Group();
    this.show.scale.setScalar(ZOOM);
    this.group.add(this.show);
  }

  /**
   * Shows how one piece is made. `pace` is the number of seconds per stage.
   * `on` is told about every stage and can hold it until it has been explained.
   */
  async play(look: Look, way: Way, pace: number, on: (stage: Stage) => Promise<unknown> | void): Promise<void> {
    const { game } = this;
    this.last = look;
    this.clear('');
    const calm = pace > 0.5;
    const { show } = this;

    // The text, and a place for the new piece at its end.
    const words = [...look.seen.map((s) => s.piece), '?'];
    const sum = words.reduce((n, w) => n + tileWidth(w, 1), 0);
    const gap = 0.45;
    const size = Math.min(1, (ROOM - 1 - gap * (words.length - 1)) / sum);
    const tiles = words.map((w, i) => new Tile(w, size, i < look.seen.length ? COLORS[i % COLORS.length]! : '#55616f', tileWidth(w, 1) * size, { max: 0.64 }));
    const spots = (space: number) => {
      const all = tiles.reduce((n, x) => n + x.w, 0) + space * (tiles.length - 1);
      let z = -all / 2;
      return tiles.map((x) => {
        z += x.w + space;
        return z - space - x.w / 2;
      });
    };
    const [closed, open] = [spots(0.02), spots(gap)];
    const row = new Group();
    row.position.set(-0.35, ROW, 0);
    for (const x of tiles) row.add(x.group);
    show.add(row);
    const under: Group[] = [];
    const below = (i: number, ...what: Mesh[]) => {
      const g = new Group();
      g.position.set(-0.35, 0, open[i]!);
      for (const m of what) g.add(m);
      show.add(g);
      under.push(g);
    };
    const sweep = () => {
      for (const g of under.splice(0)) discard(g);
    };
    /** Waits for the explanation, but at least as long as the picture needs. */
    const stage = async (name: Stage, title: string, run: () => Promise<unknown>) => {
      this.title.say(title);
      const told = on(name);
      await run();
      await Promise.all([told, game.wait(pace * 0.6)]);
    };

    await stage('chopper', t.chopper, async () => {
      tiles.forEach((x, i) => x.group.position.set(0, 0, closed[i]!));
      if (calm) await game.tween(0.6, (k) => (row.position.z = -(1 - k) * ROOM * 0.5));
      if (calm) {
        const blade = box(0.3, 1.5, 0.1, '#e4eaee', 0.5);
        show.add(blade);
        for (let i = 0; i + 1 < look.seen.length; i++) {
          const z = (closed[i]! + tiles[i]!.w / 2 + closed[i + 1]! - tiles[i + 1]!.w / 2) / 2;
          await game.tween(0.16, (k) => blade.position.set(-0.7, ROW + 1.1 * (1 - k), z), (k) => k * k);
          game.sound.chop();
          await game.tween(0.12, (k) => (blade.position.y = ROW + 1.1 * k));
        }
        discard(blade);
      } else game.sound.chop();
      await game.tween(Math.min(0.4, pace), (k) => tiles.forEach((x, i) => (x.group.position.z = closed[i]! + (open[i]! - closed[i]!) * k)));
      look.seen.forEach((s, i) => {
        const number = new Sign(Math.max(1, tiles[i]!.w), 0.5, String(s.id), { color: '#f0c875', max: 0.85, weight: 700 }, 90);
        number.rotation.y = -Math.PI / 2;
        number.position.y = ROW - size / 2 - 0.42;
        below(i, number);
      });
    });

    await stage('places', t.places, async () => {
      sweep();
      look.seen.forEach((s, i) => {
        const colors = plate(1.1, 1.1, paint(s.place, 4, [245, 235, 215], 2));
        colors.position.y = -0.72;
        const some = new Sign(Math.max(2.1, tiles[i]!.w), 0.34, `${s.place.slice(0, 3).map((n) => num(n, 1).replace('-', '−')).join('  ')} …`, { color: '#fbf4e6', max: 0.8 }, 110);
        some.rotation.y = -Math.PI / 2;
        some.position.y = -1.5;
        below(i, colors, some);
      });
      for (let i = 0; i < under.length; i++) {
        game.sound.pillar(0.2 + i * 0.1, i * pace * 0.1);
        void game.tween(Math.min(0.4, pace), (k) => under[i]?.scale.set(1, Math.max(0.02, k), 1));
      }
    });

    await stage('spots', t.spots, async () => {
      sweep();
      const lamp = box(0.45, 0.45, 0.45, LIT, 0.9);
      const from = new Vector3(-0.4, -1.35, open.at(-1)!);
      lamp.position.copy(from);
      const beams = new Group();
      beams.add(lamp);
      show.add(beams);
      under.push(beams);
      for (const [i, s] of look.seen.entries()) {
        const x = tiles[i]!;
        beams.add(lightCone(from, new Vector3(-0.4, ROW - size / 2, open[i]!), Math.min(1, x.w * 0.42) * (0.3 + 0.7 * s.weight), s.weight, LIT));
        x.paint(s.weight > 0.66 ? LIT : s.weight > 0.3 ? '#c9b069' : GREY, 0.55 * s.weight);
        if (calm) {
          game.sound.lamp();
          await game.wait(0.22);
        }
      }
      if (!calm) game.sound.lamp();
    });

    await stage('knobs', t.knobs, async () => {
      sweep();
      const cells = plate(13, 1.62, paint(look.cells, 32, [40, 50, 60], 1));
      cells.position.set(-0.3, -0.8, 0);
      const g = new Group();
      g.add(cells);
      show.add(g);
      under.push(g);
      game.sound.rumble(0.35);
      // They light up from left to right.
      const steps = calm ? 12 : 3;
      for (let n = 1; n <= steps; n++) {
        cells.material.map!.dispose();
        cells.material.map = paint(look.cells.map((v, i) => ((i % 32) / 32 < n / steps ? v : 0)), 32, [40, 50, 60], 1);
        await game.wait(Math.min(0.9, pace * 0.5) / steps);
      }
    });

    let picked!: Tile;
    await stage('chances', t[way], async () => {
      sweep();
      // The text makes room for the pillars.
      const up = game.tween(Math.min(0.4, pace), (k) => {
        row.scale.setScalar(1 - 0.5 * k);
        row.position.y = ROW + 0.25 * k;
      });
      const step = 2.95;
      const pillars = look.chances.map((c, i) => {
        const g = new Group();
        const z = (i - (look.chances.length - 1) / 2) * step;
        g.position.set(-0.4, GROUND, z);
        const bar = box(0.4, 1, 1.5, '#8b95a1', 0.15);
        const label = new Sign(step - 0.15, 0.56, `${c.piece || t.end}  ${percent(c.chance)}`, { color: '#fbf4e6', max: 0.78, weight: 600 }, 100);
        label.rotation.y = -Math.PI / 2;
        label.position.set(-0.1, -0.36, 0);
        g.add(bar, label);
        show.add(g);
        return { g, bar, z, high: 0.05 + TALL * c.chance };
      });
      game.sound.pillar(0.5, 0);
      await Promise.all([up, game.tween(Math.min(0.6, pace), (k) => pillars.forEach((p) => {
        p.bar.scale.y = Math.max(0.01, p.high * k);
        p.bar.position.y = (p.high * k) / 2;
      }))]);
      // A little marker hops over the pillars and stops on one: that is the chance.
      const marker = box(0.34, 0.34, 0.34, '#d0714f', 0.5);
      show.add(marker);
      const goal = look.chances.findIndex((c) => c.picked);
      const hops = calm ? [0, 2, 1, 3, goal] : [goal ? 0 : 1, goal];
      let at = pillars[0]!;
      for (const h of hops) {
        const to = pillars[Math.min(h, pillars.length - 1)]!;
        await game.tween(calm ? 0.24 : 0.14, (k) => marker.position.set(-0.45, GROUND + 0.2 + at.high + (to.high - at.high) * k + Math.sin(k * Math.PI) * 0.35, at.z + (to.z - at.z) * k), (k) => k);
        game.sound.tick(0.6);
        at = to;
      }
      at.bar.material.color.set(LIT);
      at.bar.material.emissive.set(LIT);
      at.bar.material.emissiveIntensity = 0.5;
      // The new word goes to the end of the text.
      const word = look.chances[goal]!.piece || t.end;
      picked = new Tile(word, size * 0.9, LIT, tileWidth(word, 1) * size * 0.9, { max: 0.64 });
      picked.paint(LIT, 0.4);
      show.add(picked.group);
      const from = marker.position.clone();
      const to = new Vector3(-0.5, ROW + 0.25, open.at(-1)! * 0.5 + picked.w * 0.25);
      marker.visible = false;
      tiles.at(-1)!.group.visible = false;
      await game.tween(calm ? 0.6 : Math.min(0.3, pace), (k) => {
        picked.group.position.lerpVectors(from, to, k);
        picked.group.scale.setScalar(1 - 0.45 * k);
      });
    });
  }
}
const percent = (p: number) => (p < 0.005 ? '< 1 %' : p > 0.995 ? '> 99 %' : `${Math.round(p * 100)} %`);
