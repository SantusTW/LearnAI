/** The doors open, but first only for three people. What they say becomes praise, a new test, or something for later. */
import { Group, type Sprite, Vector3 } from 'three';
import { Card3, Pick } from '../../parts/cards.ts';
import { Helper } from '../../parts/helper.ts';
import type { LandLife } from '../../parts/land-life.ts';
import { box } from '../../parts/parts.ts';
import { rosaLook } from '../../parts/party.ts';
import { DRESSES, dressOf, Townsperson, type Who } from '../../parts/people.ts';
import { Figure } from '../../parts/pip.ts';
import { PLOTS } from '../../places/openfield.ts';
import { text, type VoiceId } from '../../text/lang.ts';
import type { Game } from '../../world/game.ts';
import { LOW } from '../../world/land.ts';
import { line, Paper } from '../../world/paper.ts';
import { floatingSign, Sign } from '../../world/signs.ts';
import { Place } from '../place.ts';

const t = text.six.market;
type How = keyof typeof t.how;
export type Label = keyof typeof t.labels;
type Todo = keyof typeof t.todo;
/** The three sentences that are true. */
export const HONEST: readonly Label[] = ['ai', 'wrong', 'ask'];
/** In two rows, from left to right. */
const ORDER: readonly Label[] = ['never', 'ai', 'person', 'wrong', 'best', 'ask'];
/** Who comes, and what to do with what they say. */
export const VISITS = [['rosa', 'thanks'], ['mayor', 'case'], ['guest', 'later']] as const satisfies readonly (readonly [string, Todo])[];
const CROWD: readonly Who[] = ['young', 'nurses', 'sailor', 'parents', 'old', 'student', 'shops', 'far', 'doctor', 'couple', 'olga', 'judge'];
const DOOR = -12.4;

export class Market extends Place<LandLife> {
  override readonly pipAt = [-9.6, -2.6] as const;
  /** What stands on the label, also for the browser tests. */
  readonly stuck: Label[] = [];
  private readonly how: Pick<How>;
  private readonly todo: Pick<Todo>;
  private readonly cards: Record<Label, Card3>;
  private readonly label: Paper;
  private readonly note: Paper;
  private readonly noteBoard = new Group();
  private readonly doors: Group[] = [];
  private readonly visitors: Record<(typeof VISITS)[number][0], Figure>;
  private readonly people: { body: Townsperson; mark: Sprite; from: Vector3; to: Vector3 }[] = [];
  private readonly opener;
  private readonly welcome = new Sign(3.4, 0.7, t.welcome, { back: '#edc35a', max: 0.6, weight: 700 }, 110);
  private choose: ((l: Label) => void) | null = null;

  constructor(game: Game, life: LandLife) {
    super(game, life, { id: 'market', name: t.name, card: text.six.cards.market, plot: PLOTS.market, steps: 4, say: t.first });
    const f = this.frame;
    // A light hall with a wide door.
    const wall = (x: number, w: number) => {
      f.box(x, 2.6, DOOR - 0.2, w, 5.2, 0.4, '#f6e7c8');
      f.box(x, 0.3, DOOR + 0.06, w, 0.6, 0.2, '#c9b48a');
    };
    wall(-6.9, 9.8);
    wall(6.9, 9.8);
    f.box(0, 4.5, DOOR - 0.2, 4.2, 1.4, 0.4, '#f6e7c8');
    for (const s of [-1, 1]) {
      f.box(s * 2.05, 1.95, DOOR, 0.24, 3.9, 0.5, '#8d6247');
      f.box(s * 11.9, 2.6, DOOR - 0.2, 0.4, 5.4, 0.7, '#8d6247');
    }
    f.box(0, 3.86, DOOR, 4.3, 0.24, 0.5, '#8d6247');
    for (let i = 0; i < 24; i++) f.box(-11.5 + i, 5.4, DOOR + 0.5, 1, 0.14, 2.2, i % 2 ? '#fbf4e6' : '#4a9c95', [0.3, 0, 0]);
    f.box(0, 1.9, DOOR - 1.8, 4.2, 3.8, 0.2, '#ffe9b8');
    f.light(0, 3.4, DOOR - 1.5, 2, 0.2, 0.2, '#fff0c4');
    for (const x of [-8.6, -4.6]) {
      f.box(x, 2.5, DOOR + 0.04, 2.3, 1.9, 0.1, '#8d6247');
      f.light(x, 2.5, DOOR + 0.1, 2, 1.6, 0.06, '#fff0c9');
      f.box(x, 2.5, DOOR + 0.16, 0.1, 1.6, 0.06, '#8d6247');
    }
    f.stop(-12.4, DOOR - 2.4, 12.3, DOOR + 0.2, 9);
    // The counter with the helper on it.
    f.box(0, 0.55, -9.4, 3.4, 1.1, 1.4, '#c99a63');
    f.box(0, 1.14, -9.4, 3.7, 0.12, 1.7, '#fbf4e6');
    f.stop(-1.8, -10.2, 1.7, -8.7, 3);
    for (const x of [-10.9, 10.7]) {
      f.round(x, 0.4, -8.4, 1.2, 0.8, '#d0714f');
      f.box(x, 1.2, -8.4, 1.1, 1, 1.1, '#84b865', [0, 0.5, 0]);
      f.box(x + 0.2, 1.8, -8.2, 0.4, 0.3, 0.4, '#e58fa6');
      f.stop(x - 0.5, -8.9, x + 0.5, -7.9, 3);
    }
    // The label, to the right of the door.
    f.box(6.7, 2.7, DOOR + 0.08, 5, 2.9, 0.12, '#8d6247');
    this.label = new Paper(4.7, 2.6, { back: '#fbf4e6', size: 0.12 }, 130);
    this.label.position.set(6.7, 2.7, DOOR + 0.18);
    f.add(this.label);
    this.welcome.position.set(0, 4.5, DOOR + 0.06);
    this.welcome.visible = false;
    f.add(this.welcome);
    f.place();
    for (const s of [-1, 1]) {
      const door = new Group();
      const leaf = box(1.9, 3.7, 0.14, '#4a9c95');
      leaf.position.x = -s * 0.95;
      const pane = box(1.1, 1.4, 0.16, '#ffe9b8', 0.2);
      pane.position.set(-s * 0.95, 0.7, 0);
      const grip = box(0.12, 0.4, 0.3, '#edc35a');
      grip.position.set(-s * 1.66, -0.1, 0.06);
      door.add(leaf, pane, grip);
      door.position.set(s * 1.92, 1.88, DOOR + 0.02);
      f.add(door);
      this.doors.push(door);
    }
    const helper = new Helper(game, 0.85);
    helper.wear(new Set(['list', 'page', 'tool', 'human', 'example']));
    helper.group.position.set(0, 1.2, -9.4);
    f.add(helper.group);

    // What a visitor says can be read again here.
    const back = box(6.6, 1.7, 0.14, '#8d6247');
    this.note = new Paper(6.3, 1.4, { back: '#fbf4e6', size: 0.2, middle: true }, 120);
    this.note.position.z = 0.08;
    this.noteBoard.add(back, this.note);
    this.noteBoard.position.set(0, 4.5, DOOR + 1.7);
    this.noteBoard.visible = false;
    f.add(this.noteBoard);

    this.how = new Pick(f, -5.5, 4.4, t.how, t.open);
    this.todo = new Pick(f, -5.2, 4.4, t.todo, t.decide);
    this.cards = Object.fromEntries(ORDER.map((l, i) => [l, new Card3(f, -4.2 + (i % 3) * 4.2, i < 3 ? -6.7 : -4.5, 3.8, l, t.labels[l], () => (this.choose ? t.stick : null), () => {
      const { choose } = this;
      this.choose = null;
      game.sound.button();
      choose?.(l);
    }, undefined, i < 3 ? 0.95 : 0)])) as Record<Label, Card3>;
    this.opener = this.knob(0, -5.6, t.doorsButton, '#4a9c95');

    const figure = (who: 'rosa' | 'mayor' | 'guest') => {
      const [x, z] = f.at(11.4, 0.6);
      const look = who === 'rosa' ? { color: '#e09aa0', name: 'Rosa' } : who === 'mayor' ? { color: DRESSES.mayor.coat, name: text.speakers.mayor, person: true } : { color: '#a583b5', name: text.speakers.guest };
      const p = new Figure(game, { ...look, size: 1.15, speaks: who }).put(x, LOW, z);
      if (who === 'rosa') p.wear(...rosaLook());
      if (who === 'mayor') p.wear(...dressOf('mayor'));
      p.group.visible = false;
      return p;
    };
    this.visitors = { rosa: figure('rosa'), mayor: figure('mayor'), guest: figure('guest') };
    CROWD.forEach((who, i) => {
      const side = i % 2 ? 1 : -1;
      const body = new Townsperson(who);
      const from = new Vector3(side * (12 + (i % 3)), 0, 2 - i * 0.4);
      const to = new Vector3(side * (2.9 + Math.floor(i / 2) * 1.25), 0, -8.6 + (i % 3) * 0.9);
      body.group.position.copy(from);
      const mark = floatingSign('?', 0.8, { color: '#d0453a', max: 1, weight: 700 }, 96, 0.8);
      mark.position.y = 2.3;
      body.group.add(mark);
      body.group.visible = false;
      f.add(body.group);
      this.people.push({ body, mark, from, to });
    });
    game.everyFrame.add((dt) => {
      for (const p of this.people) if (p.body.group.visible) p.body.update(dt, game.time, game.lessMovement);
    });
    this.showLabel();
  }

  private showLabel(): void {
    this.label.show([line(this.life.project.name, 'bold', { size: 1.3 }), ...this.stuck.map((l, i) => line(t.labels[l], 'plain', { above: i ? 0.3 : 0.5 }))]);
  }
  private async swing(open: boolean, instantly = false): Promise<void> {
    this.welcome.visible = open;
    const turn = (k: number) => this.doors.forEach((d, i) => (d.rotation.y = (i ? 1 : -1) * (open ? k : 1 - k) * 1.9));
    if (instantly) return turn(1);
    this.game.sound.door();
    await this.game.tween(0.9, turn);
  }
  /** The whole crowd comes, or goes away again. */
  private async rush(come: boolean, asks: boolean, instantly = false): Promise<void> {
    const { game } = this;
    for (const p of this.people) {
      p.body.group.visible = true;
      p.mark.visible = asks;
      p.body.up = false;
    }
    const go = (k: number) => {
      for (const { body, from, to } of this.people) {
        const [a, b] = come ? [from, to] : [to, from];
        const { position } = body.group;
        position.lerpVectors(a, b, k);
        position.y = Math.abs(Math.sin(k * 16 + a.x)) * 0.14 * (1 - k);
        body.group.rotation.y = come && k > 0.95 ? Math.atan2(-position.x, -9.4 - position.z) : Math.atan2(b.x - a.x, b.z - a.z);
      }
    };
    if (instantly) go(1);
    else {
      for (let i = 0; i < 5; i++) game.sound.hop(0.2 + i * 0.1);
      await game.tween(come ? 1.7 : 1.5, go);
    }
    if (!come) for (const p of this.people) p.body.group.visible = false;
  }

  private async labels(): Promise<void> {
    const { game } = this;
    for (const l of ORDER) this.cards[l].show(true);
    while (this.stuck.length < HONEST.length) {
      const l = await new Promise<Label>((ok) => (this.choose = ok));
      if (!HONEST.includes(l)) {
        game.sound.no();
        await this.tellNow('market.lie');
        continue;
      }
      this.stuck.push(l);
      this.cards[l].show(false);
      game.sound.stamp();
      this.showLabel();
    }
    for (const l of ORDER) this.cards[l].show(false);
  }
  private async visit(who: (typeof VISITS)[number][0], right: Todo, i: number): Promise<void> {
    const { game, frame: f } = this;
    const v = this.visitors[who];
    v.group.visible = true;
    await v.walk([f.at(7.5, -3), f.at(3.3, -8.2)], 6);
    v.face(...f.at(0, -9.4));
    game.sound.greet();
    await game.wait(0.7);
    v.face(...f.at(0, 0));
    const id = `market.${who}.visit` as VoiceId;
    this.say = t.visitor(i + 1);
    await this.tellNow(id);
    this.say = `${t.visitor(i + 1)}: ${t.what}`;
    void this.tell('market.what');
    while ((await this.todo.next('thanks', 'case', 'later')) !== right) {
      game.sound.no();
      void this.tellNow('market.think');
    }
    game.sound.good();
    this.todo.hide();
    if (right === 'case') {
      this.note.show([line(t.nine, 'bold')]);
      this.noteBoard.visible = true;
      game.sound.stamp();
    }
    await this.tellNow(`market.${right}`);
    void v.walk([f.at(7.5 - i * 0.2, -3.4 - i), f.at(8.4 + (i % 2) * 1.2, -4.2 - i * 1.3)], 5).then(() => v.face(...f.at(0, -7)));
  }

  protected override async lesson(): Promise<void> {
    const { game } = this;
    if (this.done) {
      this.stuck.push(...HONEST);
      this.showLabel();
      void this.swing(true, true);
      void this.rush(true, false, true);
      return;
    }
    await this.tell('market.intro');
    if ((await this.how.next('all', 'three')) === 'all') {
      this.how.hide();
      await this.swing(true);
      const all = this.rush(true, true);
      game.sound.rumble(1.4);
      await all;
      game.sound.no();
      await this.tellNow('market.all');
      await this.rush(false, true);
      await this.swing(false);
      await this.how.next('three');
    }
    this.how.hide();
    game.sound.good();
    this.next(2, t.label);
    void this.tellNow('market.three');
    await this.labels();
    game.sound.win();
    await this.tellNow('market.labelled');
    this.next(3, t.visitor(1));
    for (const [i, [who, todo]] of VISITS.entries()) await this.visit(who, todo, i);
    this.next(4, t.doors);
    void this.tell('market.doors');
    await this.pressed(this.opener);
    this.noteBoard.visible = false;
    await this.swing(true);
    await this.rush(true, false);
    for (const p of this.people) p.body.up = true;
    game.sound.cheer();
    void game.wait(3.2).then(() => {
      for (const p of this.people) p.body.up = false;
    });
    await this.tellNow('market.open');
    await this.quiz(text.six.quiz.market);
    game.finish(this);
  }
}
