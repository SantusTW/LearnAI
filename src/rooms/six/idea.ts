/** Six ideas fly as kites. Three questions let three of them go, and the player builds one of the others. */
import { Group, type Mesh, Vector3 } from 'three';
import { type Kind, KINDS } from '../../data/project.ts';
import type { LandLife } from '../../parts/land-life.ts';
import { box } from '../../parts/parts.ts';
import type { Frame } from '../../places/frame.ts';
import { PLOTS } from '../../places/openfield.ts';
import { LONGEST_NAME } from '../../save.ts';
import { text } from '../../text/lang.ts';
import type { Game, Thing } from '../../world/game.ts';
import { line, Paper } from '../../world/paper.ts';
import { Sign } from '../../world/signs.ts';
import { Place } from '../place.ts';

const t = text.six.idea;
type Bad = keyof typeof t.others;
type Idea = Kind | Bad;
type Ask = keyof typeof t.questions;
const ASKS = Object.keys(t.questions) as Ask[];
/** Which idea every question lets go. */
export const GOES: Record<Ask, Bad> = { again: 'speech', safe: 'skin', clear: 'happy' };
const SKY: Record<Idea, readonly [number, number, string]> = {
  kitchen: [-6.2, 8.3, '#e8743b'], speech: [0, 8.7, '#d9566b'], words: [6.2, 8.3, '#6c86b8'],
  skin: [-6.2, 4.9, '#4a9c95'], club: [0, 5.3, '#edb63a'], happy: [6.2, 4.9, '#a583b5'],
};
const FAR = -13.5;
const [W, H] = [4.5, 2.1];

class Kite {
  readonly group = new Group();
  readonly thing: Thing;
  /** Where it flies, in the middle. */
  readonly home: Vector3;
  private readonly string: Mesh;
  private readonly tail: Mesh[] = [];
  private readonly peg: Vector3;
  private readonly seed: number;
  free = false;

  constructor(f: Frame, idea: Idea, words: string, hint: () => string | null, use: () => void) {
    const [x, up, color] = SKY[idea];
    this.home = new Vector3(x, up, FAR);
    this.seed = x + up;
    // The strings of the upper ones run behind the lower ones.
    this.peg = new Vector3(x * 0.94, 0.4, FAR + (up > 7 ? -1.6 : 2.6));
    f.box(this.peg.x, 0.35, this.peg.z, 0.24, 0.7, 0.24, '#8d6247');
    f.round(this.peg.x, 0.62, this.peg.z, 0.5, 0.2, color);
    const back = box(W + 0.3, H + 0.3, 0.1, color);
    const paper = new Paper(W, H, { back: '#fffaf0', size: 0.2, middle: true, pad: 0.07 }, 100);
    paper.show([line(words, 'bold')]);
    paper.position.z = 0.07;
    this.group.add(back, paper);
    for (const s of [-1, 1]) {
      const wing = box(0.9, 0.9, 0.08, color);
      wing.position.set(s * (W / 2 + 0.1), 0, -0.02);
      wing.rotation.z = Math.PI / 4;
      this.group.add(wing);
    }
    for (let i = 0; i < 5; i++) {
      const bow = box(0.5 - i * 0.05, 0.16, 0.06, i % 2 ? '#fbf4e6' : color);
      this.tail.push(bow);
      this.group.add(bow);
    }
    this.string = box(0.035, 1, 0.035, '#fbf4e6');
    this.string.castShadow = false;
    f.add(this.group, this.string);
    this.thing = { name: idea, box: f.area(x, up - H / 2 - 0.3, FAR, W + 0.6, H + 0.6, 0.9), reach: 24, hint, use };
    f.game.things.add(this.thing);
  }
  move(time: number, calm: boolean): void {
    const k = calm ? 0 : 1;
    const { group, home, string, peg, seed } = this;
    if (!this.free) group.position.set(home.x + Math.sin(time * 0.7 + seed) * 0.16 * k, home.y + Math.sin(time * 1.1 + seed * 2) * 0.14 * k, home.z);
    group.rotation.set(-0.06, 0, Math.sin(time * 0.9 + seed) * 0.035 * k);
    this.tail.forEach((b, i) => b.position.set(Math.sin(time * 2.2 + seed - i * 0.8) * 0.14 * (i + 1) * k, -H / 2 - 0.4 - i * 0.34, -0.5));
    string.visible = !this.free && group.visible;
    if (!string.visible) return;
    const from = group.position.clone().add(new Vector3(0, -H / 2, -0.1));
    const way = peg.clone().sub(from);
    string.scale.y = way.length();
    string.position.copy(from).addScaledVector(way, 0.5);
    string.quaternion.setFromUnitVectors(new Vector3(0, 1, 0), way.normalize());
  }
}

export class IdeaPlace extends Place<LandLife> {
  override readonly pipAt = [-9.2, -4.6] as const;
  /** What is still there, also for the browser tests. */
  readonly kites: Record<Idea, Kite>;
  private readonly board: Paper;
  private readonly sign: Sign;
  private readonly signs = new Group();
  private readonly write: Thing;
  private asked: Ask | 'choose' | null = null;
  private picked: ((i: Idea) => void) | null = null;
  private named: ((name: string) => void) | null = null;

  constructor(game: Game, life: LandLife) {
    super(game, life, { id: 'idea', name: t.name, card: text.six.cards.idea, plot: PLOTS.idea, steps: 5, say: t.again });
    const f = this.frame;
    const words: Record<Idea, string> = { ...t.others, club: text.six.projects.club.idea, kitchen: text.six.projects.kitchen.idea, words: text.six.projects.words.idea };
    this.kites = Object.fromEntries((Object.keys(SKY) as Idea[]).map((i) => [i, new Kite(f, i, words[i], () => this.hint(i), () => this.click(i))])) as Record<Idea, Kite>;
    // A low board with the three questions.
    f.box(0, 1.35, -9.7, 8.2, 2.1, 0.16, '#8d6247', [-0.16, 0, 0]);
    for (const s of [-1, 1]) f.box(s * 3.6, 0.5, -9.9, 0.24, 1, 0.24, '#7c543b');
    f.stop(-4.2, -10.2, 4.1, -9.4, 4);
    this.board = new Paper(7.9, 1.8, { back: '#fbf4e6', size: 0.2, middle: true, pad: 0.05 }, 120);
    this.board.position.set(0, 1.36, -9.6);
    this.board.rotation.x = -0.16;
    f.add(this.board);
    // A basket, and some rolls of string.
    for (const [x, c] of [[8.2, '#d9566b'], [8.9, '#6c86b8'], [9.3, '#edb63a']] as const) f.round(x, 0.2, -3.6 - (x % 1), 0.5, 0.4, c);
    f.box(9.6, 0.3, -5.4, 1.2, 0.6, 1.2, '#b98d63');
    f.stop(8, -5.9, 9.9, -3.4, 2);
    f.place();
    // The empty sign that gets the name.
    for (const s of [-1, 1]) {
      const post = box(0.2, 2.2, 0.2, '#8d6247');
      post.position.set(s * 2, 1.1, 0);
      this.signs.add(post);
    }
    const plank = box(4.6, 1.3, 0.14, '#a5784a');
    plank.position.y = 2;
    this.sign = new Sign(4.3, 1.05, '…', { back: '#fbf4e6', max: 0.5, weight: 700 }, 130);
    this.sign.position.set(0, 2, 0.09);
    this.signs.add(plank, this.sign);
    this.signs.position.set(0, 0, -6.4);
    this.signs.visible = false;
    f.add(this.signs);
    this.write = { name: 'sign', box: f.area(0, 0, -6.4, 4.7, 2.7, 0.5), solid: true, reach: 10, hint: () => t.sign, use: () => this.askName() };
    game.everyFrame.add(() => {
      for (const k of Object.values(this.kites)) k.move(game.time, game.lessMovement);
    });
    this.showQuestions();
  }
  private hint(i: Idea): string | null {
    if (this.picked) return this.asked === 'choose' ? t.take : t.go;
    return this.done && KINDS.includes(i as Kind) && i !== this.life.project.kind ? t.take : null;
  }
  private click(i: Idea): void {
    const { picked } = this;
    if (picked) {
      this.picked = null;
      this.game.sound.button();
      picked(i);
    } else if (this.done) {
      // Whoever comes back may build something else.
      this.life.choose(i as Kind, text.six.projects[i as Kind].name);
      this.sign.say(this.life.project.name);
      this.game.sound.good();
    }
  }
  private pick(): Promise<Idea> {
    return new Promise((ok) => (this.picked = ok));
  }
  private showQuestions(now = 0): void {
    this.board.show(ASKS.map((a, i) => line(`${i + 1}. ${t.questions[a]}${i < now ? ' ✓' : ''}`, i < now ? 'gold' : i === now ? 'bold' : 'soft', { above: i ? 0.12 : 0 })));
  }

  /** The string is cut, and it flies away with the wind. */
  private async release(i: Idea): Promise<void> {
    const { game } = this;
    const k = this.kites[i];
    k.free = true;
    game.things.delete(k.thing);
    game.sound.gust();
    const from = k.group.position.clone();
    await game.tween(2.6, (p) => {
      k.group.position.set(from.x + p * 14 + Math.sin(p * 7) * 1.4, from.y + p * p * 34, from.z - p * 42);
    }, (p) => p * p);
    k.group.visible = false;
  }
  /** The other three come closer together. */
  private async gather(quick: boolean): Promise<void> {
    await Promise.all(KINDS.map((kind, i) => {
      const k = this.kites[kind];
      const from = k.home.clone();
      const to = new Vector3((i - 1) * 6.2, 5.6 + (i % 2) * 0.5, FAR);
      const end = () => (k.thing.box = this.frame.area(to.x, to.y - H / 2 - 0.3, to.z, W + 0.6, H + 0.6, 0.9));
      if (quick) {
        k.home.copy(to);
        end();
        return Promise.resolve();
      }
      return this.game.tween(1.4, (p) => void k.home.lerpVectors(from, to, p)).then(end);
    }));
  }

  private askName(): void {
    const { game } = this;
    game.sound.button();
    game.layer(() => game.ui.ask(t.title, t.label, t.ok, LONGEST_NAME, (name) => {
      game.play();
      if (!name) return;
      this.sign.say(name);
      game.sound.stamp();
      const { named } = this;
      this.named = null;
      if (named) named(name);
      else this.life.choose(this.life.project.kind, name);
    }));
  }
  private showSign(words: string): void {
    this.sign.say(words);
    this.signs.visible = true;
    this.game.things.add(this.write);
  }

  protected override async lesson(): Promise<void> {
    const { life } = this;
    if (this.done) {
      for (const bad of Object.values(GOES)) {
        this.kites[bad].group.visible = false;
        this.game.things.delete(this.kites[bad].thing);
      }
      await this.gather(true);
      this.showQuestions(3);
      this.showSign(life.project.name);
      return;
    }
    await this.tell('idea.intro');
    for (const [i, ask] of ASKS.entries()) {
      this.showQuestions(i);
      this.next(i + 1, t[ask]);
      void this.tell(`idea.${ask}`);
      this.asked = ask;
      for (;;) {
        const idea = await this.pick();
        if (idea === GOES[ask]) break;
        this.game.sound.no();
        await this.tellNow(`idea.${ask}.no`);
      }
      this.showQuestions(i + 1);
      const gone = this.release(GOES[ask]);
      await this.tellNow(`idea.${ask}.right`);
      await gone;
    }
    await this.gather(false);
    this.next(4, t.choose);
    this.asked = 'choose';
    void this.tellNow('idea.choose');
    const kind = (await this.pick()) as Kind;
    this.asked = null;
    this.game.sound.good();
    const kite = this.kites[kind];
    const from = kite.home.clone();
    void this.game.tween(1.2, (p) => void kite.home.set(from.x, from.y + Math.sin(p * Math.PI) * 1.2, from.z));
    this.next(5, t.naming);
    this.showSign('…');
    void this.tellNow('idea.chosen');
    const name = await new Promise<string>((ok) => (this.named = ok));
    life.choose(kind, name);
    await this.tellNow('idea.named');
    // The sign makes room for the question.
    this.game.things.delete(this.write);
    this.signs.visible = false;
    await this.quiz(text.six.quiz.idea);
    this.showSign(name);
    this.game.finish(this);
  }
}
