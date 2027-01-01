/** Longer texts in the 3D world: letters, answers of an AI, lists, tables. Drawn on a small canvas. */
import { CanvasTexture, Mesh, MeshBasicMaterial, PlaneGeometry, SRGBColorSpace } from 'three';
import type { Game } from './game.ts';

const FONT = "'Lexend Variable', system-ui, sans-serif";

/** mark: highlighted. gold: an expert word that is known. noise: nobody can read this yet. */
export type Ink = 'plain' | 'bold' | 'soft' | 'mark' | 'gold' | 'noise' | 'gap';
export interface Run {
  text: string;
  ink?: Ink;
}
export interface Block {
  runs: Run[];
  /** Compared with the normal size of this paper. */
  size?: number;
  /** Empty space above, in lines. */
  above?: number;
  bullet?: 'dot' | 'box';
  /** A row of a table. */
  cells?: string[];
  head?: boolean;
}
export const line = (text: string, ink?: Ink, more: Omit<Block, 'runs'> = {}): Block => ({ runs: [ink ? { text, ink } : { text }], ...more });

interface Item {
  x: number;
  y: number;
  w: number;
  size: number;
  text: string;
  ink: Ink;
  /** Counts words, so that a text can appear word by word. */
  n: number;
  shape?: 'dot' | 'box' | 'rule';
}

export interface PaperLook {
  back?: string;
  color?: string;
  soft?: string;
  /** Height of the letters as a share of the height of the paper. */
  size?: number;
  pad?: number;
  /** Starts in the middle of the paper instead of at the top. */
  middle?: boolean;
}

export class Paper extends Mesh<PlaneGeometry, MeshBasicMaterial> {
  private readonly canvas = document.createElement('canvas');
  private readonly look: Required<PaperLook>;
  private items: Item[] = [];
  private total = 0;
  private turn = 0;
  /** What stands on it, also for the browser tests. */
  text = '';

  constructor(w: number, h: number, look: PaperLook = {}, sharp = 100) {
    super(new PlaneGeometry(w, h), new MeshBasicMaterial({ transparent: true }));
    this.look = { back: '#fbf4e6', color: '#26303a', soft: '#7a7f86', size: 0.06, pad: 0.05, middle: false, ...look };
    this.canvas.width = Math.round(w * sharp);
    this.canvas.height = Math.round(h * sharp);
    const t = new CanvasTexture(this.canvas);
    t.colorSpace = SRGBColorSpace;
    t.anisotropy = 4;
    this.material.map = t;
    this.show([]);
  }

  show(blocks: readonly Block[], words = Infinity): void {
    this.turn++;
    this.layout(blocks);
    this.draw(words);
  }

  /**
   * Writes word by word, the way an AI does. Resolves when everything stands there, or something else
   * does. If only the last part is `fresh`, everything before it is there from the beginning.
   */
  async write(game: Game, blocks: readonly Block[], perSecond = 14, fresh?: readonly Block[]): Promise<void> {
    let before = 0;
    if (fresh) {
      this.layout(fresh);
      before = -this.total;
    }
    this.layout(blocks);
    if (fresh) before += this.total;
    const mine = ++this.turn;
    let shown = before;
    this.draw(before);
    await game.tween((this.total - before) / perSecond, (k) => {
      const now = before + Math.ceil(k * (this.total - before));
      if (mine !== this.turn || now === shown) return;
      if (Math.floor(now / 2) !== Math.floor(shown / 2)) game.sound.type();
      shown = now;
      this.draw(now);
    }, (k) => k);
    if (mine === this.turn) this.draw(Infinity);
  }

  private layout(blocks: readonly Block[]): void {
    const c = this.canvas.getContext('2d')!;
    const { width: w, height: h } = this.canvas;
    const pad = Math.min(w, h) * this.look.pad + 6;
    this.text = blocks.map((b) => (b.cells ? b.cells.join(' ') : b.runs.map((r) => r.text).join(''))).join('\n');
    for (let size = h * this.look.size; ; size *= 0.94) {
      const items: Item[] = [];
      let n = 0;
      let y = pad;
      // Every column of a table is as wide as its longest word needs. What is left is shared.
      const rows = blocks.filter((b) => b.cells);
      const needs = (rows[0]?.cells ?? []).map((_, i) => Math.max(...rows.map((b) => {
        c.font = this.font(b.head ? 'bold' : 'plain', size * (b.size ?? 1));
        return c.measureText(b.cells![i] ?? '').width;
      })) + size * 1.1);
      const spare = (w - pad * 2 - needs.reduce((a, b) => a + b, 0)) / (needs.length || 1);
      if (spare < 0 && size > 9) continue;
      const starts = needs.map((_, i) => pad + needs.slice(0, i).reduce((a, b) => a + b + spare, 0));
      for (const b of blocks) {
        const s = size * (b.size ?? 1);
        const high = s * 1.42;
        y += (b.above ?? 0) * size;
        if (b.cells) {
          n++;
          b.cells.forEach((text, i) => items.push({ x: (starts[i] ?? pad) + s * 0.3, y: y + high * 0.6, w: (needs[i] ?? 0) - size * 1.1, size: s, text, ink: b.head ? 'bold' : 'plain', n }));
          items.push({ x: pad, y: y + high * 1.16, w: w - pad * 2, size: s, text: '', ink: 'soft', n, shape: 'rule' });
          y += high * 1.24;
          continue;
        }
        const left = pad + (b.bullet ? s * 1.3 : 0);
        if (b.bullet) items.push({ x: pad + s * 0.45, y: y + high / 2, w: 0, size: s, text: '', ink: 'plain', n: n + 1, shape: b.bullet });
        let x = left;
        // Words of one run stay separate items, so that they can appear one after the other.
        for (const r of b.runs) {
          const ink = r.ink ?? 'plain';
          c.font = this.font(ink, s);
          const space = c.measureText(' ').width;
          for (const piece of r.text.split(/( )/)) {
            if (piece === '') continue;
            if (piece === ' ') {
              if (x > left) x += space;
              continue;
            }
            const wide = c.measureText(piece).width;
            if (x > left && x + wide > w - pad) {
              x = left;
              y += high;
            }
            n++;
            items.push({ x, y: y + high / 2, w: wide, size: s, text: piece, ink, n });
            x += wide;
          }
        }
        y += high;
      }
      const room = h - pad - y;
      if (room < 0 && size > 9) continue;
      if (this.look.middle && room > 0) for (const i of items) i.y += room / 2;
      this.items = items;
      this.total = n;
      return;
    }
  }
  private font(ink: Ink, size: number): string {
    return `${ink === 'bold' || ink === 'gold' ? 700 : ink === 'mark' ? 600 : 500} ${size}px ${FONT}`;
  }

  private draw(words: number): void {
    const c = this.canvas.getContext('2d')!;
    const { width: w, height: h } = this.canvas;
    const { back, color, soft } = this.look;
    c.clearRect(0, 0, w, h);
    c.fillStyle = back;
    c.beginPath();
    c.roundRect(0, 0, w, h, Math.min(w, h) * 0.03);
    c.fill();
    c.textBaseline = 'middle';
    const shown = this.items.filter((i) => i.n <= words);
    // Backgrounds first. Neighbours on one line become one piece.
    shown.forEach((i, k) => {
      if (i.ink !== 'mark' && i.ink !== 'gold' && i.ink !== 'gap') return;
      const next = shown[k + 1];
      const to = next && next.ink === i.ink && next.y === i.y && next.x > i.x ? next.x : i.x + i.w;
      c.fillStyle = i.ink === 'gap' ? '#f3b7a2' : i.ink === 'mark' ? '#f7dc8c' : '#edc35a';
      const p = i.size * 0.16;
      c.beginPath();
      c.roundRect(i.x - p, i.y - i.size * 0.66, to - i.x + p * 2, i.size * 1.26, i.size * 0.22);
      c.fill();
    });
    for (const i of shown) {
      c.fillStyle = i.ink === 'soft' ? soft : i.ink === 'plain' || i.ink === 'bold' ? color : '#26303a';
      if (i.shape === 'rule') c.fillRect(i.x, i.y, i.w, Math.max(1, i.size * 0.04));
      else if (i.shape === 'dot') {
        c.beginPath();
        c.arc(i.x, i.y, i.size * 0.14, 0, 7);
        c.fill();
      } else if (i.shape === 'box') {
        c.strokeStyle = color;
        c.lineWidth = Math.max(1.5, i.size * 0.07);
        c.strokeRect(i.x - i.size * 0.34, i.y - i.size * 0.38, i.size * 0.68, i.size * 0.68);
      } else if (i.ink === 'noise') this.scribble(c, i);
      else {
        c.font = this.font(i.ink, i.size);
        c.fillText(i.text, i.x, i.y + i.size * 0.04);
      }
    }
    this.material.map!.needsUpdate = true;
  }
  /** A word that is only noise: a wavy line as long as the word. */
  private scribble(c: CanvasRenderingContext2D, i: Item): void {
    c.strokeStyle = this.look.soft;
    c.lineWidth = i.size * 0.11;
    c.lineCap = 'round';
    c.beginPath();
    for (let x = 0; x <= i.w; x += 2) {
      const y = Math.sin(x / (i.size * 0.13) + i.n) * i.size * (0.16 + 0.12 * Math.sin(x * 0.07 + i.n * 2));
      if (x === 0) c.moveTo(i.x, i.y + y);
      else c.lineTo(i.x + x, i.y + y);
    }
    c.stroke();
  }
}

/** A phrase that stands out, highlighted unless it has an ink of its own. */
export type Mark = string | readonly [string, Ink];
/** Marks some phrases in a text. */
export function runsOf(text: string, marks: readonly Mark[] = []): Run[] {
  const inks = new Map(marks.map((m): [string, Ink] => (typeof m === 'string' ? [m.toLowerCase(), 'mark'] : [m[0].toLowerCase(), m[1]])));
  const found = [...inks.keys()].filter((m) => m && text.toLowerCase().includes(m));
  if (!found.length) return bolds(text);
  const re = new RegExp(`(${found.map((m) => m.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).sort((a, b) => b.length - a.length).join('|')})`, 'gi');
  return text.split(re).filter(Boolean).flatMap((p) => (inks.has(p.toLowerCase()) ? [{ text: p, ink: inks.get(p.toLowerCase())! }] : bolds(p)));
}
const bolds = (text: string): Run[] => text.split(/(\*\*[^*]+\*\*)/).filter(Boolean).map((p) => (p.startsWith('**') ? { text: p.slice(2, -2), ink: 'bold' } : { text: p }));

/** An answer as the AI has written it: paragraphs, lists and tables. Nothing is left out. */
export function blocksOf(answer: string, marks: readonly Mark[] = []): Block[] {
  const out: Block[] = [];
  let empty = false;
  for (const raw of answer.split('\n')) {
    const s = raw.trim();
    if (!s) {
      empty = out.length > 0;
      continue;
    }
    const above = empty ? 0.5 : 0;
    empty = false;
    if (/^\|[\s:|-]+\|$/.test(s)) {
      const before = out[out.length - 1];
      if (before?.cells) before.head = true;
      continue;
    }
    if (s.startsWith('|')) out.push({ runs: [], above, cells: s.slice(1, -1).split('|').map((x) => x.trim()) });
    else if (s.startsWith('- [ ] ')) out.push({ runs: runsOf(s.slice(6), marks), above, bullet: 'box' });
    else if (s.startsWith('- ')) out.push({ runs: runsOf(s.slice(2), marks), above, bullet: 'dot' });
    else out.push({ runs: runsOf(s, marks), above });
  }
  return out;
}
