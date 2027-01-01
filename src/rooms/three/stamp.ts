/** The harbour office: whoever has to say yes to everything stops reading. So: what may Pip do alone? */
import { CylinderGeometry, Group, Mesh, MeshLambertMaterial } from 'three';
import type { HarbourLife } from '../../parts/harbour-life.ts';
import { box } from '../../parts/parts.ts';
import { Buttons } from '../../parts/tools.ts';
import { PLOTS } from '../../places/harbour.ts';
import { text } from '../../text/lang.ts';
import type { Game } from '../../world/game.ts';
import { line, Paper } from '../../world/paper.ts';
import { Sign } from '../../world/signs.ts';
import { Berth } from './berth.ts';

const t = text.three.stamp;
/** The slip that sells the steamer, counted from 0. */
export const TRAP = 7;
const DESK = { x: -1.6, z: -8.4, up: 4 } as const;
type Choice = 'yes' | 'no' | 'alone' | 'ask';

export class Stamp extends Berth {
  override readonly pipAt = [-8, -5] as const;
  protected override readonly backAt = [-1.6, -5.4] as const;
  /** Whether the steamer was sold in the first round, also for the browser tests. */
  sold = false;
  /** The slip that lies there now. */
  slip = '';
  private readonly paper: Paper;
  private readonly head: Sign;
  private readonly sheet = new Group();
  private readonly mark: Sign;
  private readonly rubber = new Group();
  private readonly facts = new Group();
  private readonly tally: Sign;
  private readonly buttons: Buttons<Choice>;
  private readonly start;
  private readonly pile: Group[] = [];

  constructor(game: Game, life: HarbourLife) {
    super(game, life, { id: 'stamp', name: t.name, card: text.three.cards.stamp, plot: PLOTS.stamp, steps: 5, say: t.first });
    const f = this.frame;
    f.house(-12, -17, 24, 6, 7, 'mint', 'slate', { door: -9.4, windows: [5, 8, 11] });
    f.stop(-12, -17, 11, -12, 13);
    // A big board for the slips, with a clock above it.
    f.box(DESK.x, 3.95, DESK.z - 0.2, 7.2, 4.5, 0.2, '#7c543b');
    for (const s of [-1, 1]) f.box(DESK.x + s * 3.5, 3.1, DESK.z - 0.2, 0.3, 6.3, 0.36, '#3d6f86');
    f.stop(DESK.x - 3.6, DESK.z - 0.5, DESK.x + 3.5, DESK.z - 0.5, 7);
    this.paper = new Paper(6.2, 3.1, { back: '#fbf4e6', size: 0.15, middle: true, pad: 0.08 }, 130);
    this.head = new Sign(6.2, 0.5, '', { back: '#dfeaf0', max: 0.66, weight: 700 }, 120);
    this.head.position.set(0, 1.86, 0.01);
    this.mark = new Sign(2.9, 0.9, t.done.toUpperCase(), { color: '#c9443a', max: 0.8, weight: 700 }, 110);
    this.mark.position.set(1.3, -0.95, 0.03);
    this.mark.rotation.z = 0.16;
    this.sheet.add(this.paper, this.head, this.mark);
    this.sheet.position.set(DESK.x, DESK.up - 0.2, DESK.z);
    f.add(this.sheet);

    // The rubber stamp hangs above and comes down.
    const wood = (wide: number, high: number, y: number, color: string) => {
      const m = new Mesh(new CylinderGeometry(wide / 2, wide / 2, high, 14), new MeshLambertMaterial({ color }));
      m.position.y = y;
      m.castShadow = true;
      this.rubber.add(m);
    };
    wood(0.5, 1.1, 1.2, '#8a5f34');
    wood(0.8, 0.5, 1.9, '#b48450');
    wood(1.7, 0.4, 0.5, '#b48450');
    wood(1.6, 0.2, 0.22, '#c9443a');
    this.rubber.rotation.x = Math.PI / 2;
    this.rest();
    f.add(this.rubber);

    // What is known, on the right.
    const wall = box(5, 4.1, 0.2, '#3d6f86');
    wall.position.set(0, 0, -0.14);
    const sheet = new Paper(4.6, 3.7, { back: '#fff7d6', size: 0.1, pad: 0.07 }, 130);
    sheet.show([line(t.know, 'bold', { size: 1.1 }), ...t.facts.map((x, i) => line(x, 'plain', { above: i ? 0.3 : 0.7, bullet: 'dot' as const }))]);
    this.facts.add(wall, sheet);
    this.facts.position.set(6.2, 3.7, DESK.z - 0.06);
    this.facts.visible = false;
    f.add(this.facts);
    for (const x of [3.9, 8.5]) f.box(x, 2.7, DESK.z - 0.3, 0.26, 5.4, 0.26, '#8a5f34');
    f.stop(3.9, DESK.z - 0.5, 8.5, DESK.z - 0.5, 7);
    this.tally = new Sign(7.2, 0.5, '', { back: '#26303a', color: '#edc35a', max: 0.64, weight: 700 }, 110);
    this.tally.position.set(DESK.x, 1.42, DESK.z + 0.02);
    this.tally.visible = false;
    f.add(this.tally);

    // A desk with the slips that still have to be read, and the post box.
    f.box(-7.4, 0.94, -8.3, 2.8, 0.14, 1.6, '#b48450');
    for (const x of [-8.5, -6.3]) f.box(x, 0.45, -8.3, 0.2, 0.9, 1.4, '#8a5f34');
    f.round(-8.4, 1.3, -8.5, 0.16, 0.6, '#47525f');
    f.light(-8.3, 1.66, -8.4, 0.5, 0.24, 0.5, '#fff0b8');
    f.stop(-8.8, -9, -6, -7.6, 2);
    for (let i = 0; i < 10; i++) {
      const g = new Group();
      g.add(box(0.9, 0.05, 0.64, i % 2 ? '#fbf4e6' : '#e9dcc0'));
      g.position.set(-7 + (i % 3) * 0.04, 1.05 + i * 0.06, -8.2);
      g.rotation.y = (i * 0.37) % 0.3;
      this.pile.push(g);
      f.add(g);
    }

    const at = (x: number, label: string, color: string) => {
      const [a, b] = f.at(x, -5.6);
      return { x: a, z: b, label, color, reach: 10 };
    };
    this.buttons = new Buttons(game, f.floor, { yes: at(-3.7, t.yes, '#3f9a5f'), no: at(0.6, t.no, '#c9443a'), alone: at(-3.9, t.alone, '#4a9c95'), ask: at(0.8, t.ask, '#c9443a') });
    this.start = this.knob(-1.6, -5.4, text.three.start);
    f.place();
    this.sheet.visible = this.rubber.visible = false;
  }

  private rest(): void {
    this.rubber.position.set(DESK.x + 2.1, DESK.up + 3.1, DESK.z + 0.5);
  }
  private show(words: string, head: string, may = true): void {
    this.slip = words;
    this.mark.visible = false;
    this.sheet.visible = true;
    this.head.say(head);
    this.paper.show(may ? [line(t.may, 'soft', { size: 0.8 }), line(words.endsWith('?') ? words : `${words}?`, 'bold', { above: 0.2 })] : [line(words, 'bold')]);
  }
  /** A new slip slides in from the left. */
  private async lay(words: string, head: string, left: number, may = true): Promise<void> {
    const { game, sheet } = this;
    this.pile.forEach((p, i) => (p.visible = i < left));
    this.show(words, head, may);
    game.sound.type();
    await game.tween(0.22, (k) => {
      sheet.position.x = DESK.x - 5 * (1 - k);
      sheet.scale.setScalar(0.2 + 0.8 * k);
    });
  }
  private async press(): Promise<void> {
    const { game, rubber } = this;
    rubber.visible = true;
    const from = rubber.position.clone();
    const over = from.clone().set(DESK.x + 1.3, DESK.up - 1.15, DESK.z + 1.9);
    const down = over.clone().setZ(DESK.z + 0.1);
    await game.tween(0.12, (k) => rubber.position.lerpVectors(from, over, k));
    await game.tween(0.1, (k) => rubber.position.lerpVectors(over, down, k), (k) => k * k);
    game.sound.stamp();
    this.mark.visible = true;
    await game.tween(0.2, (k) => rubber.position.lerpVectors(down, from, k));
  }
  private async away(): Promise<void> {
    const { game, sheet } = this;
    await game.tween(0.18, (k) => {
      sheet.position.x = DESK.x + 6 * k;
      sheet.scale.setScalar(1 - k * 0.9);
    });
    sheet.visible = false;
  }

  /** Ten slips, one after the other. Number eight is the one that matters. */
  private async flood(): Promise<void> {
    for (const [i, words] of t.flood.entries()) {
      await this.lay(words, t.slips(i + 1, t.flood.length), t.flood.length - 1 - i);
      const yes = (await this.buttons.press('yes', 'no')) === 'yes';
      if (i === TRAP) this.sold = yes;
      if (yes) await this.press();
      else this.game.sound.putBack();
      await this.away();
    }
  }
  private async sort(): Promise<void> {
    for (const [i, job] of t.jobs.entries()) {
      await this.lay(job.says, t.slips(i + 1, t.jobs.length), 0);
      for (;;) {
        const alone = (await this.buttons.press('alone', 'ask')) === 'alone';
        if (alone === job.alone) break;
        this.game.sound.no();
        await this.tellNow(alone ? 'stamp.free' : 'stamp.strict');
      }
      if (!job.alone) await this.press();
      this.game.sound.good();
      await this.game.wait(0.25);
      if (i < t.jobs.length - 1) await this.away();
    }
  }
  private async day(): Promise<void> {
    const { game, life } = this;
    let small = 0;
    this.tally.visible = true;
    for (const [i, { says, right }] of t.day_.entries()) {
      // The small things happen by themselves.
      const from = small;
      void life.pip.hop(3, 0.3);
      await game.tween(1.8, (k) => {
        const now = Math.round(from + (9 + i) * k);
        if (now === small) return;
        small = now;
        game.sound.type();
        this.tally.say(t.small(small));
      }, (k) => k);
      await this.lay(says, t.slips(i + 1, t.day_.length), 0, false);
      for (;;) {
        const yes = (await this.buttons.press('yes', 'no')) === 'yes';
        if (yes === right) {
          if (yes) await this.press();
          break;
        }
        game.sound.no();
        await this.tellNow(yes ? 'stamp.missed' : 'stamp.fine');
      }
      game.sound.good();
      if (!right) await this.tellNow(i ? 'stamp.caught2' : 'stamp.caught');
      await this.away();
    }
  }

  protected override async lesson(): Promise<void> {
    if (this.done) return;
    const { game } = this;
    void this.tell('stamp.intro');
    await this.pressed(this.start);
    await this.flood();
    this.sheet.position.x = DESK.x;
    this.sheet.scale.setScalar(1);
    this.show(t.flood[TRAP]!, t.slips(TRAP + 1, t.flood.length));
    this.mark.visible = this.sold;
    if (this.sold) game.sound.horn();
    else game.sound.win();
    await this.tellNow(this.sold ? 'stamp.sold' : 'stamp.noticed');

    this.next(2, text.three.crane.splashed);
    void this.tell('stamp.back');
    await this.turnBack((k) => {
      this.pile.forEach((p, i) => (p.visible = i < (1 - k) * 10));
      if (k < 0.5) this.sheet.visible = false;
    });
    this.next(3, t.sort);
    void this.tellNow('stamp.sort');
    await this.sort();
    await this.tellNow('stamp.lock');
    await this.away();

    this.next(4, t.day);
    this.facts.visible = true;
    game.sound.lift();
    void this.tell('stamp.day');
    await this.day();
    game.sound.win();
    await this.tellNow('stamp.done');
    this.next(5, t.day);
    await this.quiz(text.three.quiz.stamp, 0.4);
    game.finish(this);
  }
  override openWay(instantly: boolean): void {
    if (instantly) {
      this.facts.visible = this.rubber.visible = true;
      this.pile.forEach((p) => (p.visible = false));
      this.show(t.day_[1]!.says, t.slips(2, 3), false);
      this.mark.visible = true;
    }
    super.openWay(instantly);
  }
}
