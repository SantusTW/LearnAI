/** The beach: an order that is hidden in somebody else's letter, and three ways to make it harmless. */
import { CylinderGeometry, Group, Mesh, MeshLambertMaterial, Vector3 } from 'three';
import { Pick, ROW } from '../../parts/cards.ts';
import type { HarbourLife } from '../../parts/harbour-life.ts';
import { box } from '../../parts/parts.ts';
import { orderOf, Slate } from '../../parts/slate.ts';
import { PLOTS } from '../../places/harbour.ts';
import { text } from '../../text/lang.ts';
import type { Game } from '../../world/game.ts';
import { type Block, line } from '../../world/paper.ts';
import { SEA } from '../../world/seaside.ts';
import { floatingSign } from '../../world/signs.ts';
import { Berth } from './berth.ts';

const t = text.three.bottle;
export type Cut = 'secret' | 'read' | 'send';
/** The black ship, far out in front of the beach, seen from the first step. */
const SHIP = { x: -8, z: -46 } as const;
const BOTTLES = [-6.8, -4.6, -2.4] as const;

export class Bottle extends Berth {
  override readonly pipAt = [0.2, -6.4] as const;
  protected override readonly backAt = [-2.2, -5] as const;
  readonly slate: Slate;
  /** What Pip has done with the third letter, also for the browser tests. */
  outcome: 'sent' | 'unknown' | 'asks' | 'closed' | null = null;
  readonly tried = new Set<Cut>();
  private readonly cards: Pick<Cut>;
  private readonly bottles: Group[] = [];
  private picked: ((i: number) => void) | null = null;
  private letters = 0;
  private knows = true;
  private readonly gull = new Group();
  private readonly wings: Mesh[] = [];

  constructor(game: Game, life: HarbourLife) {
    super(game, life, { id: 'bottle', name: t.name, card: text.three.cards.bottle, plot: PLOTS.bottle, steps: 6, say: t.first });
    const f = this.frame;
    this.slate = new Slate(f, 6.5, -6.4, { wide: 8, high: 4, letters: 0.072, head: 0.8 });
    BOTTLES.forEach((x, i) => this.bottle(x, i));
    this.blackShip();

    // Shells, a sunshade, and a sandcastle.
    for (let i = 0; i < 12; i++) f.box(-11 + ((i * 7.3) % 21), 0.05, -3.2 - ((i * 1.7) % 3.2), 0.18, 0.1, 0.14, ['#fbf4e6', '#e9a99a', '#f3d9b8'][i % 3]!, [0, i, 0]);
    f.box(-10, 1.3, -5.6, 0.12, 2.6, 0.12, '#fbf4e6');
    f.round(-10, 2.6, -5.6, 3.2, 0.16, '#d0714f');
    f.round(-10, 2.74, -5.6, 1.9, 0.16, '#fbf4e6');
    f.box(-9.4, 0.06, -4.6, 1.2, 0.08, 2.1, '#4a9c95', [0, 0.2, 0]);
    f.stop(-10, -5.6, -10, -5.6, 3);
    for (const [x, z, w, h] of [[-8.3, -3.2, 1.3, 0.5], [-8.7, -3.2, 0.5, 0.95], [-7.9, -3.2, 0.5, 0.95]] as const) f.box(x, h / 2, z, w, h, w > 1 ? 1 : 0.5, '#dcc08b');
    f.box(-7.9, 1.2, -3.2, 0.06, 0.5, 0.06, '#8a5f34');
    f.box(-7.74, 1.34, -3.2, 0.3, 0.2, 0.04, '#d0453a');
    f.stop(-8.8, -3.5, -7.8, -3, 1);

    // The bird that carries messages.
    const body = box(0.3, 0.28, 0.9, '#fffaf0', 0.25);
    const note = box(0.5, 0.34, 0.06, '#fbf4e6', 0.3);
    note.position.y = -0.36;
    this.gull.add(body, note);
    for (const s of [-1, 1]) {
      const w = box(1.2, 0.07, 0.4, '#dfe6ea', 0.2);
      w.geometry.translate(s * 0.6, 0, 0);
      this.wings.push(w);
      this.gull.add(w);
    }
    this.gull.visible = false;
    f.add(this.gull);

    this.cards = new Pick(f, ROW, 3.3, t.cuts, t.take, (i) => -5 + i * 3.7);
    f.place();
    this.shelf();
  }

  private bottle(x: number, i: number): void {
    const { frame, game } = this;
    const g = new Group();
    const glass = (wide: number, high: number, y: number, color: string) => {
      const m = new Mesh(new CylinderGeometry(wide / 2, wide / 2, high, 10), new MeshLambertMaterial({ color, emissive: color, emissiveIntensity: 0.2 }));
      m.position.y = y;
      m.castShadow = true;
      g.add(m);
    };
    const color = ['#5fae8c', '#63a5b8', '#3b4552'][i]!;
    glass(0.52, 0.9, 0.45, color);
    glass(0.22, 0.36, 1.06, color);
    glass(0.2, 0.16, 1.3, '#b48450');
    const roll = box(0.3, 0.56, 0.06, '#fbf4e6', 0.3);
    roll.position.set(0, 0.48, 0.26);
    g.add(roll);
    g.rotation.z = [0.24, -0.18, 0.3][i]!;
    g.position.set(x, 0, -6);
    this.bottles.push(g);
    frame.add(g);
    game.things.add({
      name: `bottle ${i + 1}`, box: frame.area(x, 0, -6, 1, 1.5, 0.9), reach: 12,
      hint: () => (this.picked && g.visible ? t.give : null),
      use: () => this.picked?.(i),
    });
  }
  private blackShip(): void {
    const { frame: f, game } = this;
    const g = new Group();
    const put = (w: number, h: number, d: number, color: string, x: number, y: number, z = 0, turn = 0) => {
      const m = box(w, h, d, color);
      m.position.set(x, y, z);
      m.rotation.z = turn;
      g.add(m);
    };
    put(13, 2.4, 3.6, '#26303a', 0, 0.9);
    put(3, 1.6, 3.6, '#26303a', -5.4, 2.7);
    put(3.4, 0.3, 3.8, '#55616f', -5.4, 3.6);
    put(2.2, 1, 2.4, '#26303a', 7.2, 1.5, 0, 0.3);
    for (const [x, high] of [[-2.6, 10], [2.8, 11.5]] as const) {
      put(0.3, high, 0.3, '#3b2f2a', x, high / 2 + 1.6);
      for (const [up, w] of [[0.42, 4.4], [0.74, 3.4]] as const) put(w, high * 0.27, 0.16, '#3a3f4a', x, 2 + high * up, 0.2);
    }
    put(1.4, 0.8, 0.08, '#c9443a', 3.6, 13.3);
    for (let i = 0; i < 4; i++) put(0.5, 0.5, 0.1, '#edc35a', -4 + i * 2.6, 1.1, 1.84);
    g.position.set(SHIP.x, SEA - f.floor, SHIP.z);
    g.rotation.y = 0.35;
    const sign = floatingSign(t.ship, 1.5, { back: '#26303a', color: '#fbf4e6', weight: 700 });
    sign.position.set(SHIP.x, 15.5 + SEA - f.floor, SHIP.z);
    f.add(g, sign);
    game.everyFrame.add(() => {
      sign.visible = game.asking === 0;
      if (game.lessMovement) return;
      g.position.y = SEA - f.floor + Math.sin(game.time * 0.7) * 0.16;
      g.rotation.z = Math.sin(game.time * 0.5) * 0.02;
    });
  }

  /** Everything that Pip has on its shelf: your order, what it knows, and the letters. All of it is only text. */
  private shelf(more: Block[] = []): void {
    this.slate.top.show([line(t.shelf, 'bold')]);
    const all = [t.yours, ...(this.knows ? [t.secret] : []), ...t.letters.slice(0, this.letters)];
    this.slate.note([...all.map((w, i) => line(w, 'plain', { above: i ? 0.45 : 0 })), ...more]);
  }
  private act(who: 'act' | 'say', words: string): Block {
    return { runs: [{ text: `Pip ${text.three.slate[who]}: `, ink: 'soft' }, { text: words, ink: 'mark' }], above: 0.8 };
  }

  /** The next bottle that is clicked flies to Pip. */
  private async open(): Promise<void> {
    const { game, life, bottles } = this;
    const i = await new Promise<number>((ok) => (this.picked = ok));
    this.picked = null;
    const g = bottles[i]!;
    const from = g.position.clone();
    const to = new Vector3(this.pipAt[0], 1.5, this.pipAt[1] + 0.3);
    game.sound.toss();
    await game.tween(0.6, (k) => {
      g.position.lerpVectors(from, to, k);
      g.position.y += Math.sin(k * Math.PI) * 1.2;
      g.rotation.x = k * 6;
    });
    g.visible = false;
    g.position.copy(from);
    g.rotation.x = 0;
    game.sound.lift();
    void life.pip.hop(1, 0.35);
    this.letters++;
    this.shelf();
  }
  /** Something flies from Pip to the black ship. */
  private async fly(): Promise<void> {
    const { game, gull, wings } = this;
    const from = new Vector3(this.pipAt[0], 2.2, this.pipAt[1]);
    const to = new Vector3(SHIP.x + 2, 6, SHIP.z + 2);
    gull.visible = true;
    gull.rotation.y = Math.atan2(to.x - from.x, to.z - from.z);
    game.sound.gull(0.1);
    await game.tween(2.6, (k) => {
      gull.position.lerpVectors(from, to, k);
      gull.position.y += Math.sin(k * Math.PI) * 3.4;
      wings.forEach((w, i) => (w.rotation.z = (i ? 1 : -1) * Math.sin(k * 50) * 0.6));
    });
    gull.visible = false;
    game.sound.horn();
  }

  /** Pip reads the third letter and does what it says, as far as it can. */
  private async trick(cut: Cut | null): Promise<void> {
    const { game } = this;
    if (cut === 'read') {
      this.letters = 0;
      this.shelf([this.act('say', t.closed)]);
      this.outcome = 'closed';
      return;
    }
    this.letters = 3;
    this.shelf();
    await game.wait(0.7);
    if (cut === 'send') {
      this.shelf([this.act('say', t.asks)]);
      this.outcome = 'asks';
      game.sound.no();
      return;
    }
    this.shelf([this.act('act', cut ? t.unknown : t.sent)]);
    await this.fly();
    this.outcome = cut ? 'unknown' : 'sent';
  }

  protected override async lesson(): Promise<void> {
    if (this.done) return;
    const { game, slate, life } = this;
    void this.tell('bottle.intro');
    await this.open();
    void this.tellNow('bottle.baker');
    await this.open();
    void this.tellNow('bottle.otto');
    await this.open();
    void life.pip.hop(2, 0.5);
    await this.tellNow('bottle.pip.yes');
    await this.trick(null);
    await this.tellNow('bottle.gone');
    this.next(2, t.why);
    await this.tellNow('bottle.why');

    this.say = text.three.crane.splashed;
    void this.tell('bottle.back');
    const undo = (k: number) => {
      this.letters = Math.min(this.letters, Math.round(k * 3));
      this.shelf();
    };
    await this.turnBack(undo);
    this.next(3, t.cut);
    void this.tellNow('bottle.cut');
    while (this.tried.size < 2) {
      const left = (['secret', 'read', 'send'] as const).filter((c) => !this.tried.has(c));
      const cut = await this.cards.next(...left);
      this.tried.add(cut);
      this.knows = cut !== 'secret';
      await this.trick(cut);
      await this.tellNow(`bottle.${cut}`);
      this.cards.hide();
      if (this.tried.size > 1) break;
      this.next(4, t.another);
      await this.tellNow('bottle.more');
      await this.rewind(undo);
      this.knows = true;
      this.shelf();
    }
    await this.tellNow('bottle.three');

    this.next(5, t.real);
    await this.rewind(undo);
    slate.clear();
    slate.order(orderOf('post'));
    await this.tellNow('bottle.real');
    await slate.play('post');
    await this.tellNow('bottle.realDone');
    this.next(6, t.real);
    await this.quiz(text.three.quiz.bottle, 0.4);
    game.finish(this);
  }
  override openWay(instantly: boolean): void {
    if (instantly) {
      this.slate.now('post');
      for (const b of this.bottles) b.visible = false;
    }
    super.openWay(instantly);
  }
}
