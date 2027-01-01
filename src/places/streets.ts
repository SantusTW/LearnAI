/** The streets of word city: a sign in the middle of every district, and a map at the entrance. */
import { Group, type Sprite } from 'three';
import { box } from '../parts/parts.ts';
import type { City, Props } from '../text/pack.ts';
import { type BlockName, colorOf } from '../world/blocks.ts';
import type { Decor } from '../world/decor.ts';
import { floatingSign, FONT, picture } from '../world/signs.ts';

/** From so many houses on, a second part of a district gets a sign of its own. */
const ENOUGH = 4;
/** Above the signs of the houses. */
const HIGH = 3.9;
const BLUE = '#2b5f8c';

export interface District {
  group: number;
  name: string;
  /** Lots, and their middle counted in lots. */
  many: number;
  x: number;
  z: number;
}

/** Houses of one group that stand side by side belong together. The biggest part of a group comes first. */
export function districts({ words, groups }: City, names: Props['streets']): District[] {
  const left = new Set(words);
  const all: District[] = [];
  for (const first of words) {
    if (!left.delete(first)) continue;
    const part = [first];
    for (const a of part) for (const b of left) {
      if (b.g !== a.g || Math.max(Math.abs(a.x - b.x), Math.abs(a.z - b.z)) > 1) continue;
      left.delete(b);
      part.push(b);
    }
    const middle = (k: 'x' | 'z') => part.reduce((sum, h) => sum + h[k], 0) / part.length;
    all.push({ group: first.g, name: names[groups[first.g]!]!, many: part.length, x: middle('x'), z: middle('z') });
  }
  all.sort((a, b) => b.many - a.many);
  const seen = new Set<number>();
  return all.filter(({ group, many }) => {
    const main = !seen.has(group);
    seen.add(group);
    return main || many >= ENOUGH;
  });
}

/** Signs on poles, each at the crossing that is closest to the middle of its district. */
export function streetSigns(d: Decor, list: readonly District[], x0: number, z0: number, lot: number): Sprite[] {
  const taken = new Set<string>();
  return list.map(({ name, x, z }) => {
    // The crossing behind a lot has the same number as the lot.
    const near = [-1, 0, 1].flatMap((i) => [-1, 0, 1].map((k) => [Math.round(x - 0.5) + i, Math.round(z - 0.5) + k] as const))
      .sort((a, b) => Math.hypot(a[0] + 0.5 - x, a[1] + 0.5 - z) - Math.hypot(b[0] + 0.5 - x, b[1] + 0.5 - z))
      .find((c) => !taken.has(c.join()))!;
    taken.add(near.join());
    // At the corner of a house, where nobody walks.
    const [px, pz] = [x0 + near[0] * lot + 2.2, z0 + near[1] * lot + 2.2];
    d.box(px, HIGH / 2, pz, 0.12, HIGH, 0.12, '#47525f');
    d.box(px, 0.1, pz, 0.34, 0.2, 0.34, '#47525f');
    const sign = floatingSign(name, 0.95, { back: BLUE, color: '#fffaf0', weight: 700, max: 0.56 }, 72, 1.1 + name.length * 0.31);
    sign.position.set(px, d.floor + HIGH + 0.3, pz);
    d.game.stage.scene.add(sign);
    return sign;
  });
}

/**
 * Seen the way the player walks in: ahead is up. Words are missing on it, to keep the search a search.
 * It stands on two legs, `size` wide, and looks along +z.
 */
export function cityMap(city: City, list: readonly District[], size: number, title: string, here: string): Group {
  const { lots, words } = city;
  const high = size * 1.16;
  const map = picture(size, high, 150, (c, w, h) => {
    const top = h * 0.075;
    const edge = w * 0.035;
    const cell = (w - edge * 2) / lots;
    c.fillStyle = '#fbf4e6';
    c.fillRect(0, 0, w, h);
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillStyle = '#26303a';
    c.font = `700 ${top * 0.58}px ${FONT}`;
    c.fillText(title, w / 2, top * 0.56);
    c.fillStyle = '#e9dcc0';
    c.fillRect(edge, top, cell * lots, cell * lots);
    const at = (x: number, z: number) => [edge + z * cell, top + (lots - 1 - x) * cell] as const;
    for (const { x, z, g } of words) {
      const [a, b] = at(x, z);
      c.fillStyle = colorOf(`h${g % 8}` as BlockName);
      c.fillRect(a + cell * 0.07, b + cell * 0.07, cell * 0.86, cell * 0.86);
    }
    // The names, moved apart where they would cover each other.
    const letter = cell * 0.58;
    c.font = `700 ${letter}px ${FONT}`;
    const labels = list.map(({ name, x, z }) => {
      const [a, b] = at(x, z);
      const wide = c.measureText(name).width + letter * 0.7;
      return { name, wide, x: Math.min(w - wide / 2 - 4, Math.max(wide / 2 + 4, a + cell / 2)), y: b + cell / 2 };
    }).sort((a, b) => a.y - b.y);
    const line = letter * 1.45;
    for (let turn = 0; turn < 60; turn++) for (const a of labels) for (const b of labels) {
      if (a === b || a.y > b.y || Math.abs(a.x - b.x) > (a.wide + b.wide) / 2 + 3 || b.y - a.y >= line) continue;
      const push = (line - (b.y - a.y)) / 2 + 0.5;
      a.y -= push;
      b.y += push;
    }
    for (const { name, wide, x, y } of labels) {
      c.fillStyle = BLUE;
      c.beginPath();
      c.roundRect(x - wide / 2, y - letter * 0.68, wide, letter * 1.36, letter * 0.25);
      c.fill();
      c.fillStyle = '#fffaf0';
      c.fillText(name, x, y + letter * 0.05);
    }
    // Where the stairs come down into the city.
    const foot = top + cell * lots;
    const middle = at(0, (lots - 1) / 2)[0] + cell / 2;
    c.fillStyle = '#c2452d';
    c.beginPath();
    c.moveTo(middle, foot + 4);
    c.lineTo(middle - cell * 0.42, foot + cell * 0.62);
    c.lineTo(middle + cell * 0.42, foot + cell * 0.62);
    c.fill();
    c.font = `700 ${cell * 0.56}px ${FONT}`;
    c.fillText(here, middle, foot + cell * 1.05);
  });
  const board = new Group();
  const wood = box(size + 0.3, high + 0.3, 0.14, '#8d6247');
  const up = 0.9 + high / 2;
  wood.position.set(0, up, -0.09);
  map.position.y = up;
  for (const s of [-1, 1]) {
    const leg = box(0.18, 1, 0.18, '#7c543b');
    leg.position.set(s * size * 0.38, 0.45, -0.09);
    board.add(leg);
  }
  board.add(wood, map);
  return board;
}
