/** Cards on slanted stands in front of the player. Each holds one piece of a request, or one answer. */
import { Group, type Mesh, type BoxGeometry, type MeshLambertMaterial } from 'three';
import type { Frame } from '../places/frame.ts';
import type { Thing } from '../world/game.ts';
import { line, Paper } from '../world/paper.ts';
import { box } from './parts.ts';

const HIGH = 0.95;
/** Every row of cards stands here, seen from the player's first step. */
export const ROW = -5.5;

export class Card3 {
  readonly thing: Thing;
  on = false;
  private readonly frame: Frame;
  private readonly body = new Group();
  private readonly rim: Mesh<BoxGeometry, MeshLambertMaterial>;
  private readonly paper: Paper;

  /** `hint` says what a click does, or null if nothing. */
  constructor(frame: Frame, x: number, z: number, wide: number, name: string, words: string, hint: (card: Card3) => string | null, click: (card: Card3) => void, high = HIGH, up = 0) {
    this.frame = frame;
    const post = box(0.24, 0.6 + up, 0.24, '#7c543b');
    post.position.set(0, 0.3 - up / 2, -0.05);
    const top = new Group();
    this.rim = box(wide + 0.16, high + 0.16, 0.1, '#8d6247');
    this.paper = new Paper(wide, high, { size: 0.26 / high, middle: true, pad: 0.06 }, 150);
    this.paper.position.z = 0.06;
    top.add(this.rim, this.paper);
    top.position.y = 0.86 + (high - HIGH) * 0.3;
    top.rotation.x = -0.5;
    this.body.add(post, top);
    this.body.position.set(x, up, z);
    frame.add(this.body);
    this.thing = { name, box: frame.area(x, up, z, wide + 0.2, 1.35 + Math.max(0, high - HIGH) * 0.6, 0.8), solid: true, reach: 9, hint: () => hint(this), use: () => click(this) };
    this.say(words);
    this.show(false);
  }

  /** With a `question` above it, if there is one. */
  say(words: string, question?: string): void {
    this.paper.show([...(question ? [line(question, 'soft', { size: 0.8 })] : []), line(words, 'bold', { above: question ? 0.15 : 0 })]);
  }
  /** Chosen cards have a golden frame and come a little closer. */
  choose(on: boolean): void {
    this.on = on;
    this.rim.material.color.set(on ? '#edc35a' : '#8d6247');
    this.rim.material.emissive.set(on ? '#edc35a' : '#000000');
    this.rim.material.emissiveIntensity = on ? 0.5 : 0;
    this.body.scale.setScalar(on ? 1.06 : 1);
    this.frame.game.stage.shadowsChanged();
  }
  show(on: boolean): void {
    this.body.visible = on;
    const { game } = this.frame;
    if (on) game.things.add(this.thing);
    else game.things.delete(this.thing);
    game.stage.shadowsChanged();
  }
}

/** A row of cards of which one can be picked at a time. */
export class Pick<N extends string> {
  private readonly cards: Record<N, Card3>;
  private picked: ((n: N) => void) | null = null;
  private frameOf: Frame;

  constructor(frame: Frame, z: number, wide: number, list: Record<N, string>, hint: string, at: (i: number, of: number) => number = (i, of) => (i - (of - 1) / 2) * (wide + 0.5), high?: number) {
    this.frameOf = frame;
    const names = Object.keys(list) as N[];
    this.cards = Object.fromEntries(names.map((n, i) => [n, new Card3(frame, at(i, names.length), z, wide, n, list[n], () => (this.picked ? hint : null), () => {
      const done = this.picked;
      if (!done) return;
      this.picked = null;
      frame.game.sound.button();
      this.mark(n);
      done(n);
    }, high)])) as Record<N, Card3>;
  }
  private get all(): [N, Card3][] {
    return Object.entries(this.cards) as [N, Card3][];
  }
  mark(name: N | null): void {
    for (const [n, c] of this.all) c.choose(n === name);
  }
  show(...names: N[]): void {
    for (const [n, c] of this.all) c.show(names.includes(n));
  }
  say(name: N, words: string): void {
    this.cards[name].say(words);
  }
  /** Shows these cards and waits until one is clicked. They stay where they are. */
  next(...names: N[]): Promise<N> {
    this.show(...names);
    this.mark(null);
    this.frameOf.game.sound.lift();
    return new Promise((ok) => (this.picked = ok));
  }
  hide(): void {
    this.picked = null;
    this.show();
  }
}
