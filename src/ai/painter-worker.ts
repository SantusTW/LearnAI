/** Paints in the background, so the world never stutters while noise turns into a picture. */
import type { Dots } from '../data/drawings.ts';
import { Painter, STEPS, type Wish } from './painter.ts';

/** `first` has learned from adverts, `second` has seen other clocks as well. */
export type PainterName = 'first' | 'second';
/** `over`: a finished picture that is painted once more. */
export type Order = { id: number; painter: PainterName; wish: Wish; seed: number; strong: number; over?: Dots } | { load: PainterName; data: ArrayBuffer };
export interface Stroke { id: number; step: number; dots: Dots }

/** How noisy a picture gets before it is painted again. */
const AGAIN = 0.4;
const painters: Partial<Record<PainterName, Painter>> = {};
self.onmessage = ({ data }: MessageEvent<Order>) => {
  if ('load' in data) {
    painters[data.load] = new Painter(data.data);
    return;
  }
  const { id, painter, wish, seed, strong, over } = data;
  let step = 0;
  for (const dots of painters[painter]!.paint(wish, seed, strong, STEPS, over, over ? AGAIN : 1)) self.postMessage({ id, step: step++, dots } satisfies Stroke);
};
