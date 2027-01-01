/** A garden path with three forks. At every fork, a question shows the way to the smallest tool that is enough. */
import { Group, type Mesh, type MeshLambertMaterial } from 'three';
import { type Job, JOB_IDS, type Tool, tooBig, TOOLS } from '../../data/project.ts';
import { Helper } from '../../parts/helper.ts';
import type { LandLife } from '../../parts/land-life.ts';
import { box } from '../../parts/parts.ts';
import { PLOTS } from '../../places/openfield.ts';
import { text } from '../../text/lang.ts';
import type { Game } from '../../world/game.ts';
import { line, Paper } from '../../world/paper.ts';
import { Sign } from '../../world/signs.ts';
import { Place } from '../place.ts';

const t = text.six.shed;
/** The four bays: from x0 to x1 and from z0 to z1, seen from the first step. */
export const BAYS: Record<Tool, readonly [x0: number, x1: number, z0: number, z1: number]> = {
  none: [-11, -7, -6, -1], chat: [7, 11, -10, -5], saved: [-11, -7, -16, -11], agent: [7, 11, -16, -11],
};
/** Where the path turns off, and to which sides. */
const FORKS = [{ z: -3.5, left: true }, { z: -7.5, right: true }, { z: -13.5, left: true, right: true }] as const;
const inBay = (x: number, z: number): Tool | null => TOOLS.find((b) => { const [x0, x1, z0, z1] = BAYS[b]; return x > x0 && x < x1 && z > z0 && z < z1; }) ?? null;
const onPath = (x: number, z: number) => (Math.abs(x) < 2 && z > -15) || inBay(x, z) !== null
  || FORKS.some((f) => Math.abs(z - f.z) < 1.5 && Math.abs(x) < 8 && ((x < 0 && 'left' in f) || (x > 0 && 'right' in f)));

export class Shed extends Place<LandLife> {
  override readonly pipAt = [3.4, 2.2] as const;
  private readonly board: Paper;
  private readonly lamps: Record<Tool, Mesh<never, MeshLambertMaterial>>;
  /** The bay the player is in, and the one that was answered last. */
  private now: Tool | null = null;
  private entered: ((b: Tool) => void) | null = null;

  constructor(game: Game, life: LandLife) {
    super(game, life, { id: 'shed', name: t.name, card: text.six.cards.shed, plot: PLOTS.shed, steps: JOB_IDS.length + 1, say: t.first });
    const f = this.frame;
    for (let x = -12; x < 12; x++) for (let z = -17; z < 1; z++) {
      const [cx, cz] = [x + 0.5, z + 0.5];
      if (onPath(cx, cz)) {
        f.fill(x, -1, z, x, -1, z, inBay(cx, cz) ? 'plank' : 'path');
        continue;
      }
      const edge = [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => onPath(cx + a!, cz + b!));
      if (edge) f.fill(x, 0, z, x, 0, z, 'hedge');
      f.stop(cx, cz, cx, cz, 7);
      if (!edge && (x * 7 + z * 13) % 3 === 0) f.box(cx, 0.22, cz, 0.4, 0.4, 0.4, ['#e58fa6', '#f2c84b', '#fbf4e6', '#8f9fe0'][(x + z * 3) & 3]!, [0, x, 0]);
    }
    // What has to be done, on a big board above the first fork: nothing stands in front of it there.
    const top = FORKS[0].z - 2.1;
    f.box(0, 5, top, 5.7, 2, 0.16, '#8d6247');
    this.board = new Paper(5.4, 1.75, { back: '#fbf4e6', size: 0.17, middle: true }, 120);
    this.board.position.set(0, 5, top + 0.12);
    f.add(this.board);
    // A question at every fork, and where yes and no lead to.
    FORKS.forEach((fork, i) => {
      const z = fork.z - 2.1;
      const q = new Paper(4.5, 1.3, { back: '#26303a', color: '#fbf4e6', soft: '#f2c84b', size: 0.25, middle: true }, 120);
      const yes = `← ${t.yes}`;
      const way = i === 0 ? `${yes}      ${t.no} ↑` : i === 1 ? `↑ ${t.no}      ${t.yes} →` : `← ${t.no}      ${t.yes} →`;
      q.show([line(t.forks[i]!, 'bold'), line(way, 'soft', { above: 0.2, size: 1.1 })]);
      q.position.set(0, 3.15, z + 0.12);
      f.add(q);
      f.box(0, 3.15, z, 4.8, 1.5, 0.16, '#a5784a');
      const tall = i ? 3.2 : 5.4;
      for (const s of [-1, 1]) f.box(s * 2.3, tall / 2, z - 0.02, 0.22, tall, 0.22, '#7c543b');
    });
    f.box(0, 0.9, -15.4, 4, 1.8, 0.2, '#b48450');

    this.lamps = Object.fromEntries(TOOLS.map((b) => [b, this.bay(b)])) as typeof this.lamps;
    f.place();
  }

  /** A small open shed with one tool in it. Its back is at the side of the place. */
  private bay(b: Tool): Mesh<never, MeshLambertMaterial> {
    const f = this.frame;
    const [x0, x1, z0, z1] = BAYS[b];
    const side = x0 < 0 ? -1 : 1;
    const [middle, deep] = [(z0 + z1) / 2, z1 - z0];
    const wall = side < 0 ? x0 - 0.2 : x1 + 0.2;
    f.box(wall, 1.9, middle, 0.2, 3.8, deep, '#b48450');
    for (let i = 0; i < deep; i++) f.box(wall - side * 0.12, 1.9, z0 + i + 0.5, 0.06, 3.8, 0.08, '#8d6247');
    for (const z of [z0 + 0.1, z1 - 0.1]) f.box(side * 7.3, 1.9, z, 0.2, 3.8, 0.2, '#8d6247');
    f.box(side * 9.2, 3.95, middle, 4.8, 0.18, deep + 0.6, b === 'agent' ? '#d0714f' : '#4a9c95', [0, 0, side * 0.06]);
    const sign = new Sign(4, 0.72, t.tools[b], { back: '#fbf4e6', max: 0.5, weight: 700 }, 120);
    sign.rotation.y = -side * (Math.PI / 2);
    sign.position.set(side * 7.16, 3.4, middle);
    f.add(sign);
    f.box(side * 7.24, 3.4, middle, 0.1, 0.86, 4.2, '#7c543b');
    if (b === 'none' || b === 'agent') {
      const tag = new Sign(2.9, 0.42, b === 'none' ? t.small : t.large, { color: '#7c543b', max: 0.7, weight: 700 }, 110);
      tag.rotation.y = -side * (Math.PI / 2);
      tag.position.set(wall - side * 0.18, 2.95, middle);
      f.add(tag);
    }
    const tool = new Group();
    tool.position.set(side * 10.1, 0, middle);
    tool.rotation.y = -side * (Math.PI / 2);
    const put = (w: number, h: number, d: number, c: string, x: number, y: number, z: number, glow = 0) => {
      const m = box(w, h, d, c, glow);
      m.position.set(x, y, z);
      tool.add(m);
      return m;
    };
    if (b === 'none') {
      // A sheet with numbers, and their sum in the last row.
      put(2.2, 0.1, 1.1, '#c99a63', 0, 0.8, 0);
      for (const x of [-0.9, 0.9]) put(0.12, 0.8, 0.8, '#8d6247', x, 0.4, 0);
      put(1.7, 1.2, 0.08, '#fbf4e6', 0, 1.5, 0);
      for (let r = 0; r < 4; r++) for (let c = 0; c < 3; c++) put(0.44, 0.18, 0.03, r === 3 ? '#edc35a' : c ? '#cfe2d8' : '#9fc7bb', -0.54 + c * 0.54, 1.9 - r * 0.26, 0.05);
    } else if (b === 'chat') {
      put(2.1, 1.2, 0.3, '#fffaf0', 0, 1.9, 0);
      put(0.4, 0.5, 0.26, '#fffaf0', -0.5, 1.2, 0, 0).rotation.z = 0.5;
      for (const x of [-0.5, 0, 0.5]) put(0.24, 0.24, 0.1, '#26303a', x, 1.9, 0.17);
      put(1.2, 0.6, 0.9, '#55616f', 0, 0.3, 0);
    } else if (b === 'saved') {
      put(2, 0.5, 1.6, '#55616f', 0, 0.25, 0);
      const h = new Helper(this.game, 0.95);
      h.group.position.y = 0.5;
      tool.add(h.group);
      // A ribbon, as in a book: this one is kept.
      put(0.34, 0.9, 0.06, '#d0453a', 0.75, 2.3, 0.1);
    } else {
      // A tall machine with many hands.
      put(1.4, 1.6, 1, '#6c86b8', 0, 1.5, 0);
      put(0.9, 0.7, 0.8, '#8fa6cf', 0, 2.7, 0);
      for (const x of [-0.2, 0.2]) {
        put(0.18, 0.18, 0.05, '#fffaf0', x, 2.76, 0.42, 0.5);
        put(0.4, 0.7, 0.5, '#47525f', x * 2.2, 0.35, 0);
      }
      for (const [i, [x, y, c]] of ([[-1.1, 2, '#d0453a'], [1.1, 2, '#edc35a'], [-1.2, 1.2, '#4a9c95'], [1.2, 1.2, '#e58fa6']] as const).entries()) {
        put(0.9, 0.16, 0.16, '#47525f', x * 0.85, y, 0.1).rotation.z = (x < 0 ? -1 : 1) * 0.4;
        put(0.34, 0.34, 0.34, c, x * 1.25, y + (i < 2 ? 0.3 : 0.2), 0.2);
      }
    }
    f.add(tool);
    f.stop(side * 10.1 - 1, middle - 1, side * 10.1 + 0.9, middle + 0.9, 3);
    const lamp = box(0.5, 0.3, 0.5, '#8b95a1', 0.2);
    lamp.position.set(side * 7.3, 4.25, middle);
    f.add(lamp);
    return lamp as unknown as Mesh<never, MeshLambertMaterial>;
  }
  private light(b: Tool, right: boolean | null): void {
    const c = right === null ? '#8b95a1' : right ? '#57d977' : '#e0483c';
    const { material } = this.lamps[b];
    material.color.set(c);
    material.emissive.set(c);
    material.emissiveIntensity = right === null ? 0.2 : 1;
  }

  /** Walking into a bay is the answer. Whoever stays there has to leave it first. */
  private walkIn(): Promise<Tool> {
    return new Promise((ok) => (this.entered = ok));
  }
  override update(dt: number): void {
    super.update(dt);
    const { x, z } = this.game.player.at;
    const bay = inBay(...this.frame.inside(x, z));
    if (bay === this.now) return;
    this.now = bay;
    if (!bay) for (const b of TOOLS) this.light(b, null);
    if (!bay || !this.entered) return;
    const { entered } = this;
    this.entered = null;
    entered(bay);
  }
  private job(j: Job): string {
    return j === 'yours' ? t.jobs.yours(text.quote(this.life.project.name)) : t.jobs[j];
  }

  protected override async lesson(): Promise<void> {
    if (this.done) {
      this.board.show([line(t.name, 'bold')]);
      return;
    }
    this.board.show([line(t.job(1, JOB_IDS.length), 'soft'), line(this.job('sum'), 'bold', { above: 0.3 })]);
    void this.tell('shed.intro');
    for (const [i, j] of JOB_IDS.entries()) {
      const words = this.job(j);
      this.board.show([line(t.job(i + 1, JOB_IDS.length), 'soft'), line(words, 'bold', { above: 0.3 })]);
      this.next(i + 1, i ? words : `${t.first} ${words}`);
      for (;;) {
        const bay = await this.walkIn();
        const size = tooBig(j, bay);
        this.light(bay, size === 0);
        if (size === 0) break;
        this.game.sound.no();
        void this.tellNow(size > 0 ? 'shed.big' : 'shed.small');
      }
      this.game.sound.win();
      await this.tellNow(`shed.${j}`);
    }
    this.next(JOB_IDS.length + 1, t.name);
    await this.quiz(text.six.quiz.shed);
    this.game.finish(this);
  }
}
