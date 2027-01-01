import '@fontsource-variable/lexend/index.css';
import './ui/style.css';
import { Raycaster } from 'three';
import { chosen } from './chapters.ts';
import { askQuestion } from './parts/quiz.ts';
import { loadSave } from './save.ts';
import { text } from './text/en.ts';
import { Ui } from './ui/ui.ts';
import { Game } from './world/game.ts';
import { loadFont } from './world/signs.ts';

const canvas = document.querySelector<HTMLCanvasElement>('#world')!;
const overlay = document.querySelector<HTMLElement>('#ui')!;

async function start(): Promise<void> {
  if (!matchMedia('(any-pointer: fine)').matches) {
    new Ui(overlay).message(text.title.phone);
    return;
  }
  const probe = document.createElement('canvas').getContext('webgl2');
  if (!probe) {
    new Ui(overlay).message(text.title.noWebgl);
    return;
  }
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

start().catch((e: unknown) => {
  console.error(e);
  overlay.replaceChildren();
  new Ui(overlay).message(text.title.broken + (e instanceof Error ? e.message : String(e)));
});
