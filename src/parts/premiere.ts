/** The cinema of the film studio: a board with the clues of the case, neon signs for every solved place, and the screen for the end. */
import { Group, type Mesh, MeshBasicMaterial } from 'three';
import { LARGE, photo, type PhotoId } from '../data/drawings.ts';
import { Frame } from '../places/frame.ts';
import { CINEMA, PLOTS } from '../places/studio.ts';
import { text } from '../text/lang.ts';
import type { Game } from '../world/game.ts';
import { LOW } from '../world/land.ts';
import { Sign } from '../world/signs.ts';
import { box } from './parts.ts';
import { Photo } from './photo.ts';

const t = text.four;
export type Clue = keyof typeof t.board.clues;
const CLUES = Object.keys(t.board.clues) as Clue[];
const NEON: Record<Clue, string> = { darkroom: '#ff7a8a', propstore: '#ffd24a', camera: '#6fe0ff', seal: '#8dff9a', booth: '#ff9df0', evidence: '#ffb45a', call: '#9db4ff', copycat: '#d08bff' };
/** The screen, seen from the first step onto the lot of the cinema. */
const SCREEN = { up: 4.3, z: -13 } as const;
const BOARD = { x: 8.4, up: 2.9, z: -1.6 } as const;
/** What the audience sees at the end. */
const SHOW: readonly PhotoId[] = ['trip', 'wheel', 'cake', 'captain'];

export class Premiere {
  /** What has been found out, also for the browser tests. */
  readonly there = new Set<string>();
  private readonly game: Game;
  private readonly cards: Record<Clue, Group>;
  private readonly signs: Record<Clue, { name: Sign; tube: MeshBasicMaterial }>;
  private readonly screen = new Photo(6, LARGE);
  private readonly title: Sign;

  constructor(game: Game) {
    this.game = game;
    const f = new Frame(game, CINEMA, LOW);
    // The screen, with curtains, and rows of seats in front of it.
    f.box(0, SCREEN.up, SCREEN.z - 0.3, 17, 7.6, 0.4, '#1d1a2e');
    f.box(0, 8.3, SCREEN.z - 0.2, 18, 0.5, 0.9, '#edc35a');
    for (const s of [-1, 1]) {
      for (let i = 0; i < 6; i++) f.box(s * (4.4 + i * 0.75), SCREEN.up, SCREEN.z + 0.05 + (i % 2) * 0.16, 0.7, 7.4, 0.2, i % 2 ? '#9a3038' : '#b03a44');
      f.box(s * 8.8, 4.2, SCREEN.z - 0.2, 0.6, 8.4, 0.9, '#edc35a');
      for (let i = 0; i < 9; i++) f.light(s * 8.8, 0.8 + i * 0.9, SCREEN.z + 0.3, 0.22, 0.22, 0.1, i % 2 ? '#ffd98a' : '#ff9a8a');
    }
    for (let i = 0; i < 20; i++) f.light(-8.5 + i * 0.9, 8.3, SCREEN.z + 0.3, 0.22, 0.22, 0.1, i % 2 ? '#ffd98a' : '#ff9a8a');
    f.stop(-9.2, SCREEN.z - 0.6, 9.1, SCREEN.z + 0.3, 10);
    this.screen.position.set(0, SCREEN.up + 0.7, SCREEN.z);
    this.title = new Sign(7.4, 0.9, t.screen.soon, { back: '#1d1a2e', color: '#ffd98a', max: 0.6, weight: 700 }, 110);
    this.title.position.set(0, 1.55, SCREEN.z + 0.04);
    const name = new Sign(11, 1.3, t.way.cinema, { back: '#26203a', color: '#ffd24a', max: 0.66, weight: 700 }, 100);
    name.position.set(0, 9.3, SCREEN.z + 0.1);
    f.box(0, 9.3, SCREEN.z - 0.1, 11.4, 1.6, 0.3, '#ff7a8a');
    f.add(this.screen, this.title, name);
    for (const z of [-5.4, -7.6, -9.8]) for (const s of [-1, 1]) {
      f.box(s * 4.6, 0.5, z, 5.4, 0.2, 0.9, '#9a3038');
      f.box(s * 4.6, 1, z + 0.45, 5.4, 0.9, 0.16, '#86262f');
      for (const x of [2, 7.2]) f.box(s * x, 0.3, z, 0.12, 0.6, 0.9, '#edc35a');
      f.stop(s * 4.6 - 2.7, z - 0.3, s * 4.6 + 2.6, z + 0.3, 2);
    }

    // The board, towards the street.
    const { x, up, z } = BOARD;
    f.box(x, up, z - 0.15, 8.4, 4.2, 0.2, '#a8743c');
    f.box(x, up, z - 0.1, 8, 3.8, 0.14, '#c99a63');
    for (const s of [-1, 1]) f.box(x + s * 4, 1.4, z - 0.2, 0.3, 3, 0.3, '#6b4a3a');
    f.stop(x - 4.2, z - 0.4, x + 4.1, z - 0.2, 6);
    const head = new Sign(6.4, 0.6, t.board.name, { back: '#26203a', color: '#ffd98a', max: 0.64, weight: 700 }, 110);
    head.position.set(x, up + 2.4, z);
    const paper = new Photo(1.5, LARGE);
    paper.show(photo('paper'));
    paper.position.set(x, up + 0.3, z);
    const line = new Sign(2, 0.66, t.paper.head, { back: '#fbf4e6', max: 0.36, weight: 700 }, 170);
    line.position.set(x, up - 0.84, z + 0.01);
    f.add(head, paper, line);
    this.cards = Object.fromEntries(CLUES.map((id, i) => {
      const g = new Group();
      const side = i < 4 ? -1 : 1;
      const row = i % 4;
      const [cx, cy] = [side * 2.5, 1.42 - row * 0.94];
      const sheet = new Sign(2.5, 0.8, t.board.clues[id], { back: '#fff7d6', max: 0.3, weight: 600 }, 170);
      sheet.position.set(x + cx, up + cy, z + 0.02);
      const pin = box(0.12, 0.12, 0.08, '#d0453a');
      pin.position.set(x + cx, up + cy + 0.34, z + 0.05);
      // A red thread to the picture in the middle.
      const [dx, dy] = [side * 1.25, cy - 0.3];
      const thread = box(Math.hypot(dx - side * 0.75, dy), 0.03, 0.02, '#d0453a');
      thread.position.set(x + side * 1, up + 0.3 + dy / 2, z + 0.01);
      thread.rotation.z = Math.atan2(dy, side * 0.5);
      g.add(sheet, pin, thread);
      g.visible = false;
      f.add(g);
      return [id, g];
    })) as Record<Clue, Group>;
    f.place();

    // A neon sign above every place.
    this.signs = Object.fromEntries(CLUES.map((id) => {
      const plot = new Frame(game, PLOTS[id], LOW);
      const words = t[id].name;
      const wide = Math.max(6, words.length * 0.62 + 1.4);
      const tube = new MeshBasicMaterial();
      const g = new Group();
      for (const [tx, ty, w, h] of [[0, 0.85, wide, 0.12], [0, -0.85, wide, 0.12], [-wide / 2, 0, 0.12, 1.8], [wide / 2, 0, 0.12, 1.8]] as const) {
        const m = box(w, h, 0.12, '#ffffff');
        m.material.dispose();
        (m as Mesh).material = tube;
        m.castShadow = false;
        m.position.set(tx, ty, 0.1);
        g.add(m);
      }
      const plate = box(wide + 0.3, 2, 0.16, '#1d1a2e');
      const name = new Sign(wide - 0.3, 1.3, words, { color: NEON[id], max: 0.66, weight: 700 }, 90);
      name.position.z = 0.12;
      g.add(plate, name);
      for (const s of [-1, 1]) {
        const pole = box(0.16, 5, 0.16, '#26203a');
        pole.position.set(s * (wide / 2 - 0.8), -3, -0.2);
        g.add(pole);
      }
      // High enough to be seen above everything on the lot.
      g.position.set(0, id === 'copycat' ? 9.4 : 11.3, -14);
      plot.add(g);
      return [id, { name, tube }];
    })) as Record<Clue, { name: Sign; tube: MeshBasicMaterial }>;
    for (const id of CLUES) this.neon(id, 0);
  }

  /** From dark to bright. */
  private neon(id: Clue, k: number): void {
    const { name, tube } = this.signs[id];
    name.material.color.setScalar(0.3 + 0.7 * k);
    tube.color.set(NEON[id]).multiplyScalar(0.16 + 0.84 * k);
  }
  show(id: string, instantly: boolean): void {
    if (this.there.has(id) || !(id in this.cards)) return;
    const clue = id as Clue;
    this.there.add(id);
    this.cards[clue].visible = true;
    if (instantly) this.neon(clue, 1);
    else {
      this.game.sound.lamp();
      // Neon lamps flicker when they are switched on.
      void this.game.tween(1.4, (k) => this.neon(clue, k >= 1 ? 1 : k < 0.7 && Math.sin(k * 60) > 0 ? 0.15 : k), (k) => k);
    }
  }
  /** One of Rosa's real photos. */
  slide(i: number): void {
    this.screen.show(photo(SHOW[i]!));
    this.title.say(t.screen.photos[i]!);
    this.game.sound.tick(0.5);
  }
  get slides(): number {
    return SHOW.length;
  }
  /** Where somebody stands who looks at the screen, or in front of it. */
  at(x: number, z: number): [number, number] {
    return [CINEMA.x - x, CINEMA.z - z];
  }
}
