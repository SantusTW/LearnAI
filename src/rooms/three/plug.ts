/** The workshop: three robots and every tool. With a cable for each pair it gets a mess, with one common plug it does not. */
import { CatmullRomCurve3, CylinderGeometry, Group, Mesh, MeshLambertMaterial, TubeGeometry, Vector3 } from 'three';
import type { HarbourLife } from '../../parts/harbour-life.ts';
import { box } from '../../parts/parts.ts';
import { PLOTS } from '../../places/harbour.ts';
import { pack, text } from '../../text/lang.ts';
import type { Game } from '../../world/game.ts';
import { line, Paper } from '../../world/paper.ts';
import { Sign } from '../../world/signs.ts';
import { Berth } from './berth.ts';

const t = text.three.plug;
const h = pack.harbour.tools;
type ToolName = keyof typeof t.tools;
const TOOLS: readonly ToolName[] = ['telescope', 'crane', 'archive', 'post', 'clock', 'bell'];
/** How every tool introduces itself. The first four are the real ones that the AI of this chapter has used. */
const CARDS: Record<ToolName, { name: string; about: string; input?: Record<string, string> }> = { telescope: h.telescope, crane: h.move, archive: h.search, post: h.read, clock: t.about.clock, bell: t.about.bell };
const COLORS = ['#d0453a', '#3d8a84', '#8d6bb0'] as const;
const WALL = -9.5;
const LEFT = -7.2;
const RIGHT = 1.9;
const MID = -2.9;
const rowOf = (i: number) => 5.9 - i * 0.86;
const robotRow = (i: number) => 5.3 - i * 1.66;

interface Cable {
  mesh: Mesh<TubeGeometry, MeshLambertMaterial>;
  robot: number;
}

export class Plug extends Berth {
  override readonly pipAt = [10.2, -5.6] as const;
  /** What is connected, also for the browser tests. */
  readonly cables: Cable[] = [];
  private readonly sheet: Paper;
  private readonly count: Sign;
  private readonly tools: Record<string, Group> = {};
  private readonly strip = new Group();
  private readonly heads: Group[] = [];
  private readonly clear;
  /** What a click on a robot or a tool does, or null while nothing is to do. */
  private pick: ((name: string) => void) | null = null;
  private readonly used = new Set<string>();

  constructor(game: Game, life: HarbourLife) {
    super(game, life, { id: 'plug', name: t.name, card: text.three.cards.plug, plot: PLOTS.plug, steps: 5, say: t.first });
    const f = this.frame;
    f.house(-12, -17, 24, 6, 7, 'plank', 'slate', { flat: true });
    f.box(0, 7.3, -10.9, 24.6, 0.3, 0.5, '#26303a');
    f.stop(-12, -17, 11, -12, 12);
    // The wall with everything that wants to be connected.
    f.box(-2.9, 3.6, WALL - 0.24, 13.8, 6.5, 0.2, '#e8d9bb');
    f.box(-2.9, 6.92, WALL - 0.2, 14.2, 0.24, 0.36, '#3d6f86');
    for (const x of [-9.9, 4.1]) f.box(x, 3.5, WALL - 0.2, 0.3, 7, 0.36, '#3d6f86');
    f.stop(-10, WALL - 0.5, 4, WALL - 0.5, 8);
    COLORS.forEach((c, i) => this.robot(i, c));
    TOOLS.forEach((name, i) => this.tool(name, i));
    this.count = new Sign(3, 0.6, '', { back: '#26303a', color: '#edc35a', max: 0.68, weight: 700 }, 110);
    this.count.position.set(MID, 7.4, WALL - 0.02);
    f.add(this.count);

    // The card that a tool shows to the AI.
    f.box(8.1, 3.5, WALL - 0.2, 6.7, 4.5, 0.2, '#3d6f86');
    for (const x of [5, 11.2]) f.round(x, 2.9, WALL - 0.2, 0.3, 5.8, '#8a5f34');
    f.stop(5, WALL - 0.5, 11, WALL - 0.5, 8);
    this.sheet = new Paper(6.2, 4, { back: '#fbf4e6', size: 0.1, pad: 0.07 }, 130);
    this.sheet.position.set(8.1, 3.5, WALL - 0.06);
    f.add(this.sheet);

    // The strip with one plug for all of them.
    const bar = box(0.7, 6, 0.3, '#edc35a');
    bar.position.set(MID, 3.5, WALL);
    const name = new Sign(4.2, 0.56, t.strip_, { back: '#edc35a', max: 0.66, weight: 700 }, 110);
    name.position.set(MID, 0.62, WALL + 0.2);
    this.strip.add(bar, name);
    for (let i = 0; i < 9; i++) for (const s of [-1, 1]) {
      const hole = box(0.13, 0.2, 0.06, '#26303a');
      hole.position.set(MID + s * 0.2, 0.9 + i * 0.64, WALL + 0.16);
      this.strip.add(hole);
    }
    this.strip.visible = false;
    f.add(this.strip);
    // A workbench and some rolls of cable.
    f.box(-10.6, 0.9, -6.2, 1.6, 0.14, 3, '#b48450');
    for (const z of [-7.4, -5]) f.box(-10.6, 0.45, z, 1.4, 0.9, 0.16, '#8a5f34');
    for (const [z, c] of [[-7, '#d0453a'], [-6.2, '#3d8a84'], [-5.4, '#8d6bb0']] as const) f.round(-10.6, 1.14, z, 0.66, 0.3, c);
    f.stop(-11.4, -7.6, -10, -4.8, 2);

    this.clear = this.knob(-0.4, -5.4, t.away, '#c9443a');
    f.place();
    this.write();
  }

  private robot(i: number, color: string): void {
    const g = new Group();
    const put = (w: number, hi: number, d: number, c: string, x: number, y: number, z: number, glow = 0) => {
      const m = box(w, hi, d, c, glow);
      m.position.set(x, y, z);
      g.add(m);
    };
    put(1.9, 1.16, 0.5, color, 0, 0, 0, 0.18);
    for (const x of [-0.4, 0.4]) {
      put(0.34, 0.38, 0.1, '#fbf4e6', x, 0.14, 0.28, 0.5);
      put(0.14, 0.16, 0.06, '#26303a', x + 0.05, 0.12, 0.34);
    }
    put(0.7, 0.1, 0.06, '#26303a', 0, -0.3, 0.27);
    put(0.18, 0.14, 0.1, '#edc35a', 0, 0.48, 0.26, 0.5);
    // Every maker has thought of another plug.
    const socket = new Mesh(new CylinderGeometry(0.26, 0.26, 0.2, [3, 4, 14][i]!), new MeshLambertMaterial({ color: '#26303a' }));
    socket.rotation.x = Math.PI / 2;
    socket.position.set(1.1, 0, 0.1);
    g.add(socket);
    const name = new Sign(1.9, 0.4, t.robots[i]!, { color: '#26303a', max: 0.72, weight: 700 }, 110);
    name.position.set(0, -0.79, 0.04);
    g.add(name);
    g.position.set(LEFT - 1.1, robotRow(i), WALL + 0.06);
    this.heads.push(g);
    this.frame.add(g);
    this.clickable(`robot ${i + 1}`, t.robots[i]!, LEFT - 1.1, robotRow(i) - 0.65, 2.4, 1.3);
  }
  private tool(name: ToolName, i: number): void {
    const g = new Group();
    const back = box(2.1, 0.74, 0.24, '#fbf4e6', 0.25);
    const label = new Sign(1.9, 0.62, t.tools[name], { max: 0.56, weight: 700 }, 110);
    label.position.set(0.04, 0, 0.13);
    const socket = box(0.24, 0.24, 0.22, '#26303a');
    socket.position.set(-1.1, 0, 0);
    g.add(back, label, socket);
    g.position.set(RIGHT + 1.1, rowOf(i), WALL + 0.06);
    g.visible = i < 4;
    this.tools[name] = g;
    this.frame.add(g);
    this.clickable(name, t.tools[name], RIGHT + 1.1, rowOf(i) - 0.38, 2.4, 0.76);
  }
  private clickable(name: string, label: string, x: number, low: number, w: number, high: number): void {
    const { game, frame } = this;
    game.things.add({
      name, box: frame.area(x, low, WALL + 0.1, w, high, 0.5), reach: 17,
      hint: () => (this.pick && !this.used.has(name) && (this.tools[name]?.visible ?? true) && (name in this.tools || this.strip.visible) ? `${label}: ${t.connect}` : null),
      use: () => this.pick?.(name),
    });
  }

  private write(): void {
    this.count.say(t.count(this.cables.length));
  }
  private introduce(name: ToolName): void {
    const { name: called, about, input } = CARDS[name];
    this.sheet.show([line(t.card, 'soft', { size: 0.72 }), line(called, 'mark', { size: 1.3, above: 0.6 }), line(about, 'bold', { above: 0.5 }), ...(input ? [line(t.needs(Object.values(input).join(', ')), 'plain', { above: 0.5, size: 0.9 })] : [])]);
  }

  /** A cable grows from one point to another, with a belly in the middle. */
  private async lay(from: Vector3, to: Vector3, robot: number, color: string, quick = false): Promise<void> {
    const { game, cables } = this;
    const n = cables.length;
    const depth = 0.34 + (n % 6) * 0.13;
    const far = Math.abs(to.x - from.x);
    const mid = (k: number) => new Vector3(from.x + (to.x - from.x) * k, from.y + (to.y - from.y) * k - far * (0.07 + ((n * 7) % 5) * 0.014), WALL + depth);
    const curve = new CatmullRomCurve3([from, new Vector3(from.x + Math.sign(to.x - from.x) * 0.4, from.y, WALL + depth), mid(0.35), mid(0.65), new Vector3(to.x - Math.sign(to.x - from.x) * 0.4, to.y, WALL + depth), to]);
    const mesh = new Mesh(new TubeGeometry(curve, 40, 0.075, 6), new MeshLambertMaterial({ color }));
    mesh.castShadow = true;
    const all = mesh.geometry.index!.count;
    mesh.geometry.setDrawRange(0, 0);
    this.frame.add(mesh);
    cables.push({ mesh, robot });
    game.sound[quick ? 'key' : 'lamp']();
    this.write();
    await game.tween(quick ? 0.25 : 0.5, (k) => mesh.geometry.setDrawRange(0, Math.ceil((all * k) / 6) * 6));
  }
  private own(robot: number, tool: ToolName, quick = false): Promise<void> {
    const i = TOOLS.indexOf(tool);
    return this.lay(new Vector3(LEFT + 0.1, robotRow(robot) + 0.2 - (this.cables.length % 4) * 0.12, WALL + 0.2), new Vector3(RIGHT - 0.1, rowOf(i) + 0.18 - robot * 0.18, WALL + 0.2), robot, COLORS[robot]!, quick);
  }
  /** One cable to the strip in the middle. */
  private common(name: string, quick = false): Promise<void> {
    const robot = this.heads[Number(name.slice(6)) - 1] ? Number(name.slice(6)) - 1 : -1;
    const slot = 0.9 + (robot >= 0 ? 7.4 - robot * 2.4 : 8 - TOOLS.indexOf(name as ToolName) * 1.25) * 0.64;
    const end = new Vector3(MID + (robot >= 0 ? -0.3 : 0.3), slot, WALL + 0.2);
    const start = robot >= 0 ? new Vector3(LEFT + 0.1, robotRow(robot), WALL + 0.2) : new Vector3(RIGHT - 0.1, rowOf(TOOLS.indexOf(name as ToolName)), WALL + 0.2);
    return this.lay(start, end, robot, robot >= 0 ? COLORS[robot]! : '#47525f', quick);
  }
  /** Until all of these have been clicked. */
  private connect(names: readonly string[], lay: (name: string) => Promise<void>): Promise<void> {
    this.used.clear();
    for (const n of [...TOOLS, 'robot 1', 'robot 2', 'robot 3']) if (!names.includes(n)) this.used.add(n);
    const open = new Set(names);
    return new Promise((ok) => {
      this.pick = (name) => {
        if (!open.delete(name)) return;
        this.used.add(name);
        if (name in CARDS) this.introduce(name as ToolName);
        const laid = lay(name);
        if (open.size) return;
        this.pick = null;
        void laid.then(ok);
      };
    });
  }
  private async appear(name: ToolName): Promise<void> {
    const g = this.tools[name]!;
    g.visible = true;
    this.game.sound.lift();
    await this.game.tween(0.5, (k) => g.scale.setScalar(Math.max(0.01, k)));
  }
  private drop(): Promise<void> {
    const { game, cables } = this;
    const old = cables.splice(0);
    this.write();
    return game.tween(0.9, (k) => {
      old.forEach(({ mesh }, i) => {
        mesh.position.y = -k * k * (6 + (i % 4));
        mesh.rotation.z = k * 0.2 * (i % 2 ? 1 : -1);
      });
    }, (k) => k).then(() => {
      for (const { mesh } of old) {
        mesh.removeFromParent();
        mesh.geometry.dispose();
        mesh.material.dispose();
      }
    });
  }
  /** All robots can use everything now, and they are glad about it. */
  private async glad(): Promise<void> {
    const { game, heads } = this;
    await game.tween(0.9, (k) => heads.forEach((g, i) => (g.position.y = robotRow(i) + Math.abs(Math.sin(k * Math.PI * 2 + i)) * 0.16)));
    heads.forEach((g, i) => (g.position.y = robotRow(i)));
  }

  protected override async lesson(): Promise<void> {
    if (this.done) return;
    const { game } = this;
    void this.tell('plug.intro');
    let first = true;
    await this.connect(TOOLS.slice(0, 4), (name) => {
      if (first) void this.tellNow('plug.card');
      first = false;
      return this.own(0, name as ToolName);
    });
    void this.tell('plug.four');
    await game.wait(1.2);
    for (const r of [1, 2]) for (const name of TOOLS.slice(0, 4)) await this.own(r, name, true);
    game.sound.no();
    const told = this.tell('plug.mess');
    await game.wait(1.4);
    await this.appear('clock');
    for (const r of [0, 1, 2]) await this.own(r, 'clock');
    await told;

    this.next(2, t.clear);
    void this.tell('plug.idea');
    await this.pressed(this.clear);
    game.sound.shatter();
    await this.drop();
    this.strip.visible = true;
    await game.tween(0.5, (k) => this.strip.scale.set(1, Math.max(0.01, k), 1));

    this.next(3, t.strip);
    void this.tellNow('plug.strip');
    await this.connect(['robot 1', 'robot 2', 'robot 3', ...TOOLS.slice(0, 5)], (name) => this.common(name));
    game.sound.win();
    void this.glad();
    await this.tellNow('plug.done');

    this.next(4, t.extra);
    await this.appear('bell');
    void this.tell('plug.extra');
    await this.connect(['bell'], (name) => this.common(name));
    game.sound.ring();
    void this.glad();
    await this.tellNow('plug.one', 'plug.care');
    this.next(5, t.extra);
    await this.quiz(text.three.quiz.plug, 0.4);
    game.finish(this);
  }
  override openWay(instantly: boolean): void {
    if (instantly) {
      this.strip.visible = this.tools['clock']!.visible = this.tools['bell']!.visible = true;
      this.introduce('bell');
      for (const name of ['robot 1', 'robot 2', 'robot 3', ...TOOLS]) void this.common(name, true);
    }
    super.openWay(instantly);
  }
}
