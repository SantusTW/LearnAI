/** Text inside the 3D world, drawn on small canvases. */
import { CanvasTexture, Mesh, MeshBasicMaterial, PlaneGeometry, Sprite, SpriteMaterial, SRGBColorSpace } from 'three';

export const FONT = "'Lexend Variable', system-ui, sans-serif";

export interface Style {
  color?: string;
  back?: string | null;
  weight?: number;
  /** Largest letter size, as a share of the sign's height. */
  max?: number;
  align?: 'center' | 'left';
  /** Draw these last words in another colour. */
  accent?: { words: number; color: string };
}

/** The font must be ready before anything is drawn on a canvas. */
export async function loadFont(): Promise<void> {
  await Promise.all([600, 700].map((w) => document.fonts.load(`${w} 40px 'Lexend Variable'`)));
}

function paint(canvas: HTMLCanvasElement, words: string, style: Style): void {
  const c = canvas.getContext('2d')!;
  const { width: w, height: h } = canvas;
  c.clearRect(0, 0, w, h);
  if (style.back) {
    c.fillStyle = style.back;
    c.beginPath();
    c.roundRect(0, 0, w, h, h * 0.08);
    c.fill();
  }
  const padX = Math.min(h * 0.18, w * 0.08);
  const list = words.split(' ');
  let size = h * (style.max ?? 0.62);
  let lines: string[][] = [];
  for (; size > 8; size *= 0.93) {
    c.font = `${style.weight ?? 600} ${size}px ${FONT}`;
    lines = [[]];
    for (const word of list) {
      const line = lines[lines.length - 1]!;
      if (line.length && c.measureText([...line, word].join(' ')).width > w - padX * 2) lines.push([word]);
      else line.push(word);
    }
    const wide = Math.max(...lines.map((l) => c.measureText(l.join(' ')).width));
    if (wide <= w - padX * 2 && lines.length * size * 1.25 <= h * 0.92) break;
  }
  c.textBaseline = 'middle';
  let n = 0;
  lines.forEach((line, i) => {
    const y = h / 2 + (i - (lines.length - 1) / 2) * size * 1.25 + size * 0.04;
    let x = style.align === 'left' ? padX : (w - c.measureText(line.join(' ')).width) / 2;
    for (const word of line) {
      const marked = style.accent && n >= list.length - style.accent.words;
      c.fillStyle = marked ? style.accent!.color : (style.color ?? '#26303a');
      c.fillText(word, x, y);
      x += c.measureText(word + ' ').width;
      n++;
    }
  });
}

export function canvasFor(w: number, h: number, sharp: number): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(w * sharp);
  canvas.height = Math.round(h * sharp);
  return canvas;
}
export function textureOf(canvas: HTMLCanvasElement): CanvasTexture {
  const t = new CanvasTexture(canvas);
  t.colorSpace = SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

/** A flat sign with a fixed place. Its text can change. */
export class Sign extends Mesh<PlaneGeometry, MeshBasicMaterial> {
  private readonly canvas: HTMLCanvasElement;
  private readonly look: Style;
  private last = '';
  /** What it says now. */
  text = '';

  constructor(w: number, h: number, words: string, style: Style = {}, sharp = 128) {
    const canvas = canvasFor(w, h, sharp);
    super(new PlaneGeometry(w, h), new MeshBasicMaterial({ map: textureOf(canvas), transparent: true }));
    this.canvas = canvas;
    this.look = style;
    this.say(words);
  }

  say(words: string, extra: Style = {}): void {
    const key = words + JSON.stringify(extra);
    if (key === this.last) return;
    this.last = key;
    this.text = words;
    paint(this.canvas, words, { ...this.look, ...extra });
    this.material.map!.needsUpdate = true;
  }
}

/** Something drawn by hand, such as a map. Measured in pixels of its canvas. */
export function picture(w: number, h: number, sharp: number, draw: (c: CanvasRenderingContext2D, wide: number, high: number) => void): Mesh {
  const canvas = canvasFor(w, h, sharp);
  draw(canvas.getContext('2d')!, canvas.width, canvas.height);
  return new Mesh(new PlaneGeometry(w, h), new MeshBasicMaterial({ map: textureOf(canvas), transparent: true }));
}

/** A sign that always turns to the player. */
export function floatingSign(words: string, height: number, style: Style = {}, sharp = 96, width?: number): Sprite {
  const w = width ?? height * Math.max(1.4, 0.62 * words.length * 0.62 + 0.7);
  const canvas = canvasFor(w, height, sharp);
  paint(canvas, words, style);
  const s = new Sprite(new SpriteMaterial({ map: textureOf(canvas), transparent: true }));
  s.scale.set(w, height, 1);
  return s;
}

let bubble: SpriteMaterial | undefined;
/** Three dots in a speech bubble: somebody here has something to say. */
export function speechBubble(height: number): Sprite {
  if (!bubble) {
    const canvas = canvasFor(1.25, 1, 96);
    const c = canvas.getContext('2d')!;
    c.fillStyle = '#fffaf0';
    c.beginPath();
    c.roundRect(4, 4, 112, 68, 26);
    c.moveTo(44, 70);
    c.lineTo(60, 92);
    c.lineTo(74, 70);
    c.fill();
    c.fillStyle = '#26303a';
    for (const x of [34, 60, 86]) {
      c.beginPath();
      c.arc(x, 38, 8, 0, Math.PI * 2);
      c.fill();
    }
    bubble = new SpriteMaterial({ map: textureOf(canvas), transparent: true });
  }
  const s = new Sprite(bubble);
  s.scale.set(height * 1.25, height, 1);
  return s;
}
