/**
 * The machine hall around the rooms of chapter 1: a glass roof on copper ribs, gears, a circuit
 * board far below, and the river of words, which flows past the rooms in the order in which a
 * real AI works. Nothing here can be touched, and everything repeated is drawn at once.
 */
import {
  BoxGeometry, BufferAttribute, type BufferGeometry, CanvasTexture, CatmullRomCurve3, Color, CylinderGeometry, InstancedBufferAttribute, InstancedMesh, Matrix4,
  Mesh, MeshBasicMaterial, MeshLambertMaterial, PlaneGeometry, Quaternion, RepeatWrapping, type Scene, SRGBColorSpace, TubeGeometry, Vector3,
} from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { makeRng } from '../ai/rng.ts';
import { riverWords } from '../data/river.ts';
import { Boxes } from './boxes.ts';
import { MID } from './land.ts';

/** The hall from one end to the other, in steps of one bay. Both ends are lost in the haze. */
const X0 = -110;
const BAY = 36;
const BAYS = 21;
const X1 = X0 + BAY * BAYS;
/** From the middle to the walls. */
const WIDE = 92;
const GROUND = -22;
/** Where the walls end and the roof begins, and how much higher it gets. */
const EAVES = 58;
const RISE = 40;

const COPPER = '#c98a4b';
const DARK = '#a86f38';
const CREAM = '#ecdcc0';
const TEAL = '#4a9c95';
const SLATE = '#55616f';
const GOLD = '#edc35a';

/** Where a word gets cut, and where its pieces get their place: at the chopper and at the word city. */
const CUT = 186;
const PLACED = 212;
const HOUSES = ['#d97b5a', '#4e9fb0', '#e6b657', '#8aa95c', '#a583b5', '#e09aa0', '#6c86b8'];

export interface Span {
  from: number;
  to: number;
  floor: number;
}

export class Hall {
  private readonly moving: ((dt: number, time: number) => void)[] = [];
  /** Things that shine by themselves, and how they look by day. */
  private readonly lights: { material: MeshBasicMaterial; day: Color }[] = [];
  private readonly scene: Scene;
  private time = 0;
  /** People who want less movement get a hall that stands still. */
  private readonly still: boolean;

  constructor(scene: Scene, still: boolean) {
    this.scene = scene;
    this.still = still;
    this.walls();
    this.roof();
    this.board();
    this.gears();
    this.river();
  }

  update(dt: number, dusk: number): void {
    for (const { material, day } of this.lights) material.color.copy(day).multiplyScalar(1 - 0.72 * dusk);
    const step = this.still ? 0 : dt;
    this.time += step;
    for (const m of this.moving) m(step, this.time);
  }

  /** A material for lamps. It gets dark when a room wants dusk. */
  glowing(color = '#ffffff'): MeshBasicMaterial {
    const material = new MeshBasicMaterial({ color });
    this.lights.push({ material, day: new Color(color) });
    return material;
  }

  // --- the building ----------------------------------------------------------------

  private walls(): void {
    const solid = new Boxes();
    const panes = new Boxes();
    for (const side of [-1, 1]) {
      const at = (deep: number) => MID + side * (WIDE - deep);
      const long = X1 - X0;
      const mid = (X0 + X1) / 2;
      solid.add(mid, (EAVES + GROUND) / 2, at(-1), long, EAVES - GROUND, 1, CREAM);
      solid.add(mid, GROUND + 17, at(0), long, 34, 1.4, TEAL);
      for (const [y, h, d, c] of [[12.6, 1.6, 2.4, COPPER], [EAVES - 1, 3, 3, COPPER], [1, 1, 2.6, GOLD], [-9, 2, 3, COPPER], [-13, 2, 3, DARK]] as const) solid.add(mid, y, at(0), long, h, d, c);
      for (let b = 0; b < BAYS; b++) {
        const x = X0 + b * BAY;
        solid.add(x, (EAVES + GROUND) / 2, at(1), 4, EAVES - GROUND, 4, COPPER);
        solid.add(x, 15, at(1.6), 6, 5, 6, DARK);
        solid.add(x, EAVES - 3, at(1.6), 6, 5, 6, DARK);
        // A tall window between two pillars, stepped at the top like an arch made of blocks.
        for (const [w, y0, y1] of [[20, 20, 44], [15, 44, 48], [8, 48, 51]] as const) {
          solid.add(x + BAY / 2, (y0 + y1) / 2 + 0.6, at(-0.2), w + 2.4, y1 - y0 + 1.2, 1.2, DARK);
          panes.add(x + BAY / 2, (y0 + y1) / 2, at(0.5), w, y1 - y0, 0.4, '#fff3d6');
        }
        for (const dx of [-5, 0, 5]) solid.add(x + BAY / 2 + dx, 34, at(0.9), 0.7, dx ? 28 : 34, 0.7, COPPER);
        for (const y of [28, 36, 44]) solid.add(x + BAY / 2, y, at(0.9), 20, 0.7, 0.7, COPPER);
      }
    }
    this.scene.add(solid.build(), panes.build(this.glowing()));
  }

  private roof(): void {
    const ribs = new Boxes();
    const lamps = new Boxes();
    const edge = (i: number, n: number) => {
      const a = Math.PI * (i / n);
      return [MID - Math.cos(a) * WIDE, EAVES + Math.sin(a) * RISE] as const;
    };
    const PARTS = 14;
    for (let b = 0; b <= BAYS * 2; b++) {
      const x = X0 + (b * BAY) / 2;
      const thick = b % 2 ? 0.9 : 2.6;
      for (let i = 0; i < PARTS; i++) {
        const [z0, y0] = edge(i, PARTS);
        const [z1, y1] = edge(i + 1, PARTS);
        ribs.add(x, (y0 + y1) / 2, (z0 + z1) / 2, thick, thick, Math.hypot(z1 - z0, y1 - y0) + thick * 0.4, b % 2 ? DARK : COPPER, [-Math.atan2(y1 - y0, z1 - z0), 0, 0]);
      }
      if (b % 2) continue;
      for (const z of [MID - 34, MID + 34]) {
        const top = EAVES + RISE * Math.sqrt(1 - ((z - MID) / WIDE) ** 2);
        ribs.add(x, (top + 57) / 2, z, 0.3, top - 57, 0.3, DARK);
        ribs.add(x, 56.5, z, 5, 1, 5, COPPER);
        lamps.add(x, 54.6, z, 3.6, 3, 3.6, '#ffe2a0');
      }
    }
    for (let i = 1; i < PARTS; i++) {
      const [z, y] = edge(i, PARTS);
      ribs.add((X0 + X1) / 2, y, z, X1 - X0, 0.8, 0.8, DARK);
    }
    this.scene.add(ribs.build(), lamps.build(this.glowing()));
  }

  // --- far below -------------------------------------------------------------------

  /** A circuit board, because that is where a real AI does its calculations. */
  private board(): void {
    const rng = makeRng(77);
    const solid = new Boxes();
    const tracks = new Boxes();
    const pulses: { path: [number, number][]; length: number; at: number; speed: number }[] = [];
    solid.add((X0 + X1) / 2, GROUND - 1, MID, X1 - X0, 2, WIDE * 2, '#33695f');

    for (let n = 0; n < 11; n++) {
      // Three tracks side by side that turn together, always at right angles.
      let x = X0;
      let z = MID - WIDE + 12 + n * 16 + rng() * 4;
      const turns: [number, number][] = [[x, z]];
      while (x < X1) {
        x = Math.min(X1, x + 30 + rng() * 60);
        turns.push([x, z]);
        const jog = (rng() < 0.5 ? -1 : 1) * 6;
        if (x < X1 && Math.abs(z + jog - MID) < WIDE - 8) turns.push([x, (z += jog)]);
      }
      for (const lane of [-2.2, 0, 2.2]) {
        const path = turns.map(([a, b], i): [number, number] => {
          const before = turns[i - 1] ?? turns[i]!;
          const after = turns[i + 1] ?? turns[i]!;
          const up = Math.sign(after[1] - before[1]);
          return [a - lane * up, b + lane];
        });
        let length = 0;
        for (let i = 1; i < path.length; i++) {
          const [ax, az] = path[i - 1]!;
          const [bx, bz] = path[i]!;
          length += Math.abs(bx - ax) + Math.abs(bz - az);
          tracks.add((ax + bx) / 2, GROUND + 0.15, (az + bz) / 2, Math.abs(bx - ax) + 0.9, 0.3, Math.abs(bz - az) + 0.9, '#e0a058');
        }
        for (let i = 0; i < 6; i++) pulses.push({ path, length, at: rng() * length, speed: 16 + rng() * 14 });
      }
    }

    // Chips with golden legs, and tall cans like those on a real board.
    for (let i = 0; i < 46; i++) {
      const x = X0 + 20 + rng() * (X1 - X0 - 40);
      const z = MID + (rng() < 0.5 ? -1 : 1) * (16 + rng() * 62);
      const w = 10 + Math.floor(rng() * 4) * 3;
      const d = 9 + Math.floor(rng() * 3) * 3;
      const h = 3 + rng() * 4;
      solid.add(x, GROUND + 1 + h / 2, z, w, h, d, '#3b4653');
      solid.add(x, GROUND + 1.1 + h, z, w - 3, 0.3, d - 3, SLATE);
      solid.add(x - w / 2 + 2.2, GROUND + 1.4 + h, z - d / 2 + 2.2, 1, 0.3, 1, GOLD);
      for (let l = -w / 2 + 1; l < w / 2; l += 1.8) for (const s of [-1, 1]) solid.add(x + l, GROUND + 0.9, z + s * (d / 2 + 0.7), 0.7, 1.4, 1.6, GOLD);
    }
    const cans = new Boxes();
    for (let i = 0; i < 58; i++) {
      const near = rng() < 0.4;
      const x = X0 + 10 + rng() * (X1 - X0 - 20);
      const z = MID + (rng() < 0.5 ? -1 : 1) * (near ? 34 + rng() * 8 : 54 + rng() * 26);
      const r = near ? 2 + rng() * 2 : 3.5 + rng() * 4;
      const h = near ? 10 + rng() * 16 : 24 + rng() * 32;
      const c = [TEAL, COPPER, '#7d8fa3', '#d0714f'][Math.floor(rng() * 4)]!;
      cans.add(x, GROUND + h / 2, z, r, h, r, c);
      cans.add(x, GROUND + h + 0.2, z, r * 0.86, 0.5, r * 0.86, CREAM);
      cans.add(x, GROUND + h * 0.8, z, r * 1.03, h * 0.08, r * 1.03, CREAM);
      cans.add(x, GROUND + 0.8, z, r * 1.12, 1.6, r * 1.12, '#3b4653');
    }
    this.scene.add(solid.build(), tracks.build(this.glowing('#ffe3bd')), cans.build(undefined, new CylinderGeometry(1, 1, 1, 12)));

    const dots = new InstancedMesh(new BoxGeometry(2.6, 0.5, 1.1), this.glowing('#fff6d8'), pulses.length);
    dots.frustumCulled = false;
    const m = new Matrix4();
    this.moving.push((dt) => {
      pulses.forEach((p, i) => {
        p.at = (p.at + dt * p.speed) % p.length;
        let rest = p.at;
        for (let k = 1; k < p.path.length; k++) {
          const [ax, az] = p.path[k - 1]!;
          const [bx, bz] = p.path[k]!;
          const far = Math.abs(bx - ax) + Math.abs(bz - az);
          if (rest > far) {
            rest -= far;
            continue;
          }
          m.setPosition(ax + ((bx - ax) * rest) / (far || 1), GROUND + 0.45, az + ((bz - az) * rest) / (far || 1));
          break;
        }
        dots.setMatrixAt(i, m);
      });
      dots.instanceMatrix.needsUpdate = true;
    });
    this.scene.add(dots);
  }

  // --- gears -----------------------------------------------------------------------

  private gears(): void {
    /** Size of one tooth. Gears only fit together if all teeth have the same size. */
    const TOOTH = 2.5;
    const SIZES = [12, 20, 28] as const;
    const material = new MeshLambertMaterial({ vertexColors: true });
    const spots: { teeth: (typeof SIZES)[number]; x: number; y: number; z: number; turn: number; start: number; color: string }[] = [];
    const radius = (teeth: number) => (teeth * TOOTH) / 2;
    /** One big gear turns the others. Each next one sits at an angle to the one before it. */
    const train = (x: number, y: number, z: number, first: (typeof SIZES)[number], rest: readonly (readonly [(typeof SIZES)[number], number, string])[], color: string) => {
      let last = { teeth: first, x, y, z, turn: 0.9 / first, start: 0, color };
      spots.push(last);
      for (const [teeth, angle, paint] of rest) {
        const far = radius(last.teeth) + radius(teeth);
        // Where they touch, a tooth of one has to meet a gap of the other.
        const a = (last.start - angle) * last.teeth;
        const next = { teeth, x: last.x + Math.cos(angle) * far, y: last.y + Math.sin(angle) * far, z, turn: (-last.turn * last.teeth) / teeth, start: angle + Math.PI + (Math.PI - a) / teeth, color: paint };
        spots.push(next);
        last = next;
      }
    };
    for (let i = 0; i < 6; i++) {
      const x = -52 + i * 118;
      // Every second group stands further in front, so that neighbours do not run into each other.
      const away = 79 - (i % 2) * 10;
      train(x, 30, MID - away, 28, [[12, 0.5, TEAL], [20, -0.35, GOLD]], COPPER);
      train(x + 62, 38, MID + away, 20, [[12, -0.6, COPPER], [28, 0.15, TEAL]], '#d0714f');
    }

    const posts = new Boxes();
    for (const s of spots) {
      const back = s.z < MID ? -4 : 4;
      posts.add(s.x, (s.y + GROUND) / 2, s.z + back, 4, s.y - GROUND, 3, SLATE);
      posts.add(s.x, s.y, s.z + back / 2, 2.2, 2.2, 7, GOLD);
    }
    this.scene.add(posts.build());

    for (const teeth of SIZES) {
      const these = spots.filter((s) => s.teeth === teeth);
      const mesh = new InstancedMesh(gear(teeth, TOOTH), material, these.length);
      mesh.frustumCulled = false;
      these.forEach((s, i) => mesh.setColorAt(i, new Color(s.color)));
      const m = new Matrix4();
      this.moving.push((_, time) => {
        these.forEach((s, i) => mesh.setMatrixAt(i, m.makeRotationZ(s.start + s.turn * time).setPosition(s.x, s.y, s.z)));
        mesh.instanceMatrix.needsUpdate = true;
      });
      this.scene.add(mesh);
    }
  }

  // --- the river of words ----------------------------------------------------------

  private river(): void {
    const Z = 1;
    const Y = 31;
    const TALL = 2.4;
    const channel = new Boxes();
    const long = X1 - X0;
    const mid = (X0 + X1) / 2;
    channel.add(mid, Y - 1, Z, long, 0.8, 5.6, COPPER);
    for (const s of [-1, 1]) channel.add(mid, Y - 0.75, Z + s * 2.9, long, 1.1, 0.5, DARK);
    for (let b = 0; b < BAYS; b++) {
      channel.add(X0 + b * BAY + 9, (Y + GROUND) / 2 - 1, Z, 2.4, Y - GROUND - 1, 3.4, COPPER);
      channel.add(X0 + b * BAY + 9, Y - 2, Z, 6, 1.6, 4.6, DARK);
    }
    this.scene.add(channel.build());

    const water = new Mesh(new PlaneGeometry(long, 5.2).rotateX(-Math.PI / 2), new MeshLambertMaterial({ map: ripples(long / 18), emissive: '#4f9f9a', emissiveIntensity: 0.25 }));
    water.position.set(mid, Y - 0.15, Z);
    this.scene.add(water);

    // Every piece is a tile of its own. Until the cut, the tiles of one word stand side by side.
    const { texture, size } = writePieces([...new Set(riverWords().flat())]);
    const scale = TALL * 0.0118;
    const tiles: { text: string; word: number; part: number; parts: number; w: number; before: number; color: Color }[] = [];
    const words: { at: number; w: number }[] = [];
    const rng = makeRng(5);
    let at = 0;
    while (at < long) {
      for (const pieces of riverWords()) {
        const widths = pieces.map((p) => size.get(p)!.w * scale);
        const w = widths.reduce((a, b) => a + b, 0);
        let before = 0;
        pieces.forEach((p, part) => {
          tiles.push({ text: p, word: words.length, part, parts: pieces.length, w: widths[part]!, before, color: new Color(HOUSES[Math.floor(rng() * HOUSES.length)]!) });
          before += widths[part]!;
        });
        words.push({ at, w });
        at += w + pieces.length * 1.7 + 2.2;
      }
      at += 9;
    }
    const loop = at;
    const body = new InstancedMesh(new BoxGeometry(1, 1, 0.7), new MeshLambertMaterial(), tiles.length);
    const face = new PlaneGeometry(1, 1);
    const where = new Float32Array(tiles.length * 4);
    tiles.forEach(({ text }, i) => where.set(size.get(text)!.uv, i * 4));
    face.setAttribute('where', new InstancedBufferAttribute(where, 4));
    const ink = new MeshBasicMaterial({ map: texture, transparent: true, color: '#26303a' });
    ink.onBeforeCompile = (s) => {
      s.vertexShader = 'attribute vec4 where;\n' + s.vertexShader.replace('#include <uv_vertex>', '#include <uv_vertex>\nvMapUv = where.xy + uv * where.zw;');
    };
    const letters = new InstancedMesh(face, ink, tiles.length);
    body.frustumCulled = letters.frustumCulled = false;
    const m = new Matrix4();
    const q = new Quaternion();
    const pos = new Vector3();
    const grow = new Vector3();
    const plain = new Color('#fbf4e6');
    const c = new Color();
    this.moving.push((dt, time) => {
      water.material.map!.offset.x -= dt * 0.14;
      tiles.forEach((t, i) => {
        const word = words[t.word]!;
        const left = X0 + ((word.at + time * 2.4) % loop);
        const cut = near(left, CUT, 5);
        // In the cut state every tile has an edge on both sides and a gap to the next one.
        const pad = 0.5;
        const first = t.part === 0 ? 1 : cut;
        const last = t.part === t.parts - 1 ? 1 : cut;
        const x0 = left + t.before - pad * first + cut * t.part * 1.7;
        const w = t.w + pad * (first + last);
        const y = Y + TALL / 2 + 0.05 + Math.sin(time * 1.1 + left * 0.35 + t.part * cut) * 0.14;
        // The first ones flow out of the haze, the last ones back into it.
        pos.set(x0 + w / 2, y, Z);
        body.setMatrixAt(i, m.compose(pos, q, grow.set(w, TALL, 1)));
        pos.set(left + t.before + cut * t.part * 1.7 + t.w / 2, y, Z + 0.38);
        letters.setMatrixAt(i, m.compose(pos, q, grow.set(t.w, TALL, 1)));
        body.setColorAt(i, c.copy(plain).lerp(t.color, near(left, PLACED, 8) * 0.75));
      });
      body.instanceMatrix.needsUpdate = true;
      letters.instanceMatrix.needsUpdate = true;
      body.instanceColor!.needsUpdate = true;
    });
    this.scene.add(body, letters);
  }

  // --- cables ----------------------------------------------------------------------

  /** Thick cables hang below the bridges, from one room to the next. */
  cables(bridges: readonly Span[]): void {
    const parts: BufferGeometry[] = [];
    for (const { from, to, floor } of bridges) for (const [dz, dy, sag, r, color] of [[-4, -2.2, 2.2, 0.42, COPPER], [-3, -3.4, 3.4, 0.3, TEAL], [5, -2.2, 2.6, 0.42, '#d0714f'], [4, -3.6, 3.6, 0.3, SLATE]] as const) {
      const ends = [from - 2, to + 2] as const;
      const points = [0, 0.25, 0.5, 0.75, 1].map((k) => new Vector3(ends[0] + (ends[1] - ends[0]) * k, floor + dy - sag * 4 * k * (1 - k), MID + dz));
      parts.push(painted(new TubeGeometry(new CatmullRomCurve3(points), 16, r, 7), color));
    }
    if (parts.length) this.scene.add(new Mesh(mergeGeometries(parts), new MeshLambertMaterial({ vertexColors: true })));
  }
}

/** 0 before a place, 1 after it, and a soft change in between. */
const near = (x: number, place: number, wide: number) => {
  const k = Math.min(1, Math.max(0, (x - place) / wide + 0.5));
  return k * k * (3 - 2 * k);
};

/** Gives a whole shape one colour, so that differently coloured shapes can become one. */
export function painted<G extends BufferGeometry>(g: G, color: string): G {
  const c = new Color(color);
  const n = g.attributes.position!.count;
  const list = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) list.set([c.r, c.g, c.b], i * 3);
  g.setAttribute('color', new BufferAttribute(list, 3));
  return g;
}

/** A gear made of blocks. Its teeth start at angle 0. */
function gear(teeth: number, size: number): BufferGeometry {
  const r = (teeth * size) / 2;
  const parts: BufferGeometry[] = [];
  const block = (far: number, angle: number, w: number, h: number, d: number, shade: string) => {
    const b = new BoxGeometry(w, h, d);
    b.translate(far, 0, 0);
    b.rotateZ(angle);
    parts.push(painted(b, shade));
  };
  const turn = (Math.PI * 2) / teeth;
  for (let i = 0; i < teeth; i++) {
    block(r - size * 0.1, i * turn, size * 1.9, size * 1.35, 4, '#ffffff');
    block(r - size * 1.75, i * turn, size * 1.9, (r - size * 0.9) * turn * 1.04, 4.6, '#f0e6da');
  }
  const spokes = teeth > 16 ? 6 : 4;
  for (let i = 0; i < spokes; i++) block(r / 2, ((i + 0.5) / spokes) * Math.PI * 2, r - size * 2, size * 1.2, 3, '#dccdbd');
  const hub = new CylinderGeometry(size * 1.9, size * 1.9, 5.6, 8);
  hub.rotateX(Math.PI / 2);
  parts.push(painted(hub, '#f0e6da'));
  return mergeGeometries(parts);
}

/** Soft stripes that run along the river. */
function ripples(times: number): CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 64;
  const c = canvas.getContext('2d')!;
  c.fillStyle = '#7cc4be';
  c.fillRect(0, 0, 256, 64);
  const rng = makeRng(31);
  for (let i = 0; i < 26; i++) {
    c.fillStyle = rng() < 0.5 ? '#9fdad2' : '#5fb0aa';
    const x = Math.floor(rng() * 32) * 8;
    const y = Math.floor(rng() * 8) * 8;
    const w = 24 + Math.floor(rng() * 6) * 8;
    c.fillRect(x, y, w, 8);
    c.fillRect(x - 256, y, w, 8);
  }
  const t = new CanvasTexture(canvas);
  t.colorSpace = SRGBColorSpace;
  t.wrapS = RepeatWrapping;
  t.repeat.x = times;
  return t;
}

/** Writes all pieces on one picture. Returns the width of each and where it is. */
function writePieces(pieces: readonly string[]): { texture: CanvasTexture; size: Map<string, { w: number; uv: number[] }> } {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 1024;
  const c = canvas.getContext('2d')!;
  const line = 85;
  c.font = "700 56px 'Lexend Variable', system-ui, sans-serif";
  c.textBaseline = 'middle';
  c.fillStyle = '#ffffff';
  const size = new Map<string, { w: number; uv: number[] }>();
  let x = 4;
  let y = 0;
  for (const p of pieces) {
    const w = c.measureText(p).width;
    if (x + w + 4 > canvas.width) {
      x = 4;
      y += line;
    }
    if (y + line > canvas.height) throw new Error('Too many words for the river.');
    c.fillText(p, x, y + line / 2);
    size.set(p, { w, uv: [x / 1024, 1 - (y + line) / 1024, w / 1024, line / 1024] });
    x += w + 12;
  }
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.anisotropy = 4;
  return { texture, size };
}
