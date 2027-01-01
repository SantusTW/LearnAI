/**
 * Little pictures of 32 by 32 dots, drawn by rules. The small picture AI of chapter 4 has learned from
 * thousands of them (scripts/painter.ts), and in the game they are "what a camera has seen".
 */
export const SIDE = 32;
export type Subject = 'lighthouse' | 'ship' | 'cat' | 'clock' | 'sign' | Somebody;
export type Somebody = 'rosa' | 'pip' | 'captain' | 'child';
export type Held = 'nothing' | 'lamp' | 'flowers' | 'cake';
export const SUBJECTS: readonly Subject[] = ['lighthouse', 'ship', 'cat', 'rosa', 'pip', 'clock', 'sign', 'captain', 'child'];
export const HELD: readonly Held[] = ['nothing', 'lamp', 'flowers', 'cake'];
export interface Scene {
  subject: Subject;
  held?: Held;
  night?: boolean;
  /** What the clock shows: a full hour from 1 to 12, or 0 for ten past ten. */
  hour?: number;
  /** What stands on the sign. */
  word?: string;
}
type Rgb = readonly [number, number, number];
/** Red, green and blue of every dot, row by row, from 0 to 255. */
export type Dots = Uint8ClampedArray;

const hex = (s: string): Rgb => [1, 3, 5].map((i) => parseInt(s.slice(i, i + 2), 16)) as unknown as Rgb;

class Easel {
  readonly side: number;
  readonly dots: Dots;
  /** Where the next things are drawn in a bigger picture, and how many dots one of theirs is wide. */
  at = { x: 0, y: 0, size: 1 };

  constructor(side = SIDE) {
    this.side = side;
    this.dots = new Uint8ClampedArray(side * side * 3);
  }
  dot(x: number, y: number, c: Rgb): void {
    const { at, side } = this;
    const [x0, y0] = [at.x + Math.round(x) * at.size, at.y + Math.round(y) * at.size];
    for (let j = Math.max(0, y0); j < Math.min(side, y0 + at.size); j++) for (let i = Math.max(0, x0); i < Math.min(side, x0 + at.size); i++) this.dots.set(c, (j * side + i) * 3);
  }
  rect(x: number, y: number, w: number, h: number, c: Rgb): void {
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) this.dot(x + i, y + j, c);
  }
  disc(x: number, y: number, rx: number, ry: number, c: Rgb): void {
    for (let j = -Math.ceil(ry); j <= ry; j++) for (let i = -Math.ceil(rx); i <= rx; i++) if ((i / (rx + 0.2)) ** 2 + (j / (ry + 0.2)) ** 2 <= 1) this.dot(x + i, y + j, c);
  }
  line(x0: number, y0: number, x1: number, y1: number, c: Rgb): void {
    const n = Math.ceil(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1));
    for (let i = 0; i <= n; i++) this.dot(x0 + ((x1 - x0) * i) / n, y0 + ((y1 - y0) * i) / n, c);
  }
}

const WHITE = hex('#fbf4e6');
const DARK = hex('#26303a');
const YELLOW = hex('#f6cf62');

function sky(e: Easel, rng: () => number, night: boolean, ground: number, color: Rgb): void {
  e.rect(0, 0, SIDE, SIDE, night ? hex('#232a52') : hex('#a9dcec'));
  if (night) {
    for (let i = 0; i < 7; i++) e.dot(rng() * 31, rng() * (ground - 4), hex('#dfe3f2'));
    const x = 3 + rng() * 5 + (rng() > 0.5 ? 20 : 0);
    e.disc(x, 5, 2.2, 2.2, hex('#f3ecc8'));
  } else {
    const x = 3 + rng() * 6 + (rng() > 0.5 ? 18 : 0);
    e.rect(Math.round(x), 4 + Math.floor(rng() * 3), 6, 2, WHITE);
    e.rect(Math.round(x) + 1, 3 + Math.floor(rng() * 2), 3, 2, WHITE);
  }
  e.rect(0, ground, SIDE, SIDE - ground, color);
}
const sea = (e: Easel, rng: () => number, night: boolean, ground: number) => {
  for (let i = 0; i < 6; i++) e.rect(Math.floor(rng() * 28), ground + 1 + Math.floor(rng() * (SIDE - ground - 2)), 3, 1, night ? hex('#3f6b9a') : hex('#b4e3e6'));
};

function lighthouse(e: Easel, rng: () => number, night: boolean): void {
  const ground = 25;
  sky(e, rng, night, ground, hex(night ? '#234a73' : '#58b0c4'));
  sea(e, rng, night, ground);
  tower(e, rng, night, ground);
}
function tower(e: Easel, rng: () => number, night: boolean, ground: number, dark = false): void {
  const x = 9 + Math.floor(rng() * 14);
  const tall = 13 + Math.floor(rng() * 5);
  const top = ground - tall;
  const band = hex(['#c9443a', '#3d6fb0', '#3a8a5c'][Math.floor(rng() * 3)]!);
  e.disc(x, ground + 1, 7, 2.4, hex(night ? '#4d5a52' : '#8cab6c'));
  for (let j = 0; j < tall; j++) e.rect(x - (j > tall / 2 ? 3 : 2), top + j, j > tall / 2 ? 7 : 5, 1, Math.floor(j / 3) % 2 ? WHITE : band);
  e.rect(x - 2, top - 3, 5, 3, dark ? hex('#39405c') : YELLOW);
  e.rect(x - 3, top, 7, 1, DARK);
  e.rect(x - 2, top - 4, 5, 1, band);
  if (night && !dark) {
    const way = x > 15 ? -1 : 1;
    for (let i = 4; i < 15; i++) e.rect(x + way * i, top - 2 - Math.floor(i / 5), 1, 1 + Math.floor(i / 2.5), hex('#8d8a70'));
  }
}
function ship(e: Easel, rng: () => number, night: boolean): void {
  const ground = 22;
  sky(e, rng, night, ground, hex(night ? '#234a73' : '#58b0c4'));
  steamer(e, rng, night, ground);
  sea(e, rng, night, ground + 3);
}
function steamer(e: Easel, rng: () => number, night: boolean, ground: number): void {
  const x = 6 + Math.floor(rng() * 7);
  const hull = hex(['#9a3038', '#2f5d86', '#3b3f4a'][Math.floor(rng() * 3)]!);
  const pipe = hex(['#edc35a', '#d0714f'][Math.floor(rng() * 2)]!);
  for (let j = 0; j < 5; j++) e.rect(x + j, ground - 2 + j, 18 - j * 2, 1, hull);
  e.rect(x - 1, ground - 3, 20, 1, WHITE);
  e.rect(x + 4, ground - 7, 11, 4, WHITE);
  for (const i of [5, 8, 11]) e.rect(x + i, ground - 6, 2, 2, night ? YELLOW : hex('#5f8ea8'));
  e.rect(x + 8, ground - 13, 3, 6, pipe);
  e.rect(x + 8, ground - 12, 3, 1, DARK);
  const way = rng() > 0.5 ? 1 : -1;
  for (const [i, j, r] of [[9, 15, 1.4], [11, 17, 1.9], [14, 19, 2.3]] as const) e.disc(x + 9 + way * (i - 9), ground - j, r, r * 0.8, hex(night ? '#6a6f8c' : '#dfe6ea'));
}
function cat(e: Easel, rng: () => number, night: boolean): void {
  sky(e, rng, night, 24, hex(night ? '#3c4a45' : '#a4c47e'));
  puss(e, rng);
}
function puss(e: Easel, rng: () => number): void {
  const x = 11 + Math.floor(rng() * 9);
  const c = hex(['#e08a3c', '#8d8f96', '#3a3a44', '#f1e6d2'][Math.floor(rng() * 4)]!);
  const way = rng() > 0.5 ? 1 : -1;
  e.line(x + way * 5, 26, x + way * 9, 23, c);
  e.line(x + way * 5, 25, x + way * 9, 22, c);
  e.line(x + way * 9, 22, x + way * 9, 18, c);
  e.disc(x, 22, 5, 5.4, c);
  e.disc(x, 13, 4.6, 3.8, c);
  for (const s of [-1, 1]) {
    for (let j = 0; j < 3; j++) e.rect(x + s * 3 - (s > 0 ? j - 1 : 1), 10 - 2 + j, 1 + j, 1, c);
    e.dot(x + s * 2, 13, hex('#9be05a'));
    e.dot(x + s * 2, 12, hex('#9be05a'));
    e.rect(x + (s > 0 ? 1 : -3), 26, 3, 2, c);
  }
  e.dot(x, 14, hex('#e0707a'));
}
/** Somebody who holds something big in front of a fence. */
function person(e: Easel, rng: () => number, night: boolean, who: Somebody, held: Held): void {
  sky(e, rng, night, 26, hex(night ? '#39463f' : '#a4c47e'));
  figure(e, rng, who, held);
}
function figure(e: Easel, rng: () => number, who: Somebody, held: Held): void {
  const x = 9 + Math.floor(rng() * 4);
  const y = Math.floor(rng() * 2);
  if (who === 'rosa') {
    const skin = hex('#f0c3a0');
    const dress = hex('#d9607c');
    e.disc(x, 8 + y, 4, 3.6, hex('#e8e6ea'));
    e.disc(x + 3, 4 + y, 1.8, 1.6, hex('#e8e6ea'));
    e.rect(x - 2, 7 + y, 6, 5, skin);
    for (const i of [-1, 2]) e.rect(x + i, 8 + y, 1, 2, DARK);
    e.rect(x, 11 + y, 2, 1, hex('#b0463c'));
    for (let j = 0; j < 13; j++) e.rect(x - 2 - Math.floor(j / 4), 13 + y + j, 6 + Math.floor(j / 4) * 2, 1, dress);
    e.rect(x + 3, 16 + y, 5, 2, skin);
    for (const i of [-2, 2]) e.rect(x + i, 26 + y, 2, 2, DARK);
  } else if (who === 'captain' || who === 'child') {
    // The captain has a beard and a cap, and the child a yellow coat with a hood.
    const [coat, skin] = who === 'captain' ? [hex('#2c4a78'), hex('#e0ab86')] : [hex('#f0bd3c'), hex('#b97f58')];
    const down = who === 'captain' ? 0 : 2;
    e.rect(x - 3, 5 + y + down, 8, 8 - down, who === 'captain' ? hex('#d6d8dc') : coat);
    e.rect(x - 2, 6 + y + down, 6, 4, skin);
    for (const i of [-1, 2]) e.rect(x + i, 7 + y + down, 1, 2, DARK);
    if (who === 'captain') {
      e.rect(x - 3, 2 + y, 8, 2, WHITE);
      e.rect(x - 3, 4 + y, 9, 1, DARK);
      e.dot(x + 1, 3 + y, YELLOW);
    } else e.rect(x - 1, 5 + y, 4, 2, coat);
    e.rect(x - 3, 13 + y, 8, 11, coat);
    for (const j of [15, 18, 21]) e.dot(x + 1, j + y, who === 'captain' ? YELLOW : WHITE);
    e.rect(x + 5, 16 + y, 3, 2, coat);
    e.rect(x + 7, 16 + y, 1, 2, skin);
    for (const i of [-2, 2]) e.rect(x + i, 24 + y, 2, 4, who === 'captain' ? DARK : hex('#c9443a'));
  } else {
    const c = hex('#cf9455');
    e.rect(x, 1 + y, 2, 3, hex('#55616f'));
    e.rect(x - 1, 1 + y, 4, 2, YELLOW);
    e.rect(x - 4, 5 + y, 10, 8, c);
    for (const i of [-2, 2]) {
      e.rect(x + i, 7 + y, 2, 2, WHITE);
      e.dot(x + i + 1, 8 + y, DARK);
    }
    e.rect(x - 2, 11 + y, 6, 1, DARK);
    e.rect(x - 3, 14 + y, 8, 10, c);
    e.rect(x - 1, 16 + y, 4, 3, hex('#f3e8d2'));
    e.rect(x + 5, 16 + y, 4, 2, hex('#55616f'));
    for (const i of [-3, 2]) e.rect(x + i, 24 + y, 3, 4, hex('#55616f'));
  }
  const [a, b] = [x + 11, 15 + y];
  if (held === 'lamp') {
    e.rect(a - 1, b - 8, 3, 1, DARK);
    e.rect(a - 3, b - 7, 7, 2, DARK);
    e.rect(a - 3, b - 5, 7, 8, hex('#ffe27a'));
    e.rect(a - 1, b - 3, 3, 4, hex('#fffbe0'));
    for (const i of [-4, 4]) e.rect(a + i, b - 5, 1, 8, DARK);
    e.rect(a - 4, b + 3, 9, 2, DARK);
  } else if (held === 'flowers') {
    for (const [i, j, c] of [[-2, -5, '#d0453a'], [1, -7, '#a583e0'], [4, -4, '#f08a3c'], [0, -2, '#f3e34a']] as const) {
      e.line(a, b + 4, a + i, b + j, hex('#4f8a46'));
      e.disc(a + i, b + j, 1.4, 1.4, hex(c));
    }
  } else if (held === 'cake') {
    e.rect(a - 4, b - 2, 9, 5, hex('#8a5230'));
    e.rect(a - 4, b - 3, 9, 2, hex('#f7c9d4'));
    for (const i of [-3, 0, 3]) {
      e.rect(a + i, b - 6, 1, 3, WHITE);
      e.dot(a + i, b - 7, hex('#f08a3c'));
    }
    e.rect(a - 5, b + 3, 11, 1, WHITE);
  }
}
/** The hands of ten past ten, as in nearly every advert, or of a full hour. */
export const handsOf = (hour: number): { hour: number; minute: number } => (hour === 0 ? { hour: 10 + 1 / 6, minute: 2 } : { hour, minute: 0 });
function clock(e: Easel, rng: () => number, hour: number): void {
  e.rect(0, 0, SIDE, SIDE, hex(['#e9d9bb', '#cfe2d8', '#d9d3e6'][Math.floor(rng() * 3)]!));
  const rim = hex(['#8a5a38', '#c9443a', '#2f5d86', '#26303a'][Math.floor(rng() * 4)]!);
  const [x, y] = [15.5 + Math.floor(rng() * 3) - 1, 15.5 + Math.floor(rng() * 3) - 1];
  dial(e, x, y, 12, rim, hour);
}
function dial(e: Easel, x: number, y: number, r: number, rim: Rgb, hour: number): void {
  for (let j = 0; j < SIDE; j++) for (let i = 0; i < SIDE; i++) {
    const d = Math.hypot(i - x, j - y);
    if (d <= r + 1.4) e.dot(i, j, d > r - 0.7 ? rim : WHITE);
  }
  const k = r / 12;
  for (let h = 0; h < 12; h++) {
    const a = (h / 6) * Math.PI;
    e.dot(x + Math.sin(a) * 9.6 * k, y - Math.cos(a) * 9.6 * k, hex('#9aa2a8'));
  }
  const hands = handsOf(hour);
  for (const [at, far, c] of [[hands.minute / 12, 8.4, DARK], [hands.hour / 12, 5, hex('#c9443a')]] as const) {
    const a = at * Math.PI * 2;
    const long = far * k;
    for (const s of [-0.35, 0.35]) e.line(x + Math.cos(a) * s, y + Math.sin(a) * s, x + Math.sin(a) * long + Math.cos(a) * s, y - Math.cos(a) * long + Math.sin(a) * s, c);
  }
  e.rect(Math.round(x - 0.5), Math.round(y - 0.5), 2, 2, DARK);
}

// Letters of 4 by 5 dots, one number per row.
const LETTERS: Record<string, readonly number[]> = {
  A: [6, 9, 15, 9, 9], B: [14, 9, 14, 9, 14], C: [7, 8, 8, 8, 7], D: [14, 9, 9, 9, 14], E: [15, 8, 14, 8, 15], F: [15, 8, 14, 8, 8], G: [7, 8, 11, 9, 7], H: [9, 9, 15, 9, 9],
  I: [14, 4, 4, 4, 14], K: [9, 10, 12, 10, 9], L: [8, 8, 8, 8, 15], M: [9, 15, 15, 9, 9], N: [9, 13, 11, 9, 9], O: [6, 9, 9, 9, 6], P: [14, 9, 14, 8, 8], R: [14, 9, 14, 10, 9],
  S: [7, 8, 6, 1, 14], T: [14, 4, 4, 4, 4], U: [9, 9, 9, 9, 6], V: [9, 9, 9, 10, 4], X: [9, 9, 6, 9, 9], Z: [15, 2, 4, 8, 15],
};
/** Words that could stand over a door in many languages. */
export const SIGNS: readonly string[] = ['HOTEL', 'CAFE', 'TAXI', 'RADIO', 'KINO', 'PIZZA', 'MUSEUM', 'POST', 'BAR', 'CIRCUS', 'OPERA', 'ZOO', 'MUSIK', 'SALON', 'STUDIO', 'BANK', 'TABAK', 'MARKT', 'HAFEN', 'GARAGE', 'SPORT', 'PASTA', 'SUSHI', 'GRILL', 'FILM', 'MODE', 'KIOSK', 'BISTRO', 'CASINO', 'FOTO', 'UHREN', 'OPTIK', 'BLUMEN', 'PARK', 'ARENA', 'MOTEL', 'LOTTO', 'GELATO'];
/** The dots of a word in two rows at most, as on a sign. */
function sign(e: Easel, rng: () => number, night: boolean, word: string): void {
  e.rect(0, 0, SIDE, SIDE, hex(night ? '#2b2f4a' : '#d8b28c'));
  for (let j = 0; j < SIDE; j += 4) for (let i = (j / 4) % 2 ? 4 : 0; i < SIDE; i += 8) e.rect(i, j, 1, 4, hex(night ? '#232743' : '#c69d76'));
  const back = hex(['#9a3038', '#2f5d86', '#3a7a5c'][Math.floor(rng() * 3)]!);
  const y = 10 + Math.floor(rng() * 4);
  e.rect(0, y, SIDE, 11, back);
  e.rect(0, y, SIDE, 1, YELLOW);
  e.rect(0, y + 10, SIDE, 1, YELLOW);
  letters(e, Math.round((SIDE - (word.length * 5 - 1)) / 2), y + 3, word);
}
function letters(e: Easel, x: number, y: number, word: string): void {
  [...word].forEach((l, n) => LETTERS[l]!.forEach((row, j) => {
    for (let i = 0; i < 4; i++) if (row & (8 >> i)) e.dot(x + n * 5 + i, y + j, WHITE);
  }));
}

/** Draws a scene. Everything that is not said is left to chance, as in real photos. */
export function draw(s: Scene, rng: () => number): Dots {
  const e = new Easel();
  const night = s.night ?? false;
  if (s.subject === 'lighthouse') lighthouse(e, rng, night);
  else if (s.subject === 'ship') ship(e, rng, night);
  else if (s.subject === 'cat') cat(e, rng, night);
  else if (s.subject === 'clock') clock(e, rng, s.hour ?? 0);
  else if (s.subject === 'sign') sign(e, rng, night, s.word ?? SIGNS[Math.floor(rng() * SIGNS.length)]!);
  else person(e, rng, night, s.subject, s.held ?? 'nothing');
  return e.dots;
}

/** Side of the bigger photos. */
export const LARGE = 96;
export type PhotoId = 'paper' | 'captain' | 'trip' | 'wheel' | 'cake';
/** Where the small things are in the picture from the newspaper, in dots: the clock, and the sign of the pier. */
export const DETAILS = { clock: { x: 82, y: 36 }, sign: { x: 12, y: 78 } } as const;

/** Bigger photos with several things in them, for the story of chapter 4. They are put together by rules, too. */
export function photo(id: PhotoId): Dots {
  const e = new Easel(LARGE);
  const fixed = (v: number) => () => v;
  const place = (x: number, y: number, size: number) => (e.at = { x, y, size });
  const back = (high: string, low: string, ground: number) => {
    place(0, 0, 1);
    e.rect(0, 0, LARGE, LARGE, hex(high));
    e.rect(0, ground, LARGE, LARGE - ground, hex(low));
  };
  const waves = (ground: number, c: string) => {
    place(0, 0, 1);
    for (let i = 0; i < 16; i++) e.rect((i * 37) % 90, ground + 3 + ((i * 11) % (LARGE - ground - 4)), 5, 1, hex(c));
  };
  if (id === 'paper') {
    // Rosa at night with the lamp under her arm, and behind her a lighthouse without light.
    back('#232a52', '#234a73', 60);
    for (let i = 0; i < 26; i++) e.dot((i * 41) % 95, (i * 23) % 52, hex('#dfe3f2'));
    waves(60, '#3f6b9a');
    place(-14, 10, 2);
    tower(e, fixed(0.4), true, 25, true);
    place(0, 0, 1);
    e.rect(0, 76, LARGE, 20, hex('#4b4f58'));
    for (let i = 0; i < LARGE; i += 12) e.rect(i, 76, 1, 20, hex('#3e424b'));
    e.rect(DETAILS.clock.x - 1, 44, 3, 36, hex('#26303a'));
    place(DETAILS.clock.x - 16, DETAILS.clock.y - 16, 1);
    dial(e, 16, 16, 7, hex('#8a5a38'), 0);
    place(0, 0, 1);
    e.rect(2, 74, 24, 10, hex('#2f5d86'));
    letters(e, 4, 77, 'PIER');
    e.rect(13, 84, 2, 8, hex('#26303a'));
    place(24, 30, 2);
    figure(e, fixed(0.2), 'rosa', 'lamp');
  } else if (id === 'captain') {
    // A cat at the wheel of a ship. Looks invented, and is not.
    back('#a9dcec', '#58b0c4', 52);
    waves(52, '#b4e3e6');
    e.rect(0, 74, LARGE, 22, hex('#c99a63'));
    for (let i = 0; i < 22; i += 5) e.rect(0, 74 + i, LARGE, 1, hex('#a87e4b'));
    place(6, 24, 2);
    puss(e, fixed(0.1));
    place(0, 0, 1);
    const wheel = hex('#7c4a2b');
    for (let a = 0; a < 64; a++) for (const r of [12, 13]) e.dot(72 + Math.cos(a / 10.2) * r, 56 + Math.sin(a / 10.2) * r, wheel);
    for (let a = 0; a < 4; a++) e.line(72 - Math.cos(a * 0.785) * 17, 56 - Math.sin(a * 0.785) * 17, 72 + Math.cos(a * 0.785) * 17, 56 + Math.sin(a * 0.785) * 17, wheel);
    e.rect(70, 70, 5, 14, wheel);
  } else if (id === 'trip') {
    back('#a9dcec', '#58b0c4', 62);
    e.disc(78, 16, 7, 7, hex('#f6cf62'));
    for (const [x, y] of [[10, 12], [40, 20]] as const) {
      e.rect(x, y, 18, 5, WHITE);
      e.rect(x + 4, y - 3, 9, 4, WHITE);
    }
    place(4, 14, 3);
    steamer(e, fixed(0.2), false, 20);
    waves(70, '#b4e3e6');
  } else if (id === 'wheel') {
    // Rosa and Pip on the deck.
    back('#a9dcec', '#58b0c4', 50);
    waves(50, '#b4e3e6');
    e.rect(0, 78, LARGE, 18, hex('#c99a63'));
    place(-5, 24, 2);
    figure(e, fixed(0), 'rosa', 'flowers');
    place(38, 24, 2);
    figure(e, fixed(0), 'pip', 'nothing');
  } else {
    back('#f9dfc0', '#9dbb78', 70);
    for (let i = 0; i < 9; i++) e.disc(6 + i * 10.5, 10 + Math.sin(i * 0.8) * 3, 2, 2.4, hex(['#d0453a', '#edc35a', '#4a9c95'][i % 3]!));
    place(14, 26, 2);
    figure(e, fixed(0.2), 'rosa', 'cake');
  }
  return e.dots;
}

/** A piece of a picture, larger or smaller. Each new dot is the mean of all the dots it covers. */
export function rescale(from: Dots, side: number, to: number, cut = { x: 0, y: 0, size: side }): Dots {
  const out = new Uint8ClampedArray(to * to * 3);
  const step = cut.size / to;
  for (let j = 0; j < to; j++) for (let i = 0; i < to; i++) {
    const [x0, x1] = [Math.floor(cut.x + i * step), Math.max(Math.floor(cut.x + i * step) + 1, Math.floor(cut.x + (i + 1) * step))];
    const [y0, y1] = [Math.floor(cut.y + j * step), Math.max(Math.floor(cut.y + j * step) + 1, Math.floor(cut.y + (j + 1) * step))];
    for (let c = 0; c < 3; c++) {
      let sum = 0;
      for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) sum += from[(Math.min(side - 1, y) * side + Math.min(side - 1, x)) * 3 + c]!;
      out[(j * to + i) * 3 + c] = sum / ((x1 - x0) * (y1 - y0));
    }
  }
  return out;
}
