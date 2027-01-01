/** The test of chapter 4: a shell game. First the right tool shows the fake, then it hides among the others, and one has to follow it. */
import { Group, type Mesh, type MeshLambertMaterial } from 'three';
import { easel } from '../../ai/easel.ts';
import { makeRng } from '../../ai/rng.ts';
import { stamp, underLantern } from '../../ai/seal.ts';
import { type Dots, draw, SIDE } from '../../data/drawings.ts';
import { Pick, ROW } from '../../parts/cards.ts';
import { box } from '../../parts/parts.ts';
import { Photo } from '../../parts/photo.ts';
import { type Figure, makePip } from '../../parts/pip.ts';
import type { StudioLife } from '../../parts/studio-life.ts';
import { PLOTS } from '../../places/studio.ts';
import { text } from '../../text/lang.ts';
import { Crowd, type Seat } from '../../world/crowd.ts';
import { Decor } from '../../world/decor.ts';
import type { Game, Thing } from '../../world/game.ts';
import { line, Paper } from '../../world/paper.ts';
import { Sign } from '../../world/signs.ts';
import { Place } from '../place.ts';

const t = text.four.copycat;
export type Tool = keyof typeof t.tools;
const TOOLS = Object.keys(t.tools) as Tool[];
/** Which tool sees through which trick. */
export const RIGHT: readonly Tool[] = ['lantern', 'source', 'back', 'word'];
/** Where the suspects stand, seen from the first step. */
const LINE = -8.6;
/** How often two of them change places in every round, and how long one change takes. */
const SWAPS = [[4, 0.7], [5, 0.58], [6, 0.5], [7, 0.44]] as const;

interface Suspect {
  /** The one to click at the end: the fake, or in the last round the real Pip. */
  wanted: boolean;
  x: number;
  thing: Thing;
  show: (on: boolean) => void;
  move: (x: number, z: number) => void;
  /** 0 shows its front, 1 its back. */
  turn: (k: number) => void;
  glow: (k: number) => void;
  /** What the tool shows about it. */
  note: Sign;
}

export class Copycat extends Place<StudioLife> {
  override readonly pipAt = [9.4, -2.6] as const;
  /** How often the player clicked the wrong one, also for the browser tests. */
  fooled = 0;
  /** The suspects of this round, in the order of the beginning. */
  suspects: Suspect[] = [];
  private readonly tools: Pick<Tool>;
  private readonly head: Sign;
  private readonly score: Sign;
  private readonly start;
  private readonly crowd: Crowd;
  private click: ((s: Suspect) => void) | null = null;
  private readonly rounds: Suspect[][] = [];
  private readonly pips: Figure[] = [];
  private readonly pictures: Photo[] = [];

  constructor(game: Game, life: StudioLife) {
    super(game, life, { id: 'copycat', name: t.name, card: text.four.cards.copycat, plot: PLOTS.copycat, steps: 6, say: t.listen });
    const f = this.frame;
    // A stage with a curtain, and a small platform for the Copycat.
    for (let i = 0; i < 20; i++) f.box(-11.4 + i * 1.2, 4, -15 + (i % 2) * 0.24, 1.16, 8, 0.24, i % 2 ? '#5d4a80' : '#6d5a92');
    f.box(0, 8.1, -14.6, 24.6, 0.6, 1, '#edc35a');
    for (const s of [-1, 1]) f.box(s * 12, 4, -14.6, 0.8, 8.4, 1, '#edc35a');
    for (let i = 0; i < 26; i++) f.light(-12 + i * 0.96, 8.1, -14.04, 0.24, 0.24, 0.1, i % 2 ? '#ffd98a' : '#d08bff');
    f.stop(-12.4, -15.4, 12.2, -14.6, 11);
    f.box(0, 0.6, -12.9, 5, 1.2, 2, '#26203a');
    f.box(0, 1.22, -12.9, 5.2, 0.1, 2.2, '#edc35a');
    f.stop(-2.5, -13.9, 2.4, -12, 4);
    // A ring of light on the floor, where the suspects stand.
    f.box(0, 0.02, LINE, 15, 0.04, 4.4, '#8a5f34');
    for (const z of [-2.2, 2.2]) for (let i = 0; i < 16; i++) f.light(-7.5 + i, 0.08, LINE + z, 0.4, 0.08, 0.12, '#ffd98a');
    f.place();
    this.head = new Sign(9, 0.9, t.name, { back: '#26203a', color: '#d08bff', max: 0.64, weight: 700 }, 110);
    this.head.position.set(0, 6.6, -14.1);
    this.score = new Sign(9, 0.7, '', { back: '#26203a', color: '#8dff9a', max: 0.64, weight: 700 }, 110);
    this.score.position.set(0, 5.6, -14.1);
    this.score.visible = false;
    f.add(this.head, this.score);

    // An audience behind ropes on both sides.
    const d = new Decor(game, this, f.floor);
    const seats: Seat[] = [];
    for (const s of [-1, 1]) for (let i = 0; i < 7; i++) {
      const [x, z] = f.at(s * (10.6 + (i % 2) * 1), -4.4 - i * 1.25);
      seats.push({ x, up: 0, z, at: f.at(0, LINE) });
    }
    for (const s of [-1, 1]) f.stop(s > 0 ? 10 : -12, -13, s > 0 ? 11.8 : -10.2, -3.6, 4);
    this.crowd = new Crowd(d, seats, false);
    this.crew = d.finish([]);

    this.rounds = [this.makePictures(), this.makeNews(), this.makePhones(), this.makePips()];
    for (const r of this.rounds) for (const s of r) s.show(false);
    this.start = this.knob(0, -5.4, text.four.start, '#a583b5');
    this.tools = new Pick(f, ROW, 3.5, t.tools, t.use);
  }

  // --- the suspects --------------------------------------------------------------

  /** Something on a stand that can be turned around and glow. */
  private suspect(body: Group, rim: Mesh<never, MeshLambertMaterial> | null, x: number, wanted: boolean, high: number): Suspect {
    const f = this.frame;
    f.add(body);
    const note = new Sign(3, 0.66, '', { back: '#26303a', color: '#fbf4e6', max: 0.5, weight: 700 }, 130);
    note.visible = false;
    f.add(note);
    const s: Suspect = {
      wanted, x, note,
      show: (on) => (body.visible = on),
      move: (to, z) => {
        body.position.set(to, 0, z);
        note.position.set(to, high + 0.7, z + 0.1);
      },
      turn: (k) => (body.rotation.y = Math.PI * k),
      glow: (k) => {
        if (rim) rim.material.emissive.set('#b58bff').multiplyScalar(k);
      },
      thing: { name: `suspect ${x}`, box: f.area(x, 0, LINE, 2.4, high, 1.4), reach: 14, hint: () => (this.click ? t.this : null), use: () => this.click?.(s) },
    };
    s.move(x, LINE);
    return s;
  }
  private frameOn(front: Mesh, w: number, h: number): { body: Group; rim: Mesh<never, MeshLambertMaterial> } {
    const body = new Group();
    const rim = box(w + 0.3, h + 0.3, 0.12, '#8a5f34');
    rim.position.y = h / 2 + 1;
    front.position.set(0, h / 2 + 1, 0.07);
    const post = box(0.2, 1, 0.2, '#47525f');
    post.position.y = 0.45;
    const foot = box(1.2, 0.12, 0.9, '#47525f');
    foot.position.y = 0.06;
    body.add(rim, front, post, foot);
    return { body, rim: rim as unknown as Mesh<never, MeshLambertMaterial> };
  }
  private makePictures(): Suspect[] {
    return [-5.4, -1.8, 1.8, 5.4].map((x, i) => {
      const photo = new Photo(2.2, SIDE);
      this.pictures.push(photo);
      const { body, rim } = this.frameOn(photo, 2.2, 2.2);
      return this.suspect(body, rim, x, i === 2, 3.4);
    });
  }
  private makeNews(): Suspect[] {
    return [-4.2, 0, 4.2].map((x, i) => {
      const paper = new Paper(3, 2, { size: 0.16, middle: true, pad: 0.08 }, 120);
      paper.show([line(text.four.paper.name, 'soft', { size: 0.7 }), line(t.news[i]!, 'bold', { above: 0.2 })]);
      const { body, rim } = this.frameOn(paper, 3, 2);
      return this.suspect(body, rim, x, i === 2, 3.2);
    });
  }
  private makePhones(): Suspect[] {
    return [-4.2, 0, 4.2].map((x, i) => {
      const body = new Group();
      const put = (w: number, h: number, d: number, c: string, px: number, py: number, pz: number) => {
        const m = box(w, h, d, c);
        m.position.set(px, py, pz);
        body.add(m);
        return m;
      };
      const rim = put(1.9, 1.1, 1.3, '#9a3038', 0, 1.6, 0);
      put(2.3, 0.4, 0.6, '#47525f', 0, 2.4, 0);
      for (const s of [-0.95, 0.95]) put(0.5, 0.4, 0.7, '#47525f', s, 2.2, 0);
      put(0.9, 0.9, 0.1, '#fbf4e6', 0, 1.6, 0.66);
      put(1.6, 1.1, 1.1, '#6b4a3a', 0, 0.55, 0);
      return this.suspect(body, rim as unknown as Mesh<never, MeshLambertMaterial>, x, i === 1, 2.8);
    });
  }
  private makePips(): Suspect[] {
    const f = this.frame;
    return [-5.4, -1.8, 1.8, 5.4].map((x, i) => {
      const pip = makePip(this.game, ['voice', 'ears', 'hands', 'eyes'], 1.25, false);
      this.pips.push(pip);
      const s = this.suspect(new Group(), null, x, i === 1, 2.6);
      const { move } = s;
      s.show = (on) => (pip.group.visible = on);
      s.move = (to, z) => {
        move(to, z);
        const [a, b] = f.at(to, z);
        pip.put(a, f.floor, b, f.plot.yaw);
      };
      s.turn = () => {};
      s.glow = (k) => pip.group.scale.setScalar(1.25 * (1 + 0.14 * k));
      s.move(x, LINE);
      return s;
    });
  }

  // --- the game ------------------------------------------------------------------

  /** What the tool shows, and only for a moment. */
  private async reveal(round: number): Promise<void> {
    const { game, suspects } = this;
    const before = this.pictures.map((p) => p.dots);
    if (round === 0) this.pictures.forEach((p) => p.dots && p.show(underLantern(p.dots)));
    suspects.forEach((s, i) => {
      if (round > 0) {
        s.note.say(round === 1 ? t.sources[i]! : round === 2 ? t.calls[i]! : s.wanted ? `${text.four.call.wordsToo[this.life.secret]}!` : t.wrongWords[i > 1 ? i - 1 : i]!);
        s.note.visible = true;
      }
    });
    game.sound.lamp();
    const fake = suspects.find((s) => s.wanted)!;
    await game.tween(1.8, (k) => fake.glow(Math.abs(Math.sin(k * Math.PI * 2.5))), (k) => k);
    fake.glow(1);
    await game.wait(0.9);
    fake.glow(0);
    if (round === 0) this.pictures.forEach((p, i) => before[i] && p.show(before[i]!));
    for (const s of suspects) s.note.visible = false;
  }
  /** Two of them change places, again and again. */
  private async shuffle(swaps: number, seconds: number, seed: number): Promise<void> {
    const { game, suspects } = this;
    const rng = makeRng(seed);
    for (let n = 0; n < swaps; n++) {
      const a = suspects[Math.floor(rng() * suspects.length)]!;
      const others = suspects.filter((s) => s !== a);
      const b = others[Math.floor(rng() * others.length)]!;
      const [xa, xb] = [a.x, b.x];
      game.sound.toss();
      await game.tween(seconds, (k) => {
        const side = Math.sin(k * Math.PI) * 1.7;
        a.move(xa + (xb - xa) * k, LINE + side);
        b.move(xb + (xa - xb) * k, LINE - side);
      });
      a.x = xb;
      b.x = xa;
    }
    for (const s of suspects) s.thing.box = this.frame.area(s.x, 0, LINE, 2.4, 3, 1.4);
  }
  private async turn(to: number): Promise<void> {
    await this.game.tween(0.5, (k) => this.suspects.forEach((s) => s.turn(to ? k : 1 - k)));
  }
  private async round(n: number): Promise<void> {
    const { game, crowd } = this;
    this.suspects = this.rounds[n]!;
    this.head.say(`${t.round(n + 1, RIGHT.length)}: ${t.names[n]!}`);
    for (const s of this.suspects) {
      s.show(true);
      game.things.add(s.thing);
    }
    game.sound.lift();
    this.say = t.tool;
    await this.tellNow((['copycat.copycat.pictures', 'copycat.copycat.news', 'copycat.copycat.call', 'copycat.copycat.pip'] as const)[n]!);
    for (const gone = new Set<Tool>(); ;) {
      const tool = await this.tools.next(...TOOLS.filter((x) => !gone.has(x)));
      if (tool === RIGHT[n]) break;
      gone.add(tool);
      game.sound.no();
      await this.tellNow((['copycat.hint.picture', 'copycat.hint.news', 'copycat.hint.call', 'copycat.hint.pip'] as const)[n]!);
    }
    this.tools.hide();
    game.sound.good();
    void this.tellNow((['copycat.seal', 'copycat.source', 'copycat.back', 'copycat.word'] as const)[n]!);
    this.say = t.watch;
    const [swaps, seconds] = SWAPS[n]!;
    for (let tries = 0; ; tries++) {
      await this.reveal(n);
      await this.turn(1);
      await this.shuffle(Math.max(3, swaps - tries), seconds * (1 + tries * 0.15), 31 + n * 7 + tries);
      this.say = n === 3 ? t.clickPip : t.click;
      const chosen = await new Promise<Suspect>((ok) => (this.click = ok));
      this.click = null;
      await this.turn(0);
      if (chosen.wanted) {
        chosen.glow(1);
        break;
      }
      this.fooled++;
      crowd.sigh();
      game.sound.no();
      await this.tellNow('copycat.miss');
      this.say = t.watch;
    }
    crowd.cheer();
    game.sound.win();
    await this.tellNow((['copycat.copycat.ohPicture', 'copycat.copycat.ohNews', 'copycat.copycat.ohCall', 'copycat.copycat.ohPip'] as const)[n]!);
    for (const s of this.suspects) {
      s.glow(0);
      s.show(false);
      // The next ones stand in the same place.
      game.things.delete(s.thing);
    }
  }

  protected override async lesson(): Promise<void> {
    if (this.done) return;
    const { game, life, frame } = this;
    const [cx, cz] = frame.at(0, -12.9);
    life.cat.put(cx, frame.floor + 1.27, cz, frame.plot.yaw).group.visible = true;
    const rng = makeRng(14);
    const pictures: Dots[] = [draw({ subject: 'cat', night: false }, rng), draw({ subject: 'lighthouse', night: true }, rng), stamp(await easel.paint({ subject: 'lighthouse', held: 'nothing', night: false }, 12).whole), draw({ subject: 'ship', night: true }, rng)];
    this.pictures.forEach((p, i) => p.show(pictures[i]!));
    await this.tell('copycat.copycat.hello', 'copycat.intro');
    await this.pressed(this.start);
    for (let n = 0; n < RIGHT.length; n++) {
      this.next(n + 2, t.tool);
      if (n === 3) life.pip.group.visible = false;
      await this.here();
      await this.round(n);
      if (n === 3) life.pip.group.visible = true;
    }
    this.score.visible = true;
    this.score.say(t.score(this.fooled));
    this.next(6, t.listen);
    await this.tellNow('copycat.copycat.why', 'copycat.win');
    life.cat.group.visible = false;
    game.finish(this);
  }
  override openWay(instantly: boolean): void {
    if (instantly) this.head.say(t.played);
    super.openWay(instantly);
  }
}
