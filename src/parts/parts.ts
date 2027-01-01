/** Things that stand in the rooms: buttons, books, word pillars. */
import { Box3, BoxGeometry, Group, Mesh, MeshLambertMaterial, Vector3 } from 'three';
import { text } from '../text/lang.ts';
import type { Game, Thing } from '../world/game.ts';
import { bounce } from '../world/game.ts';
import { floatingSign, Sign } from '../world/signs.ts';

export const box = (w: number, h: number, d: number, color: string, glow = 0): Mesh<BoxGeometry, MeshLambertMaterial> => {
  const m = new Mesh(new BoxGeometry(w, h, d), new MeshLambertMaterial({ color, emissive: color, emissiveIntensity: glow }));
  m.castShadow = true;
  m.receiveShadow = true;
  return m;
};
export const boxAt = (x: number, y: number, z: number, w: number, h: number, d: number): Box3 =>
  new Box3(new Vector3(x - w / 2, y, z - d / 2), new Vector3(x + w / 2, y + h, z + d / 2));

/** A post with a big button on top and its name in front. Faces -x, where the player comes from. */
export class PushButton {
  readonly thing: Thing;
  private readonly game: Game;
  private readonly body: Group;
  private readonly cap: Mesh<BoxGeometry, MeshLambertMaterial>;

  constructor(game: Game, x: number, y: number, z: number, label: string, color: string, press: () => void) {
    const g = new Group();
    this.game = game;
    this.body = g;
    const post = box(1.1, 1, 1.1, '#55616f');
    post.position.y = 0.5;
    this.cap = box(0.8, 0.26, 0.8, color, 0.25);
    this.cap.position.y = 1.12;
    g.add(post, this.cap);
    g.position.set(x, y, z);
    const sign = floatingSign(label, 0.42, { back: '#fbf4e6' });
    sign.position.set(0, 1.75, 0);
    g.add(sign);
    game.stage.scene.add(g);
    this.thing = {
      name: label,
      box: boxAt(x, y, z, 1.1, 1.25, 1.1),
      solid: true,
      hint: () => label,
      use: () => {
        game.sound.button();
        void game.tween(0.22, (k) => (this.cap.position.y = 1.12 - Math.sin(k * Math.PI) * 0.16));
        press();
      },
    };
    game.things.add(this.thing);
  }

  /** Only buttons that do something right now should be there. */
  show(on: boolean): void {
    if (this.body.visible === on) return;
    this.body.visible = on;
    if (on) this.game.things.add(this.thing);
    else this.game.things.delete(this.thing);
    this.game.stage.shadowsChanged();
  }
}

/** A book with a coloured cover. About 0.9 high. */
export function makeBook(color: string, title: string): Group {
  const g = new Group();
  const front = box(0.06, 0.95, 0.72, color);
  front.position.x = -0.13;
  const back = box(0.06, 0.95, 0.72, color);
  back.position.x = 0.13;
  const spine = box(0.32, 0.95, 0.06, color);
  spine.position.z = 0.36;
  const pages = box(0.2, 0.86, 0.66, '#fbf4e6');
  const name = new Sign(0.62, 0.5, title, { color: '#fff', max: 0.36, weight: 700 }, 200);
  name.rotation.y = -Math.PI / 2;
  name.position.set(-0.165, 0.1, 0);
  g.add(front, back, spine, pages, name);
  return g;
}

const TALL = 3.5;
const BASE = 1.25;

/** One possible next word. The column above it grows with its chance. */
export class WordPillar {
  readonly thing: Thing;
  word = '';
  private readonly column: Mesh<BoxGeometry, MeshLambertMaterial>;
  private readonly face: Sign;
  private readonly percent: Sign;
  private readonly game: Game;
  private readonly y: number;
  private height = 0.02;

  constructor(game: Game, x: number, y: number, z: number, onPick: (p: WordPillar) => void, hint: (p: WordPillar) => string | null) {
    this.game = game;
    this.y = y;
    const g = new Group();
    const base = box(1.9, BASE, 1.9, '#55616f');
    base.position.y = BASE / 2;
    this.column = box(1.4, 1, 1.4, '#d0714f', 0.12);
    this.face = new Sign(1.8, 0.86, '', { back: '#fbf4e6', max: 0.56, weight: 700 }, 160);
    this.face.rotation.y = -Math.PI / 2;
    this.face.position.set(-0.96, 0.68, 0);
    this.percent = new Sign(1.2, 0.52, '', { back: '#fbf4e6', color: '#26303a', max: 0.74, weight: 700 });
    this.percent.rotation.y = -Math.PI / 2;
    g.add(base, this.column, this.face, this.percent);
    g.position.set(x, y, z);
    game.stage.scene.add(g);
    this.thing = { name: '', box: boxAt(x, y, z, 1.9, BASE, 1.9), solid: true, reach: 14, hint: () => hint(this), use: () => onPick(this) };
    game.things.add(this.thing);
    this.setHeight(0.02);
    this.percent.visible = false;
  }

  private setHeight(h: number): void {
    this.height = h;
    this.column.scale.y = h;
    this.column.position.y = BASE + h / 2;
    this.percent.position.set(-0.75, BASE + h + 0.36, 0);
    this.thing.box.max.y = this.y + BASE + h;
  }

  offer(word: string, shown: string): void {
    this.word = word;
    this.thing.name = shown;
    this.face.say(shown);
    this.mark(false);
  }

  mark(on: boolean): void {
    this.column.material.color.set(on ? '#edc35a' : '#d0714f');
    this.column.material.emissive.set(on ? '#edc35a' : '#d0714f');
  }

  hide(): Promise<void> {
    this.percent.visible = false;
    const from = this.height;
    return this.game.tween(0.25, (k) => this.setHeight(from + (0.02 - from) * k));
  }

  show(chance: number): Promise<void> {
    const p = chance * 100;
    this.percent.say((p < 1 ? '<1' : Math.round(p)) + text.percent);
    this.percent.visible = true;
    const from = this.height;
    const to = 0.06 + chance * TALL;
    return this.game.tween(0.55, (k) => this.setHeight(from + (to - from) * k), bounce);
  }
}
