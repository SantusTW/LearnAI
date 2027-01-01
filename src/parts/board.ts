/** The big board of chapter 2: on the left what was asked, on the right what a real AI answered. */
import { AI_NAME, answerTo, RECORDED } from '../data/requests.ts';
import type { Frame } from '../places/frame.ts';
import { text } from '../text/lang.ts';
import { type Block, blocksOf, line, type Mark, Paper } from '../world/paper.ts';
import { Sign } from '../world/signs.ts';

const t = text.two.board;
const HIGH = 4.1;
const LOW = 1.95;

export class Board {
  readonly request: Paper;
  readonly answer: Paper;
  /** Which answer stands there now, also for the browser tests. */
  shown: string | null = null;
  private readonly credit: Sign;
  private readonly frame: Frame;

  /** `x` is the middle of the board, `z` its front. */
  constructor(frame: Frame, x: number, z: number, { left = 4.4, right = 6.6, letters = 0.074 } = {}) {
    this.frame = frame;
    const wide = left + right + 0.5;
    const up = LOW + HIGH / 2;
    frame.box(x, up + 0.18, z - 0.16, wide + 0.5, HIGH + 1.15, 0.2, '#8d6247');
    frame.box(x, LOW + HIGH + 0.98, z - 0.1, wide + 1.3, 0.22, 1.1, '#b9532f', [0.3, 0, 0]);
    for (const s of [-1, 1]) {
      frame.box(x + s * (wide / 2 + 0.36), (LOW + HIGH + 0.8) / 2, z - 0.16, 0.3, LOW + HIGH + 0.8, 0.3, '#7c543b');
      frame.stop(x + s * (wide / 2 + 0.36), z - 0.3, x + s * (wide / 2 + 0.36), z - 0.3);
    }
    const [lx, rx] = [x - wide / 2 + left / 2 + 0.1, x + wide / 2 - right / 2 - 0.1];
    const sheet = (w: number, at: number, back: string, head: string) => {
      const title = new Sign(w, 0.46, head, { color: '#fbf4e6', max: 0.66, weight: 700, align: 'left' }, 120);
      title.position.set(at, LOW + HIGH + 0.3, z - 0.04);
      const p = new Paper(w, HIGH, { back, size: letters }, 130);
      p.position.set(at, up, z - 0.03);
      frame.add(title, p);
      return p;
    };
    this.request = sheet(left, lx, '#dfeaf0', t.you);
    this.answer = sheet(right, rx, '#fbf4e6', t.ai);
    this.credit = new Sign(right, 0.3, t.recorded(AI_NAME, RECORDED), { color: '#f0d9a8', max: 0.7, align: 'left' }, 120);
    this.credit.position.set(rx, LOW - 0.18, z - 0.04);
    this.credit.visible = false;
    frame.add(this.credit);
    frame.stop(x - wide / 2, z - 0.5, x + wide / 2, z - 0.5, 6);
  }

  /** Something that was written by us, and not by an AI. */
  note(blocks: readonly Block[]): void {
    this.shown = null;
    this.credit.visible = false;
    this.answer.show(blocks);
  }
  clear(): void {
    this.note([]);
  }

  /** The recorded answer to this request, word by word. */
  async reply(id: string, marks: readonly Mark[] = []): Promise<void> {
    const { game } = this.frame;
    const blocks = blocksOf(answerTo(id), marks);
    this.shown = null;
    this.credit.visible = false;
    for (const dots of ['.', '. .', '. . .']) {
      this.answer.show([line(dots, 'soft')]);
      await game.wait(0.22);
    }
    await this.answer.write(game, blocks, 20);
    this.credit.visible = true;
    this.shown = id;
  }
  /** At once, for a place that was finished earlier. */
  replyNow(id: string, marks: readonly Mark[] = []): void {
    this.answer.show(blocksOf(answerTo(id), marks));
    this.credit.visible = true;
    this.shown = id;
  }
}
