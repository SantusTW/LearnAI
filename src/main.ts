import '@fontsource-variable/lexend/index.css';
import './ui/style.css';
import { Raycaster } from 'three';
import { Boss } from './rooms/boss.ts';
import { Build } from './rooms/build.ts';
import { ChopperRoom } from './rooms/chopper.ts';
import { City } from './rooms/city.ts';
import { Feed } from './rooms/feed.ts';
import { Hill } from './rooms/hill.ts';
import { NextWord } from './rooms/next-word.ts';
import { ShelfRoom } from './rooms/shelf.ts';
import { Spots } from './rooms/spots.ts';
import { Trust } from './rooms/trust.ts';
import { Welcome } from './rooms/welcome.ts';
import { askQuestion } from './parts/quiz.ts';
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
  await loadFont();
  const game = new Game(canvas, overlay);
  const nextWord = new NextWord(game);
  game.rooms.push(
    new Welcome(game), nextWord, new Feed(game), new Hill(game), new ChopperRoom(game), new City(game),
    new Spots(game), new ShelfRoom(game), new Trust(game), new Build(game), new Boss(game),
  );
  game.hall.cables(game.rooms.flatMap((r) => (r.bridge ? [{ from: r.bridge[0], to: r.bridge[1], floor: r.bridgeFloor }] : [])));
  game.restore();
  game.title();
  game.start();
  // Handy in the browser console, and used by the browser tests.
  Object.assign(window, { learnai: Object.assign(game, { tools: { askQuestion, text, Raycaster } }) });
  await game.brains.loadTrained();
  nextWord.loaded();
}

start().catch((e: unknown) => {
  console.error(e);
  overlay.replaceChildren();
  new Ui(overlay).message(text.title.broken + (e instanceof Error ? e.message : String(e)));
});
