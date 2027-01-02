/** The map at the front of the train: six stops. A click on an open one, and the train goes there. */
import { Box3, Mesh, MeshBasicMaterial, PlaneGeometry, Vector3 } from 'three';
import type { Missing } from '../chapters.ts';
import { text } from '../text/lang.ts';
import type { Game, Thing } from '../world/game.ts';
import { canvasFor, FONT, textureOf } from '../world/signs.ts';

const t = text.rides;
const WIDE = 8.4;
const TALL = 4.2;
const SHARP = 120;
/** One stop: two rows of three, read like a text. */
const CELL = { w: 2.7, h: 1.62 } as const;
const placeOf = (i: number) => ({ x: ((i % 3) - 1) * CELL.w, y: i < 3 ? 0.66 : -0.98 });
const COLORS = { back: '#26303a', words: '#fbf4e6', grey: '#8b96a1', line: '#edc35a', closed: '#47525f', done: '#6f9a4e', here: '#d0714f' };

export interface MapStop {
  id: number;
  missing: Missing | null;
  /** Behind the player already. */
  done: boolean;
}

export class LineMap extends Mesh<PlaneGeometry, MeshBasicMaterial> {
  private readonly canvas: HTMLCanvasElement;
  private stops: MapStop[] = [];
  private here = 1;
  /** Where the train goes right now. */
  private to: number | null = null;
  private over = 0;
  private blink = false;
  private drawn = '';
  /** Nobody chooses while the train moves. */
  active = true;

  /** The middle of the map. It faces -x. */
  constructor(game: Game, x: number, y: number, z: number, choose: (stop: MapStop) => void) {
    const canvas = canvasFor(WIDE, TALL, SHARP);
    super(new PlaneGeometry(WIDE, TALL), new MeshBasicMaterial({ map: textureOf(canvas), transparent: true }));
    this.canvas = canvas;
    this.position.set(x, y, z);
    this.rotation.y = -Math.PI / 2;
    text.chapters.forEach((_, i) => {
      const at = placeOf(i);
      const thing: Thing = {
        name: `stop ${i + 1}`,
        box: new Box3().setFromCenterAndSize(new Vector3(x, y + at.y, z + at.x), new Vector3(0.1, CELL.h - 0.06, CELL.w - 0.06)),
        reach: 16,
        hint: () => this.hint(i),
        use: () => choose(this.stops[i]!),
        over: (on) => {
          if (on) this.over = i + 1;
          else if (this.over === i + 1) this.over = 0;
          this.draw();
        },
      };
      game.things.add(thing);
    });
  }

  private hint(i: number): string | null {
    const s = this.stops[i];
    if (!this.active || !this.visible || !s || s.id === this.here) return null;
    return s.missing ? t.closed(text.chapters[s.missing.chapter - 1]!, s.missing.done, s.missing.of) : t.to(text.chapters[i]!);
  }

  show(stops: MapStop[], here: number, to: number | null = null): void {
    Object.assign(this, { stops, here, to });
    this.draw();
  }
  /** While the train is on its way, the stop it goes to blinks. */
  update(time: number): void {
    const blink = this.to !== null && time % 1 < 0.5;
    if (blink === this.blink) return;
    this.blink = blink;
    this.draw();
  }

  private draw(): void {
    const key = JSON.stringify([this.stops, this.here, this.to, this.over, this.blink]);
    if (key === this.drawn) return;
    this.drawn = key;
    const c = this.canvas.getContext('2d')!;
    const { width: w, height: h } = this.canvas;
    const px = (m: number) => m * SHARP;
    c.clearRect(0, 0, w, h);
    c.fillStyle = COLORS.back;
    c.beginPath();
    c.roundRect(0, 0, w, h, px(0.14));
    c.fill();
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    const write = (words: string, x: number, y: number, size: number, color: string, weight = 600) => {
      c.font = `${weight} ${px(size)}px ${FONT}`;
      c.fillStyle = color;
      c.fillText(words, x, y);
    };
    write(this.to ? t.next(text.chapters[this.to - 1]!) : t.ask, w / 2, px(0.42), 0.36, COLORS.words, 700);

    const at = (i: number) => ({ x: w / 2 + px(placeOf(i).x), y: h / 2 - px(placeOf(i).y) - px(0.38) });
    // The line: golden as far as the train goes.
    for (let i = 1; i < this.stops.length; i++) {
      const [a, b] = [at(i - 1), at(i)];
      c.strokeStyle = this.stops[i]!.missing ? COLORS.closed : COLORS.line;
      c.lineWidth = px(0.1);
      c.beginPath();
      if (i === 3) {
        c.moveTo(a.x, a.y);
        c.lineTo(w, a.y);
        c.moveTo(0, b.y);
        c.lineTo(b.x, b.y);
      } else {
        c.moveTo(a.x, a.y);
        c.lineTo(b.x, b.y);
      }
      c.stroke();
    }
    this.stops.forEach((s, i) => {
      const { x, y } = at(i);
      const here = s.id === this.here;
      const going = s.id === this.to;
      if (!here && ((this.over === s.id && !s.missing) || (going && this.blink))) {
        c.fillStyle = 'rgb(237 195 90 / 0.5)';
        c.beginPath();
        c.arc(x, y, px(0.5), 0, Math.PI * 2);
        c.fill();
      }
      c.fillStyle = here ? COLORS.here : s.missing ? COLORS.closed : s.done ? COLORS.done : COLORS.words;
      c.beginPath();
      // Where the player is, there is room for a word as well.
      const long = here ? 0.42 : 0;
      c.roundRect(x - px(0.35 + long), y - px(0.35), px(0.7 + long * 2), px(0.7), px(0.35));
      c.fill();
      write(here ? `${s.id} ${t.here}` : s.done ? '✓' : String(s.id), x, y + px(0.02), here ? 0.34 : 0.4, s.missing ? COLORS.grey : s.done || here ? '#ffffff' : COLORS.back, 700);
      this.label(c, text.chapters[i]!, x, y + px(0.84), s.missing ? COLORS.grey : COLORS.words, px);
    });
    this.material.map!.needsUpdate = true;
  }

  /** In at most two lines, and smaller if it has to be. */
  private label(c: CanvasRenderingContext2D, words: string, x: number, y: number, color: string, px: (m: number) => number): void {
    const list = words.split(' ');
    for (let size = 0.32; size > 0.1; size *= 0.94) {
      c.font = `600 ${px(size)}px ${FONT}`;
      const lines = [''];
      for (const word of list) {
        const next = `${lines.at(-1)} ${word}`.trim();
        if (lines.at(-1) && c.measureText(next).width > px(CELL.w - 0.14)) lines.push(word);
        else lines[lines.length - 1] = next;
      }
      if (lines.length > 2 || lines.some((l) => c.measureText(l).width > px(CELL.w - 0.14))) continue;
      c.fillStyle = color;
      lines.forEach((l, i) => c.fillText(l, x, y + (i - (lines.length - 1) / 2) * px(size * 1.16)));
      return;
    }
  }
}
