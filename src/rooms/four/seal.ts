/** The customs office: a lantern finds a real hidden seal in pictures. What it does not find proves nothing. */
import { Mesh, MeshBasicMaterial, CylinderGeometry, DoubleSide } from 'three';
import { easel } from '../../ai/easel.ts';
import type { Wish } from '../../ai/painter.ts';
import { makeRng } from '../../ai/rng.ts';
import { CERTAIN, stamp, strength, underLantern } from '../../ai/seal.ts';
import { type Dots, draw, LARGE, photo, SIDE } from '../../data/drawings.ts';
import { Pick, ROW } from '../../parts/cards.ts';
import { box } from '../../parts/parts.ts';
import { Photo } from '../../parts/photo.ts';
import type { StudioLife } from '../../parts/studio-life.ts';
import { Buttons } from '../../parts/tools.ts';
import { PLOTS } from '../../places/studio.ts';
import { text } from '../../text/lang.ts';
import type { Game } from '../../world/game.ts';
import { Sign } from '../../world/signs.ts';
import { Place } from '../place.ts';

const t = text.four.seal;
type Change = keyof typeof t.changes;
const CHANGES = Object.keys(t.changes) as Change[];
const WALL = -10;
const X = -3.2;
const SHIP: Wish = { subject: 'ship', held: 'nothing', night: false };
const CAT: Wish = { subject: 'cat', held: 'nothing', night: false };
/** As strong as a fresh seal: the bar is full. */
const FULL = 16;

/** What people do to a picture before they send it on. */
function changed(dots: Dots, how: 'shot' | 'dark' | 'cut'): Dots {
  if (how === 'dark') return dots.map((v) => v * 0.62);
  if (how === 'cut') return dots.map((v, i) => (i % (SIDE * 3) < 7 * 3 || i < SIDE * 3 * 7 ? 26 : v));
  // A screenshot measures every dot again, with tiny mistakes.
  const rng = makeRng(8);
  return dots.map((v) => v + (rng() - 0.5) * 3);
}

export class Seal extends Place<StudioLife> {
  override readonly pipAt = [-10, -4.4] as const;
  /** How strong the seal was in every picture under the lantern, also for the browser tests. */
  readonly measured: number[] = [];
  private readonly small = new Photo(5.2, SIDE);
  private readonly large = new Photo(5.2, LARGE);
  private readonly label: Sign;
  private readonly result: Sign;
  private readonly bar: Mesh;
  private readonly light: Mesh;
  private readonly on;
  private readonly changes: Pick<Change>;
  private readonly buttons: Buttons<'made' | 'unknown'>;
  private now: Dots = new Uint8ClampedArray(SIDE * SIDE * 3);

  constructor(game: Game, life: StudioLife) {
    super(game, life, { id: 'seal', name: t.name, card: text.four.cards.seal, plot: PLOTS.seal, steps: 5, say: t.first });
    const f = this.frame;
    // An office with a barrier and a belt for pictures.
    f.house(-12, -17, 24, 5, 7, 'mint', 'slate', { flat: true, windows: [5.4, 8.6], door: 2.6 });
    f.stop(-12, -17, 11, -13, 12);
    f.box(X, 3.9, WALL - 0.2, 6, 6, 0.3, '#47525f');
    for (const s of [-1, 1]) f.box(X + s * 3.2, 3.6, WALL - 0.2, 0.4, 7.2, 0.5, '#26303a');
    f.box(X, 7.3, WALL + 0.4, 7, 0.4, 1.6, '#26303a');
    f.box(X, 7, WALL + 1, 2.4, 0.3, 0.5, '#5a3fd0');
    f.stop(X - 3.4, WALL - 0.5, X + 3.3, WALL, 8);
    this.small.position.set(X, 3.9, WALL + 0.02);
    this.large.position.copy(this.small.position);
    this.large.visible = false;
    this.light = new Mesh(new CylinderGeometry(0.9, 3, 3.4, 4, 1, true).rotateY(Math.PI / 4), new MeshBasicMaterial({ color: '#8f7bff', transparent: true, opacity: 0.22, side: DoubleSide, depthWrite: false }));
    this.light.position.set(X, 5.2, WALL + 1);
    this.light.scale.z = 0.4;
    this.light.visible = false;
    this.label = new Sign(3.2, 0.6, t.label, { back: '#edc35a', max: 0.64, weight: 700 }, 120);
    this.label.position.set(X + 1, 1.62, WALL + 0.06);
    // What the lantern says, on a board on the right.
    f.box(5, 4.4, WALL - 0.16, 7.6, 3.6, 0.16, '#26203a');
    for (const x of [1.6, 8.4]) f.box(x, 2, WALL - 0.2, 0.26, 4, 0.3, '#47525f');
    f.stop(1.2, WALL - 0.5, 8.7, WALL - 0.1, 7);
    this.result = new Sign(7, 1, '', { color: '#ffd98a', max: 0.72, weight: 700 }, 120);
    this.result.position.set(5, 5.3, WALL);
    const name = new Sign(7, 0.5, t.strength, { color: '#b9a8ff', max: 0.72, weight: 600 }, 120);
    name.position.set(5, 4.2, WALL);
    f.box(5, 3.4, WALL - 0.04, 6.6, 0.7, 0.06, '#47525f');
    this.bar = box(6.4, 0.5, 0.1, '#8dff9a', 0.6);
    const mark = box(0.08, 0.9, 0.12, '#ffd24a', 0.6);
    mark.position.set(5 - 3.2 + (CERTAIN / FULL) * 6.4, 3.4, WALL + 0.04);
    f.add(this.small, this.large, this.light, this.label, this.result, name, this.bar, mark);
    this.fill(0);
    // The belt, with parcels on it.
    f.box(8.8, 0.7, -4.6, 2, 0.3, 5.6, '#26303a');
    for (const z of [-7, -4.6, -2.2]) f.box(8.8, 0.3, z, 1.8, 0.6, 0.3, '#47525f');
    for (const [z, c] of [[-6.4, '#c9a06a'], [-4.4, '#d0714f'], [-2.6, '#6c86b8']] as const) {
      f.box(8.8, 1.2, z, 1, 0.7, 1, c);
      f.box(8.8, 1.2, z, 0.16, 0.74, 1.04, '#fbf4e6');
    }
    f.stop(7.8, -7.4, 9.7, -1.9, 3);
    f.place();

    this.on = this.knob(-0.2, -6, t.on, '#8f7bff');
    this.changes = new Pick(f, ROW, 3.2, t.changes, t.change);
    const at = (x: number, label: string, color: string) => {
      const [a, b] = f.at(x, -5.8);
      return { x: a, z: b, label, color, reach: 10 };
    };
    this.buttons = new Buttons(game, f.floor, { made: at(-2.6, t.made, '#a583b5'), unknown: at(2.2, t.unknown, '#4a9c95') });
  }

  private fill(k: number): void {
    const wide = 6.4 * Math.min(1, Math.max(0.004, k));
    this.bar.scale.x = wide / 6.4;
    this.bar.position.set(5 - 3.2 + wide / 2, 3.4, WALL + 0.03);
  }
  private put(dots: Dots, labelled: boolean): void {
    const big = dots.length > SIDE * SIDE * 3;
    this.small.visible = !big;
    this.large.visible = big;
    (big ? this.large : this.small).show(dots);
    this.now = dots;
    this.label.visible = labelled;
    this.light.visible = false;
    this.result.say('');
    this.fill(0);
  }
  /** Shines on the picture, measures, and lets go of it again. */
  private async shine(): Promise<void> {
    const { game, light } = this;
    const big = this.now.length > SIDE * SIDE * 3;
    const found = strength(this.now);
    this.measured.push(found);
    game.sound.lamp();
    light.visible = true;
    (big ? this.large : this.small).show(underLantern(this.now));
    await game.tween(0.9, (k) => this.fill((found / (big ? FULL * 3 : FULL)) * k));
    const there = found > CERTAIN;
    this.result.say(there ? t.found : t.none, { color: there ? '#8dff9a' : '#ffb3a0' });
    if (there) game.sound.good();
    else game.sound.putBack();
    await game.wait(1.1);
    light.visible = false;
    (big ? this.large : this.small).show(this.now);
  }

  protected override async lesson(): Promise<void> {
    if (this.done) return;
    const { game } = this;
    const [ship, cat] = [easel.paint(SHIP, 3), easel.paint(CAT, 5)];
    const painted = stamp(await ship.whole);
    this.put(painted, true);
    void this.tell('seal.intro');
    await this.pressed(this.on);
    await this.shine();
    await this.tell('seal.found');

    this.next(2, t.what);
    void this.tell('seal.changes');
    const left = new Set<Change>(CHANGES);
    while (left.size) {
      const how = await this.changes.next(...CHANGES.filter((c) => left.has(c)));
      left.delete(how);
      this.changes.hide();
      if (how === 'again') {
        this.put(painted, false);
        const again = easel.paint(SHIP, 31, 'first', 1, painted);
        for (let i = 0; i <= 24; i += 2) {
          const [dots] = await Promise.all([again.step(i), game.wait(0.06)]);
          this.put(dots, false);
        }
      } else this.put(changed(painted, how), how !== 'shot');
      game.sound.chop();
      await game.wait(0.5);
      await this.shine();
      await this.tellNow(`seal.${how}`);
    }

    this.next(3, t.belt);
    const belt: { dots: Dots; made: boolean }[] = [
      { dots: stamp(draw({ subject: 'rosa', held: 'cake', night: false }, makeRng(4))), made: true },
      { dots: draw({ subject: 'lighthouse', night: false }, makeRng(6)), made: false },
      { dots: await cat.whole, made: false },
    ];
    void this.tellNow('seal.belt');
    for (const [i, { dots, made }] of belt.entries()) {
      this.put(dots, false);
      game.sound.motor(0.5);
      await game.wait(0.5);
      await this.shine();
      while (((await this.buttons.press('made', 'unknown')) === 'made') !== made) {
        game.sound.no();
        await this.tellNow(made ? 'seal.isMade' : 'seal.isOpen');
      }
      game.sound.good();
      await this.tellNow((['seal.cake', 'seal.tower', 'seal.cat'] as const)[i]!);
    }

    this.next(4, t.last);
    this.put(stamp(photo('paper')), false);
    void this.tell('seal.paper');
    await this.pressed(this.on);
    await this.shine();
    game.sound.win();
    await this.tellNow('seal.solved');
    this.next(5, t.last);
    await this.quiz(text.four.quiz.seal, 0.5);
    game.finish(this);
  }
  override openWay(instantly: boolean): void {
    if (instantly) {
      this.put(stamp(photo('paper')), false);
      this.result.say(t.found, { color: '#8dff9a' });
      this.fill(1);
    }
    super.openWay(instantly);
  }
}
