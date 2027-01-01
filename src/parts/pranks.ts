/** What the Wish-Twister makes of a wish: word for word, and in the silliest way. All of it is made up. */
import { Group } from 'three';
import type { WishId } from '../text/en-wishes.ts';
import { floatingSign } from '../world/signs.ts';
import { text } from '../text/en.ts';
import { box } from './parts.ts';

export interface Prank {
  object: Group;
  /** Runs with every frame, `time` counts from its beginning. */
  move?: (time: number) => void;
}
const t = text.two.twister;

/** They stand on the floor of the stage, and look to -x. */
export function prank(id: WishId): Prank {
  const g = new Group();
  const add = (w: number, h: number, d: number, c: string, x: number, y: number, z: number, glow = 0) => {
    const m = box(w, h, d, c, glow);
    m.position.set(x, y, z);
    g.add(m);
    return m;
  };
  const say = (up: number) => {
    const s = floatingSign(t.wishes[id].got, 1.5, { back: '#8a5f9d', color: '#fbf4e6', weight: 700 }, 90);
    s.position.y = up;
    g.add(s);
  };
  let move: Prank['move'];
  if (id === 'cake') {
    // As tall as a house.
    [[6.4, '#f3d9c0'], [5, '#e9b9ae'], [3.6, '#f3d9c0'], [2.2, '#e9b9ae']].forEach(([w, c], i) => {
      add(Number(w), 2.2, Number(w), String(c), 0, 1.1 + i * 2.2, 0);
      add(Number(w) + 0.2, 0.4, Number(w) + 0.2, '#fffaf0', 0, 2.1 + i * 2.2, 0);
    });
    const flame = add(0.3, 0.5, 0.3, '#ffcf6b', 0, 10.2, 0, 0.9);
    add(0.4, 1.2, 0.4, '#4a9c95', 0, 9.4, 0);
    move = (time) => flame.scale.set(1, 1 + Math.sin(time * 9) * 0.2, 1);
    say(11.6);
  } else if (id === 'flowers') {
    // One single flower in a huge vase.
    add(2.2, 2.6, 2.2, '#4a9c95', 0, 1.3, 0);
    add(0.08, 1.2, 0.08, '#6d9159', 0, 3.2, 0);
    for (const [y, z] of [[0, 0.2], [0, -0.2], [0.2, 0], [-0.2, 0]] as const) add(0.14, 0.2, 0.2, '#d0714f', 0, 3.9 + y, z);
    add(0.18, 0.18, 0.18, '#edc35a', 0, 3.9, 0);
    say(5.2);
  } else if (id === 'ben') {
    // It rains nuts.
    const nuts = Array.from({ length: 46 }, (_, i) => {
      const n = add(0.44, 0.5, 0.44, i % 3 ? '#a86f38' : '#8a5a38', ((i * 37) % 70) / 10 - 3.5, 0, ((i * 53) % 80) / 10 - 4);
      n.rotation.set(i, i * 2, 0);
      return n;
    });
    move = (time) => nuts.forEach((n, i) => {
      const fall = (time * 7 + i * 1.7) % 14;
      n.position.y = time * 7 < i * 0.5 ? 14 : Math.max(0.25 + (i % 4) * 0.34, 12 - fall * 1.4);
    });
    say(6);
  } else if (id === 'speech') {
    // A roll of paper that never ends.
    add(0.9, 0.9, 2.6, '#f3e8d2', 1.4, 7, 0);
    add(0.1, 6.6, 2.4, '#fffaf0', 1, 3.5, 0);
    for (let i = 0; i < 14; i++) add(0.04, 0.12, 1.5 + ((i * 7) % 5) * 0.12, '#8b95a1', 0.93, 6.4 - i * 0.44, 0);
    for (let i = 0; i < 7; i++) add(1.3, 0.06, 2.4, '#fffaf0', -0.6 - i * 1.15, 0.14 + (i % 2) * 0.22, 0).rotation.z = i % 2 ? 0.2 : -0.2;
    say(8.4);
  } else if (id === 'card') {
    add(0.14, 4, 5.4, '#c3c5c0', 0, 2.3, 0);
    add(0.1, 3.6, 5, '#e6e6e2', -0.06, 2.3, 0);
    const words = floatingSign('Dear Sir or Madam, we congratulate.', 1.5, { max: 0.3, weight: 600 }, 90, 4.4);
    words.position.set(-0.5, 2.5, 0);
    g.add(words);
    say(5.4);
  } else {
    const sun = add(5, 5, 5, '#ffd24a', 0, 6.4, 0, 1);
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const ray = add(0.5, 1.8, 0.5, '#ffb93d', 0, 6.4 + Math.cos(a) * 4.6, Math.sin(a) * 4.6, 1);
      ray.rotation.x = a;
    }
    move = (time) => (sun.rotation.y = time * 0.5);
    say(13.2);
  }
  return move ? { object: g, move } : { object: g };
}
