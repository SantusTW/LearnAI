/** The slate of chapter 3: an order, and below it what the AI thinks, does, sees and says, step by step. */
import { CylinderGeometry, Group, Mesh, MeshLambertMaterial } from 'three';
import { AI, DATE, PLANS, runOf } from '../data/runs.ts';
import type { Frame } from '../places/frame.ts';
import { text } from '../text/lang.ts';
import type { Step } from '../text/pack.ts';
import { type Block, blocksOf, line, Paper } from '../world/paper.ts';
import { Sign } from '../world/signs.ts';
import { box } from './parts.ts';

const t = text.three.slate;
export type Who = 'think' | 'act' | 'look' | 'say';
export interface Entry {
  who: Who;
  text: string;
}
/** What a tool call looks like: its name, and what it was given. */
const callOf = (name: string, given: Record<string, unknown>): string => {
  const list = Object.entries(given).map(([k, v]) => `${k}: ${String(v)}`);
  return name + (list.length ? ` (${list.join(', ')})` : '');
};
/** What the AI says before it uses a tool is what it thinks. What it says at the end is its answer. */
export function entriesOf(steps: readonly Step[]): Entry[] {
  return steps.map((s, i): Entry => {
    if ('use' in s) return { who: 'act', text: callOf(s.use, s.with) };
    if ('got' in s) return { who: 'look', text: s.got };
    return { who: steps.slice(i + 1).some((x) => 'use' in x) ? 'think' : 'say', text: s.say };
  });
}
export const orderOf = (id: string): string => PLANS.find((p) => p.id === id)!.order;

function blocksFor(e: Entry, first: boolean): Block[] {
  const above = first ? 0 : e.who === 'think' ? 0.5 : 0.12;
  const label = { text: `${t[e.who]}: `, ink: 'soft' as const };
  if (e.who === 'act') return [{ runs: [label, { text: e.text, ink: 'mark' }], above }];
  const [head, ...rest] = blocksOf(e.text);
  return [{ ...head!, runs: [label, ...head!.runs], above }, ...rest];
}

export class Slate {
  readonly sheet: Paper;
  readonly top: Paper;
  /** The run that stands there completely, also for the browser tests. */
  shown: string | null = null;
  entries: Entry[] = [];
  private readonly frame: Frame;
  private readonly credit: Sign;
  private readonly body = new Group();
  private readonly cells: readonly [number, number, number];
  private readonly most: number;
  private turn = 0;

  /** `x` is the middle, `z` the front. `most` is how many steps are visible at the same time. */
  constructor(frame: Frame, x: number, z: number, { wide = 9, high = 4.2, letters = 0.066, most = 7, head = 1, low = 1.7 } = {}) {
    this.frame = frame;
    this.most = most;
    const top = low + high + 0.16 + head;
    const back = box(wide + 0.5, top - low + 0.56, 0.2, '#3d6f86');
    back.position.set(x, (low + top) / 2 + 0.02, z - 0.16);
    const round = (at: number, up: number, thick: number, tall: number, color: string) => {
      const m = new Mesh(new CylinderGeometry(thick / 2, thick / 2, tall, 14), new MeshLambertMaterial({ color }));
      m.position.set(at, up, z - 0.16);
      m.castShadow = true;
      this.body.add(m);
    };
    for (const s of [-1, 1]) {
      const at = x + s * (wide / 2 + 0.4);
      round(at, (top + 0.9) / 2, 0.34, top + 0.9, '#8a5f34');
      round(at, top + 0.95, 0.5, 0.16, '#edc35a');
      // Rope around the posts.
      for (const up of [0.9, 1.06, 1.22]) round(at, up, 0.46, 0.13, '#e3cf8d');
    }
    this.cells = [x - wide / 2 - 0.4, x + wide / 2 + 0.4, z - 0.4];
    frame.stop(this.cells[0], this.cells[2], this.cells[1], this.cells[2], 6);
    this.top = new Paper(wide, head, { back: '#dfeaf0', size: 0.3, middle: true, pad: 0.06 }, 130);
    this.top.position.set(x, low + high + 0.16 + head / 2, z - 0.03);
    this.sheet = new Paper(wide, high, { back: '#26303a', color: '#fbf4e6', soft: '#a9bac6', size: letters, pad: 0.04 }, 130);
    this.sheet.position.set(x, low + high / 2, z - 0.03);
    this.credit = new Sign(wide, 0.3, '', { color: '#f0d9a8', max: 0.72, align: 'left' }, 120);
    this.credit.position.set(x, low - 0.16, z - 0.04);
    this.body.add(back, this.top, this.sheet, this.credit);
    frame.add(this.body);
    this.order('');
    this.clear();
  }

  /** Down into the ground, because nobody needs it any more and something better is behind it. */
  async sink(): Promise<void> {
    const { frame, body, cells } = this;
    await frame.game.tween(1.4, (k) => (body.position.y = -9 * k), (k) => k * k);
    body.visible = false;
    frame.fill(Math.floor(cells[0]), 0, Math.floor(cells[2]), Math.floor(cells[1]), 5, Math.floor(cells[2]), null);
    frame.game.stage.shadowsChanged();
  }

  order(words: string, extra = ''): void {
    this.top.show(words ? [{ runs: [{ text: `${t.order}: `, ink: 'soft' }, { text: words, ink: 'bold' }, ...(extra ? [{ text: ' ' }, { text: extra, ink: 'mark' as const }] : [])] }] : []);
  }
  /** Where the words come from. */
  private from(who: 'recorded' | 'ours' | null): void {
    this.credit.say(who === 'recorded' ? t.recorded(AI, DATE) : who ? t.ours : '');
  }
  clear(): void {
    this.turn++;
    this.entries = [];
    this.shown = null;
    this.from(null);
    this.draw();
  }
  private get blocks(): Block[] {
    return this.entries.slice(-this.most).flatMap((e, i) => blocksFor(e, i === 0));
  }
  private draw(): void {
    this.sheet.show(this.blocks);
  }
  /** Anything else that is not a run, for example a list. */
  note(blocks: readonly Block[]): void {
    this.clear();
    this.sheet.show(blocks);
    this.from('ours');
  }

  /** One more step that we have made up. */
  add(who: Who, words: string): void {
    this.entries.push({ who, text: words });
    this.shown = null;
    this.from('ours');
    this.draw();
  }
  /** Steps of a recorded run, one after the other. `on` lets the world move along, `keep` leaves what stands there already. */
  async play(id: string, { from = 0, to = Infinity, keep = false, on }: { from?: number; to?: number; keep?: boolean; on?: (step: Step, i: number) => Promise<void> | void } = {}): Promise<void> {
    const { game } = this.frame;
    const { steps } = runOf(id);
    const all = entriesOf(steps);
    const mine = ++this.turn;
    const before = keep ? this.entries : [];
    this.entries = [...before, ...all.slice(0, from)];
    this.shown = null;
    this.from('recorded');
    for (let i = from; i < Math.min(to, all.length); i++) {
      const e = all[i]!;
      if (e.who === 'think' || e.who === 'say') {
        for (const dots of ['.', '. .', '. . .']) {
          this.sheet.show([...this.blocks, line(dots, 'soft', { above: 0.5 })]);
          await game.wait(0.2);
          if (mine !== this.turn) return;
        }
      } else await game.wait(0.35);
      if (mine !== this.turn) return;
      this.entries = [...before, ...all.slice(0, i + 1)];
      if (e.who === 'think' || e.who === 'say') {
        // Only the new step is written, the others stay as they are.
        await this.sheet.write(game, this.blocks, 24, blocksFor(e, this.entries.slice(-this.most).length === 1));
      } else {
        game.sound[e.who === 'act' ? 'key' : 'type']();
        this.draw();
      }
      if (mine !== this.turn) return;
      await on?.(steps[i]!, i);
      if (mine !== this.turn) return;
      await game.wait(e.who === 'say' ? 0.1 : 0.5);
    }
    if (mine === this.turn && to >= all.length) this.shown = id;
  }
  /** At once, for a place that was finished earlier. */
  now(id: string): void {
    this.turn++;
    this.order(orderOf(id));
    this.entries = entriesOf(runOf(id).steps);
    this.from('recorded');
    this.draw();
    this.shown = id;
  }
  /** Time runs backwards: the last step disappears first. `k` goes from 1 to 0. */
  undo(k: number): void {
    const left = Math.ceil(k * this.entries.length);
    if (left === this.entries.length) return;
    this.turn++;
    this.shown = null;
    this.entries = this.entries.slice(0, left);
    this.draw();
    if (!left) this.from(null);
  }
}
