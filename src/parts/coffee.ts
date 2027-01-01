/** A little coffee stand with a code to scan, for people who want to say thank you. */
import { Group, LinearMipmapLinearFilter, Mesh, MeshBasicMaterial, PlaneGeometry, SRGBColorSpace, TextureLoader } from 'three';
import { text } from '../text/lang.ts';
import type { Game, Thing } from '../world/game.ts';
import { Sign } from '../world/signs.ts';
import { box, boxAt } from './parts.ts';

export const COFFEE_CODE = `${import.meta.env.BASE_URL}coffee-qr.png`;

const t = text.coffee;
const WIDE = 2.8;
const DEEP = 1.1;
const COUNTER = 1.1;
const ROOF = 3.45;

export class CoffeeStand {
  private readonly game: Game;
  private readonly body = new Group();
  private readonly thing: Thing;

  /** Faces the player, who comes from -x, or from +x if `back` is set. Hidden at first. */
  constructor(game: Game, x: number, y: number, z: number, back = false) {
    this.game = game;
    const { body } = this;
    const put = (w: number, h: number, d: number, color: string, px: number, py: number, pz: number, glow = 0) => {
      const m = box(w, h, d, color, glow);
      m.position.set(px, py, pz);
      body.add(m);
    };
    put(DEEP, COUNTER - 0.1, WIDE, '#8a5a38', 0, (COUNTER - 0.1) / 2, 0);
    put(DEEP + 0.2, 0.1, WIDE + 0.2, '#fbf4e6', 0, COUNTER - 0.05, 0);
    for (const side of [-1, 1]) put(0.14, ROOF - COUNTER, 0.14, '#b48450', 0.35, (ROOF + COUNTER) / 2, (side * (WIDE - 0.14)) / 2);
    const stripes = 7;
    for (let i = 0; i < stripes; i++) put(DEEP + 0.5, 0.16, WIDE / stripes + 0.03, i % 2 ? '#fbf4e6' : '#d0714f', -0.1, ROOF + 0.08, ((i - (stripes - 1) / 2) * (WIDE + 0.2)) / stripes);

    // The code needs its white border, or phones do not find it.
    put(0.08, 1.92, 1.92, '#ffffff', 0.3, 2.16, 0);
    const map = new TextureLoader().load(COFFEE_CODE);
    map.colorSpace = SRGBColorSpace;
    map.minFilter = LinearMipmapLinearFilter;
    map.anisotropy = 8;
    const code = new Mesh(new PlaneGeometry(1.84, 1.84), new MeshBasicMaterial({ map }));
    code.rotation.y = -Math.PI / 2;
    code.position.set(0.25, 2.16, 0);
    body.add(code);

    const line = (words: string, h: number, py: number, color: string, max: number) => {
      const s = new Sign(WIDE - 0.2, h, words, { color, max, weight: 700 }, 200);
      s.rotation.y = -Math.PI / 2;
      s.position.set(-DEEP / 2 - 0.01, py, 0);
      body.add(s);
    };
    line(t.button, 0.5, 0.68, '#fbf4e6', 0.72);
    line(t.address, 0.3, 0.28, '#f0d9a8', 0.72);

    // A cup on the counter.
    put(0.26, 0.34, 0.26, '#fbf4e6', -0.28, COUNTER + 0.17, 1.14);
    put(0.28, 0.13, 0.28, '#d0714f', -0.28, COUNTER + 0.17, 1.14);
    put(0.3, 0.06, 0.3, '#55616f', -0.28, COUNTER + 0.37, 1.14);

    body.position.set(x, y, z);
    if (back) body.rotation.y = Math.PI;
    body.visible = false;
    game.stage.scene.add(body);
    // Only the counter can be clicked: a hint over the code would hide it from the phone.
    this.thing = {
      name: 'coffee',
      box: boxAt(x, y, z, DEEP + 0.2, COUNTER, WIDE + 0.2),
      solid: true,
      reach: 10,
      hint: () => t.hint,
      use: () => void window.open(t.link, '_blank', 'noopener'),
    };
  }

  show(on: boolean): void {
    this.body.visible = on;
    if (on) this.game.things.add(this.thing);
    else this.game.things.delete(this.thing);
    this.game.stage.shadowsChanged();
  }
}
