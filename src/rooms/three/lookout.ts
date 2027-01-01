/** The lighthouse: an AI cannot look out of the window. It writes which tool it wants, and a program uses it: the player. */
import { CylinderGeometry, Group, Mesh, MeshBasicMaterial, MeshLambertMaterial } from 'three';
import { Pick, ROW } from '../../parts/cards.ts';
import type { HarbourLife } from '../../parts/harbour-life.ts';
import { box } from '../../parts/parts.ts';
import { orderOf, Slate } from '../../parts/slate.ts';
import { PLOTS } from '../../places/harbour.ts';
import type { Frame } from '../../places/frame.ts';
import { pack, text } from '../../text/lang.ts';
import { Boxes } from '../../world/boxes.ts';
import type { Game, Thing } from '../../world/game.ts';
import { line } from '../../world/paper.ts';
import { SEA } from '../../world/seaside.ts';
import { floatingSign } from '../../world/signs.ts';
import { Berth } from './berth.ts';

const t = text.three.lookout;
const h = pack.harbour;
export type Sky = 'storm' | 'clear';
type Tool = 'count' | 'telescope' | 'horn';
/** Where the storm stands, far out at sea, and where the telescope does, seen from the first step. */
const STORM = { x: -26, z: -188 } as const;
const SCOPE = { x: 8.4, z: -7.6 } as const;
/** How narrow the view through the telescope is, in degrees, and how long one looks. */
const NARROW = 15;
const LONG = 5;

export class Lookout extends Berth {
  override readonly pipAt = [-5.5, -4.7] as const;
  readonly slate: Slate;
  /** What was reported last, also for the browser tests. */
  told: Sky | null = null;
  looking = false;
  private readonly tools: Pick<Tool>;
  private readonly reports: Pick<Sky>;
  private readonly send;
  private readonly scope = new Group();
  private readonly tag;
  private looked: (() => void) | null = null;
  private readonly flash = new MeshBasicMaterial({ color: '#fff7c9', transparent: true, opacity: 0, fog: false });

  constructor(game: Game, life: HarbourLife) {
    super(game, life, { id: 'lookout', name: t.name, card: text.three.cards.lookout, plot: PLOTS.lookout, steps: 7, say: t.first });
    const f = this.frame;
    lighthouse(f, -9, -7.4);
    this.slate = new Slate(f, 0.3, -9.2, { wide: 9.4, high: 3.9, letters: 0.074 });
    this.storm();

    // The telescope on its three legs looks at the storm.
    const aim = Math.atan2(SCOPE.x - STORM.x, SCOPE.z - STORM.z);
    const tube = (long: number, wide: number, at: number, color: string) => {
      const m = new Mesh(new CylinderGeometry(wide / 2, wide / 2, long, 14), new MeshLambertMaterial({ color }));
      m.rotation.x = Math.PI / 2;
      m.position.z = at;
      m.castShadow = true;
      this.scope.add(m);
    };
    tube(1.5, 0.5, -0.5, '#edc35a');
    tube(0.9, 0.36, 0.6, '#d8a94a');
    tube(0.16, 0.6, -1.28, '#7c543b');
    tube(0.18, 0.44, 1.08, '#47525f');
    this.scope.position.set(SCOPE.x, 1.66, SCOPE.z);
    this.scope.rotation.set(0.09, aim, 0, 'YXZ');
    f.add(this.scope);
    for (const a of [0.5, 2.6, 4.7]) f.box(SCOPE.x + Math.sin(a) * 0.5, 0.8, SCOPE.z + Math.cos(a) * 0.5, 0.12, 1.75, 0.12, '#7c543b', [Math.cos(a) * -0.55, 0, Math.sin(a) * 0.55]);
    f.box(SCOPE.x, 0.07, SCOPE.z, 3, 0.14, 3, '#b48450');
    this.tag = floatingSign(h.tools.telescope.name, 0.52, { back: '#f7dc8c', weight: 700 });
    this.tag.position.set(SCOPE.x, 2.9, SCOPE.z);
    this.tag.visible = false;
    f.add(this.tag);
    const scope: Thing = {
      name: 'telescope', box: f.area(SCOPE.x, 0, SCOPE.z, 1.4, 2.1, 1.7), solid: true, reach: 13,
      hint: () => (this.looked ? t.through : null),
      use: () => void this.look(),
    };
    game.things.add(scope);

    this.tools = new Pick(f, ROW, 3, t.tools, t.take, (i) => -2.5 + i * 3.4);
    this.reports = new Pick(f, ROW, 4.8, { storm: h.results.storm, clear: h.results.clear }, t.tell, (i) => -1.6 + i * 5.2);
    this.send = this.knob(4.6, -5.4, text.two.board.send);
    f.place();
  }

  /** Dark clouds and lightning, so far away that only the telescope shows them well. */
  private storm(): void {
    const { game, frame } = this;
    const g = new Group();
    const b = new Boxes();
    const dark = ['#56606f', '#47525f', '#656f7d', '#3b4552'];
    for (let i = 0; i < 26; i++) {
      const a = i * 2.4;
      const far = Math.sqrt(i / 26);
      b.add(Math.cos(a) * far * 46, 34 + Math.sin(i * 1.7) * 5 + (1 - far) * 8, Math.sin(a) * far * 14, 17 + (i % 4) * 4, 7 + (i % 3) * 3, 12, dark[i % 4]!);
    }
    for (let i = 0; i < 90; i++) b.add(-42 + ((i * 37) % 84), 15, 2 + (i % 5) * 2, 0.13, 24, 0.13, '#aeb9c4', [0, 0, 0.16]);
    for (let i = 0; i < 18; i++) b.add(-44 + i * 5.2, 1.2 + (i % 3) * 0.5, 8 + (i % 4) * 4, 7, 2.2 + (i % 3), 1, i % 2 ? '#dfeeee' : '#3f83a3', [0, 0, (i % 2 ? 1 : -1) * 0.12]);
    g.add(b.build());
    // Curtains of rain, one behind the other.
    const rain = new MeshBasicMaterial({ color: '#6d7a89', transparent: true, opacity: 0.34, depthWrite: false });
    for (let i = 0; i < 9; i++) {
      const m = new Mesh(box(20, 34, 0.5, '#ffffff').geometry, rain);
      m.position.set(-38 + i * 9.5, 15, -3 + (i % 3) * 2);
      m.rotation.z = 0.16;
      g.add(m);
    }
    const bolts = [-13, 12].map((x) => {
      const bolt = new Group();
      for (const [dx, y, turn] of [[0, 27, 0.5], [2.4, 20, -0.7], [0.6, 13, 0.55], [2.2, 6.4, -0.35]] as const) {
        const m = new Mesh(box(1, 8.4, 1, '#ffffff').geometry, this.flash);
        m.position.set(x + dx, y, 14);
        m.rotation.z = turn;
        bolt.add(m);
      }
      g.add(bolt);
      return bolt;
    });
    g.position.set(STORM.x, SEA - frame.floor, STORM.z);
    frame.add(g);
    // One slow flash every few seconds, never a flicker.
    game.everyFrame.add(() => {
      const k = (game.time * 0.3) % 1;
      const now = Math.floor(game.time * 0.3) % 2;
      bolts.forEach((bolt, i) => (bolt.visible = i === now));
      this.flash.opacity = k < 0.34 ? Math.sin((k / 0.34) * Math.PI) ** 0.6 : 0;
    });
  }

  /** The eye goes to the telescope: the view gets narrow and everything comes near. */
  private async look(): Promise<void> {
    const done = this.looked;
    if (!done) return;
    this.looked = null;
    this.looking = true;
    this.tag.visible = false;
    const { game, frame } = this;
    const { player, stage, ui } = game;
    const [x, z] = frame.at(SCOPE.x, SCOPE.z);
    const [sx, sz] = frame.at(STORM.x, STORM.z);
    const [ex, ez] = frame.at(SCOPE.x + 0.28, SCOPE.z + 1.75);
    const yaw = Math.atan2(x - sx, z - sz);
    const pitch = Math.atan2(SEA + 14 - frame.floor - 1.6, Math.hypot(x - sx, z - sz));
    player.put(ex, frame.floor, ez, yaw, pitch);
    const wide = game.save.settings.angle;
    this.scope.visible = false;
    game.steady = NARROW / wide;
    ui.scope(true);
    game.sound.lamp();
    // The player can look around, but not away.
    const hold = () => {
      player.at.set(ex, frame.floor, ez);
      player.yaw = Math.max(yaw - 0.16, Math.min(yaw + 0.16, player.yaw));
      player.pitch = Math.max(pitch - 0.1, Math.min(pitch + 0.08, player.pitch));
    };
    game.everyFrame.add(hold);
    await game.tween(0.9, (k) => stage.setViewAngle(wide + (NARROW - wide) * k));
    game.sound.thunder();
    await game.wait(LONG / 2);
    game.sound.thunder();
    await game.wait(LONG / 2);
    game.everyFrame.delete(hold);
    ui.scope(false);
    stage.setViewAngle(wide);
    game.steady = 1;
    this.scope.visible = true;
    const [hx, hz] = frame.at(1.5, -1);
    player.put(hx, frame.floor, hz, frame.plot.yaw, 0.12);
    ui.blink();
    this.looking = false;
    done();
  }

  private async report(...from: Sky[]): Promise<Sky> {
    const sky = await this.reports.next(...from);
    this.told = sky;
    await this.slate.play(`sail-${sky}`, { from: 2 });
    return sky;
  }

  protected override async lesson(): Promise<void> {
    if (this.done) return;
    const { slate, life } = this;
    void this.tell('lookout.intro');
    slate.order(orderOf('sail'));
    await this.pressed(this.send);
    await slate.play('sail');
    await this.tellNow('lookout.blind');

    this.next(2, t.choose);
    for (;;) {
      if ((await this.tools.next('count', 'telescope', 'horn')) === 'telescope') break;
      this.game.sound.no();
      void this.tellNow('lookout.no');
    }
    life.pip.give('hands');
    this.game.sound.win();
    void life.pip.hop(3, 0.5);
    slate.clear();
    slate.note([line(t.has(`${h.tools.telescope.name}: ${h.tools.telescope.about}`), 'bold', { size: 1.1 })]);
    await this.tellNow('lookout.pip.hands');
    this.tools.hide();

    this.next(3, t.again);
    void this.tell('lookout.again');
    await this.pressed(this.send);
    await slate.play('sail-storm', { to: 2 });

    this.next(4, t.program);
    this.tag.visible = true;
    const looked = new Promise<void>((ok) => (this.looked = ok));
    void this.tellNow('lookout.order');
    await looked;

    this.next(5, t.report);
    void this.tellNow('lookout.report');
    const first = await this.report('storm', 'clear');
    await this.tellNow(...(first === 'storm' ? ['lookout.storm', 'lookout.tryClear'] as const : ['lookout.clear', 'lookout.tryStorm'] as const));
    this.reports.hide();

    this.next(6, t.other);
    const all = slate.entries;
    await this.turnBack((k) => slate.undo(Math.max(k, 2 / all.length)));
    const other = first === 'storm' ? 'clear' : 'storm';
    await this.report(other);
    await this.tellNow(other === 'storm' ? 'lookout.stormLast' : 'lookout.clearLast');
    this.reports.hide();
    this.next(7, t.other);
    await this.quiz(text.three.quiz.lookout, 0.4);
    this.game.finish(this);
  }
  override openWay(instantly: boolean): void {
    if (instantly) this.slate.now('sail-storm');
    super.openWay(instantly);
  }
}

/** Red and white, with a gallery and a big lamp on top. */
function lighthouse(f: Frame, x: number, z: number): void {
  f.round(x, 0.3, z, 5.4, 0.6, '#b3a898');
  const wide = [4.6, 4.2, 3.9, 3.6, 3.3];
  wide.forEach((w, i) => f.round(x, 0.6 + i * 2.1 + 1.05, z, w, 2.1, i % 2 ? '#fbf4e6' : '#c9443a'));
  const top = 0.6 + wide.length * 2.1;
  f.round(x, top + 0.12, z, 4.5, 0.24, '#47525f');
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2;
    f.box(x + Math.cos(a) * 2.1, top + 0.64, z + Math.sin(a) * 2.1, 0.09, 0.9, 0.09, '#47525f');
  }
  f.round(x, top + 1.1, z, 4.34, 0.08, '#47525f');
  f.light(x, top + 1.25, z, 1.7, 2, 1.7, '#fff0b8');
  for (const [dx, dz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]] as const) f.box(x + dx * 0.94, top + 1.25, z + dz * 0.94, 0.14, 2.2, 0.14, '#47525f');
  f.round(x, top + 2.45, z, 2.9, 0.3, '#c9443a');
  f.round(x, top + 2.8, z, 1.9, 0.5, '#c9443a');
  f.round(x, top + 3.2, z, 0.5, 0.5, '#edc35a');
  // A door with a step, windows, and a lifebelt.
  f.box(x + 0.5, 1.6, z + 2.16, 1.3, 2.2, 0.5, '#7c543b');
  f.box(x + 0.92, 1.55, z + 2.44, 0.12, 0.12, 0.08, '#edc35a');
  for (const up of [4.4, 7.2]) {
    f.box(x + 0.6, up, z + 1.86, 0.9, 1.2, 0.3, '#fbf4e6');
    f.light(x + 0.6, up, z + 2, 0.62, 0.9, 0.08);
  }
  f.round(x - 1.1, 2, z + 1.98, 1, 0.16, '#fbf4e6', [Math.PI / 2, 0, -0.5]);
  f.round(x - 1.1, 2, z + 2.02, 0.5, 0.18, '#c9443a', [Math.PI / 2, 0, -0.5]);
  f.stop(x - 2.5, z - 2.5, x + 2.4, z + 2.4, 12);
}
