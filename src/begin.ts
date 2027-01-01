/** Builds the world of the chosen chapter. Only loaded after a language has been chosen. */
import { Raycaster } from 'three';
import { chosen } from './chapters.ts';
import { askQuestion } from './parts/quiz.ts';
import { loadSave } from './save.ts';
import { text } from './text/lang.ts';
import { Ui } from './ui/ui.ts';
import { Game } from './world/game.ts';
import { loadFont } from './world/signs.ts';

export async function begin(canvas: HTMLCanvasElement, overlay: HTMLElement): Promise<void> {
  const problem = !matchMedia('(any-pointer: fine)').matches ? text.title.phone : document.createElement('canvas').getContext('webgl2') ? null : text.title.noWebgl;
  if (problem) return new Ui(overlay).message(problem);
  const chapter = chosen(location.search, loadSave().chapter);
  const [world] = await Promise.all([chapter.load!(), loadFont()]);
  const game = new Game(canvas, overlay, chapter, world);
  game.rooms.push(...world.rooms(game));
  game.restore();
  game.title();
  game.start();
  // Handy in the browser console, and used by the browser tests.
  Object.assign(window, { learnai: Object.assign(game, { tools: { askQuestion, text, Raycaster }, ready: false }) });
  await world.ready?.(game);
  Object.assign(game, { ready: true });
}
