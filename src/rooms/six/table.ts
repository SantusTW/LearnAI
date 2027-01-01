/** The last test: two experts talk, the friends get lost, and the player explains with things from the whole journey. */
import { Group, type Sprite } from 'three';
import { isKnown, partsOf, wordsKnown } from '../../data/expert-words.ts';
import { LOST, type Lost, type Thing as Aid, THINGS } from '../../data/project.ts';
import { Pick } from '../../parts/cards.ts';
import type { LandLife } from '../../parts/land-life.ts';
import { box } from '../../parts/parts.ts';
import { rosaLook } from '../../parts/party.ts';
import { catLook, DRESSES, dressOf } from '../../parts/people.ts';
import { Figure, type FigureLook } from '../../parts/pip.ts';
import { PLOTS } from '../../places/openfield.ts';
import { pack, text, type VoiceId } from '../../text/lang.ts';
import type { Game } from '../../world/game.ts';
import { LOW } from '../../world/land.ts';
import { line, Paper, type Run } from '../../world/paper.ts';
import { floatingSign, Sign } from '../../world/signs.ts';
import { Place } from '../place.ts';

const t = text.six.table;
type Guest = Lost['who'];
type Ask = keyof typeof t.questions | 'enough';
const ASKS = ['know', 'next', 'start'] as const;
const ANSWERS = { know: 'table.ada.know', next: 'table.theo.next', start: 'table.ada.start' } as const satisfies Record<(typeof ASKS)[number], VoiceId>;
/** Everybody sits behind the table and looks at the player. */
const SEATS: Record<Guest | 'ada' | 'theo', number> = { rosa: -5.9, copycat: -3.7, ada: -1.25, theo: 1.25, boss: 3.8, mayor: 6.1 };
const NAMES: Record<Guest, string> = { rosa: text.speakers.rosa, mayor: t.mayor, copycat: text.speakers.copycat, boss: t.boss };
const TABLE = -7.4;
const SHELF = 10.6;

/** The Know-It-All, as small as everybody else here. */
function knowLook() {
  const at = (w: number, h: number, d: number, c: string, x: number, y: number, z: number) => {
    const m = box(w, h, d, c);
    m.position.set(x, y, z);
    return m;
  };
  return [
    at(1.3, 0.08, 1.3, '#26303a', 0, 1.4, 0), at(0.8, 0.2, 0.8, '#26303a', 0, 1.28, 0), at(0.05, 0.4, 0.05, '#edc35a', 0.5, 1.22, 0.5),
    ...[-0.22, 0.22].flatMap((x) => [at(0.4, 0.06, 0.05, '#26303a', x, 1.05, 0.56), at(0.4, 0.06, 0.05, '#26303a', x, 0.74, 0.56), at(0.06, 0.34, 0.05, '#26303a', x - 0.17, 0.9, 0.56), at(0.06, 0.34, 0.05, '#26303a', x + 0.17, 0.9, 0.56)]),
    at(0.94, 0.16, 0.06, '#cf9455', 0, 0.56, 0.49),
  ];
}

/** A small model of something from an earlier chapter. About one metre high. */
function aid(id: Aid): Group {
  const g = new Group();
  const put = (w: number, h: number, d: number, c: string, x: number, y: number, z: number, glow = 0) => {
    const m = box(w, h, d, c, glow);
    m.position.set(x, y, z);
    g.add(m);
    return m;
  };
  if (id === 'knob') {
    put(0.9, 0.9, 0.2, '#47525f', 0, 0.5, 0);
    put(0.6, 0.6, 0.2, '#cf9455', 0, 0.5, 0.14).rotation.z = Math.PI / 4;
    put(0.1, 0.34, 0.08, '#fbf4e6', 0.1, 0.62, 0.27).rotation.z = -0.6;
  } else if (id === 'hill') {
    for (let i = 0; i < 4; i++) put(1.1 - i * 0.24, 0.2, 0.9 - i * 0.18, i % 2 ? '#8aa95c' : '#9dbb78', -0.05 * i, 0.1 + i * 0.2, 0);
    put(0.16, 0.16, 0.16, '#cf9455', 0.42, 0.28, 0.3);
  } else if (id === 'spotlight') {
    put(0.1, 0.5, 0.1, '#47525f', 0, 0.25, 0);
    put(0.5, 0.44, 0.6, '#26303a', 0, 0.68, -0.04).rotation.x = -0.3;
    put(0.38, 0.32, 0.1, '#ffd766', 0, 0.6, 0.28, 0.9).rotation.x = -0.3;
  } else if (id === 'shelf') {
    put(1.1, 0.08, 0.4, '#8d6247', 0, 0.3, 0);
    for (const [i, c] of ['#a8483a', '#3d6f78', '#c99433', '#5f7f4c'].entries()) put(0.18, 0.44 + (i % 2) * 0.08, 0.3, c, -0.36 + i * 0.24, 0.58, 0);
    put(0.44, 0.16, 0.3, '#6c86b8', -0.66, 0.1, 0.12).rotation.z = 0.5;
  } else if (id === 'letter') {
    put(1, 0.66, 0.06, '#fbf4e6', 0, 0.5, 0);
    for (const s of [-1, 1]) put(0.62, 0.04, 0.03, '#b9532f', s * 0.24, 0.62, 0.05).rotation.z = s * 0.5;
    put(0.16, 0.16, 0.04, '#d0453a', 0, 0.46, 0.05);
  } else if (id === 'plug') {
    put(0.5, 0.5, 0.4, '#fbf4e6', 0, 0.45, 0);
    for (const s of [-1, 1]) put(0.1, 0.34, 0.1, '#edc35a', s * 0.14, 0.86, 0);
    put(0.14, 0.3, 0.14, '#26303a', 0, 0.12, 0);
  } else if (id === 'bottle') {
    put(0.4, 0.6, 0.4, '#8fc9b4', 0, 0.32, 0);
    put(0.18, 0.26, 0.18, '#8fc9b4', 0, 0.74, 0);
    put(0.2, 0.14, 0.2, '#b48450', 0, 0.92, 0);
    put(0.24, 0.4, 0.06, '#fbf4e6', 0, 0.32, 0.2);
  } else if (id === 'stamp') {
    put(0.5, 0.18, 0.5, '#d0453a', 0, 0.12, 0);
    put(0.16, 0.4, 0.16, '#8d6247', 0, 0.4, 0);
    put(0.34, 0.24, 0.34, '#8d6247', 0, 0.68, 0);
  } else if (id === 'noise') {
    put(1, 0.9, 0.08, '#8d6247', 0, 0.5, 0);
    for (let i = 0; i < 25; i++) {
      const [x, y] = [i % 5, Math.floor(i / 5)];
      // Still noise on the left, and already a picture on the right.
      const c = x < 3 ? ['#3b3b44', '#e8e4da', '#8a8790', '#c9605a', '#5a8f9c'][(i * 7 + y * 3) % 5]! : y > 2 ? '#8fc4dc' : '#8aa95c';
      put(0.17, 0.15, 0.03, c, -0.34 + x * 0.17, 0.2 + y * 0.15, 0.05);
    }
  } else {
    put(1.1, 0.24, 0.3, '#26303a', 0, 0.34, 0);
    for (let i = 0; i < 4; i++) put(0.18, 0.18, 0.18, i === 2 ? '#e0483c' : '#57d977', -0.39 + i * 0.26, 0.56, 0, 0.8);
  }
  return g;
}

export class Table extends Place<LandLife> {
  override readonly pipAt = [-7.6, -3.4] as const;
  /** Who is lost right now, also for the browser tests. */
  lost: Lost | null = null;
  readonly explained: Aid[] = [];
  private readonly people: Record<keyof typeof SEATS, Figure>;
  private readonly mark: Sprite;
  private readonly board: Paper;
  private readonly boardGroup = new Group();
  private readonly asks: Pick<Ask>;
  private helped: (() => void) | null = null;

  constructor(game: Game, life: LandLife) {
    super(game, life, { id: 'table', name: t.name, card: text.six.cards.table, plot: PLOTS.table, steps: 3, say: t.first });
    const f = this.frame;
    // A long table with a cloth, cups and a cake.
    f.box(0, 0.94, TABLE, 15, 0.1, 1.7, '#fbf4e6');
    f.box(0, 0.8, TABLE, 14.6, 0.2, 1.5, '#b48450');
    for (const x of [-6.8, -2.3, 2.3, 6.8]) for (const dz of [-0.55, 0.55]) f.box(x, 0.38, TABLE + dz, 0.18, 0.76, 0.18, '#8a5f34');
    for (let i = 0; i < 15; i++) f.box(-7 + i, 0.84, TABLE + 0.86, 0.94, 0.16, 0.03, i % 2 ? '#e58fa6' : '#fbf4e6');
    for (const x of Object.values(SEATS)) {
      f.round(x + 0.5, 1.08, TABLE + 0.3, 0.26, 0.2, '#4a9c95');
      f.round(x - 0.35, 1.01, TABLE + 0.2, 0.5, 0.04, '#f3e8d2');
      f.box(x, 0.46, TABLE - 1.75, 1.2, 0.1, 0.8, '#c99a63');
      f.box(x, 0.96, TABLE - 2.15, 1.2, 1, 0.1, '#c99a63');
    }
    f.round(0, 1.14, TABLE - 0.2, 0.9, 0.3, '#f7e3c0');
    f.round(0, 1.34, TABLE - 0.2, 0.6, 0.2, '#e58fa6');
    f.light(0, 1.54, TABLE - 0.2, 0.08, 0.2, 0.08, '#ffdf98');
    for (const x of [-4.8, 4.9]) {
      f.round(x, 1.1, TABLE - 0.3, 0.24, 0.3, '#6c86b8');
      for (let i = 0; i < 4; i++) f.box(x - 0.14 + (i % 2) * 0.26, 1.4, TABLE - 0.4 + (i >> 1) * 0.24, 0.2, 0.2, 0.2, ['#f2c84b', '#e58fa6', '#fbf4e6', '#e8743b'][i]!);
    }
    f.stop(-7.6, TABLE - 2.2, 7.5, TABLE + 0.9, 4);
    // The shelf with ten things, on the right.
    for (const up of [0.6, 2.1]) f.box(SHELF + 0.3, up, -6.6, 1.3, 0.12, 9, '#a5784a');
    f.box(SHELF + 0.9, 1.9, -6.6, 0.12, 3.8, 9.1, '#8d6247');
    for (const z of [-11.1, -2.1]) f.box(SHELF + 0.3, 1.9, z, 1.4, 3.8, 0.14, '#8d6247');
    f.box(SHELF + 0.3, 3.8, -6.6, 1.5, 0.16, 9.4, '#4a9c95');
    f.stop(SHELF - 0.3, -11.2, SHELF + 1, -2, 5);
    const head = new Sign(8.6, 0.56, t.shelf, { color: '#fbf4e6', back: '#4a9c95', max: 0.6, weight: 700 }, 110);
    head.rotation.y = -Math.PI / 2;
    head.position.set(SHELF - 0.48, 3.56, -6.6);
    f.add(head);
    THINGS.forEach((id, i) => this.place(id, i));
    f.place();

    const sit = (who: keyof typeof SEATS, look: FigureLook, wear: Parameters<Figure['wear']>) => {
      const [x, z] = f.at(SEATS[who], TABLE - 1.7);
      const p = new Figure(game, { size: 1.15, speaks: who, ...look }).put(x, LOW + 0.34, z, f.plot.yaw).wear(...wear);
      return p;
    };
    this.people = {
      rosa: sit('rosa', { color: '#e09aa0', name: 'Rosa' }, rosaLook()),
      copycat: sit('copycat', { color: '#7a68a6', name: text.speakers.copycat }, catLook()),
      ada: sit('ada', { color: DRESSES.ada.coat, name: 'Ada', person: true }, dressOf('ada')),
      theo: sit('theo', { color: DRESSES.theo.coat, name: 'Theo', person: true }, dressOf('theo')),
      boss: sit('boss', { color: '#8796a8', name: text.speakers.boss, person: true }, knowLook()),
      mayor: sit('mayor', { color: DRESSES.mayor.coat, person: true }, dressOf('mayor')),
    };
    for (const who of ['rosa', 'mayor', 'copycat', 'boss'] as const) game.things.add({
      name: who, box: f.area(SEATS[who], 0.9, TABLE - 1.6, 1.7, 2.4, 1.4), reach: 13,
      hint: () => (this.lost?.who !== who ? null : game.held?.kind === 'aid' ? t.give(game.held.name) : t.giveNothing),
      use: () => this.give(who),
    });
    this.mark = floatingSign('?', 1.1, { color: '#d0453a', back: '#fffaf0', max: 0.86, weight: 700 }, 110, 1);
    this.mark.visible = false;
    f.add(this.mark);

    // The talk itself, as in the train.
    const back = box(12.6, 2.9, 0.16, '#47525f');
    this.board = new Paper(12.2, 2.5, { back: '#26303a', color: '#fbf4e6', soft: '#8b95a1', size: 0.14 }, 100);
    this.board.position.z = 0.1;
    this.boardGroup.add(back, this.board);
    for (const s of [-1, 1]) {
      const post = box(0.24, 6.4, 0.24, '#47525f');
      post.position.set(s * 6.4, -1.8, -0.1);
      this.boardGroup.add(post);
    }
    this.boardGroup.position.set(0, 4.9, -11.2);
    this.boardGroup.visible = false;
    f.add(this.boardGroup);
    this.asks = new Pick(f, -4.4, 3.9, { ...t.questions, enough: t.enough }, t.say);
  }

  private place(id: Aid, i: number): void {
    const { game, frame: f } = this;
    const [z, up] = [-3.2 - (i % 5) * 1.7, i < 5 ? 2.16 : 0.66];
    const o = aid(id);
    const home = () => {
      o.position.set(SHELF + 0.2, up, z);
      o.rotation.set(0, -Math.PI / 2, 0);
      o.scale.setScalar(0.92);
      f.add(o);
      game.stage.shadowsChanged();
    };
    home();
    const name = new Sign(1.6, 0.3, t.things[id], { back: '#fbf4e6', max: 0.66, weight: 700 }, 170);
    name.rotation.y = -Math.PI / 2;
    name.position.set(SHELF - 0.38, up - 0.14, z);
    f.add(name);
    game.things.add({
      name: `aid ${id}`, box: f.area(SHELF + 0.1, up - 0.25, z, 1, 1.3, 1.6), reach: 9,
      hint: () => (this.explained.includes(id) || game.held?.id === id || this.done || !this.lost ? null : `${t.take}: ${t.things[id]}`),
      use: () => game.take({ kind: 'aid', id, name: t.things[id], object: o, size: 0.34, putBack: home }),
    });
  }
  /** Puts something in front of the one who was lost. */
  private settle(id: Aid, who: Guest): void {
    const item = this.game.release();
    if (!item) return;
    const o = item.object;
    const mine = LOST.filter((l) => l.who === who).findIndex((l) => l.thing === id);
    o.position.set(SEATS[who] - 0.5 + mine * 0.62, 0.99, TABLE - 0.35 + (mine % 2) * 0.3);
    o.rotation.set(0, 0, 0);
    o.scale.setScalar(0.5);
    this.frame.add(o);
    this.game.stage.shadowsChanged();
  }
  private give(who: Guest): void {
    const { game, lost } = this;
    const { held } = game;
    if (!lost || lost.who !== who || held?.kind !== 'aid') return;
    if (held.id !== lost.thing) {
      game.sound.no();
      game.dropHeld();
      void this.tellNow('table.wrong');
      return;
    }
    this.explained.push(lost.thing);
    this.settle(lost.thing, who);
    this.lost = null;
    this.mark.visible = false;
    game.sound.good();
    this.helped?.();
  }

  /** The line that is heard right now. Words from places the player has not been to are still noise. */
  private show(i: number): void {
    const l = pack.expert.talk[i]!;
    const { done } = this.game.save;
    const { known, of } = wordsKnown(done);
    const runs: Run[] = partsOf(l.text).map((p) => ({ text: p.text, ink: p.word ? (isKnown(p.word, done) ? 'gold' : 'noise') : 'plain' }));
    this.board.show([line(t.words(known.length, of), 'soft', { size: 0.8 }), { runs: [{ text: `${text.rides.who[l.who]}: `, ink: 'soft' }, ...runs], above: 0.3 }]);
  }
  private async help(l: Lost): Promise<void> {
    const { game } = this;
    const p = this.people[l.who];
    this.next(2, t.lost(NAMES[l.who]));
    this.lost = l;
    this.mark.position.set(SEATS[l.who], 3.7, TABLE - 1.6);
    this.mark.visible = true;
    void p.hop(2, 0.35);
    const ok = new Promise<void>((done) => (this.helped = done));
    await this.tellNow(`table.${l.who}.${l.word}` as VoiceId);
    await ok;
    void p.hop(2, 0.5);
    await this.tellNow(`table.${l.who}.${l.thing}` as VoiceId);
    this.say = t.first;
    await game.wait(0.3);
  }

  protected override async lesson(): Promise<void> {
    const { game } = this;
    if (this.done) return;
    game.guide.prepare('radio.');
    await this.tell('table.intro', 'table.ada.hello', 'table.theo.hello');
    this.boardGroup.visible = true;
    for (let i = 0; i < pack.expert.talk.length; i++) {
      this.show(i);
      await this.tell(`radio.${i + 1}` as VoiceId);
      for (const l of LOST) if (l.after === i + 1) await this.help(l);
    }
    await this.tell('table.ada.well', 'table.theo.turn');
    this.boardGroup.visible = false;
    this.next(3, t.ask);
    for (let asked = 0; ; asked++) {
      const ask = await this.asks.next(...ASKS, ...(asked ? (['enough'] as const) : []));
      if (ask === 'enough') break;
      await this.tellNow(ANSWERS[ask]);
    }
    this.asks.hide();
    game.sound.win();
    await this.tellNow('table.win');
    game.finish(this);
  }
}
