/** Builds the world of a chapter, at the start and whenever the train goes to another one. Only loaded after a language has been chosen. */
import { Raycaster } from 'three';
import { addressOf, type Chapter, chapterOf, chosen } from './chapters.ts';
import { askQuestion } from './parts/quiz.ts';
import { Ride } from './rooms/ride.ts';
import { loadSave, store } from './save.ts';
import { testing } from './testing.ts';
import { text } from './text/lang.ts';
import { Ui } from './ui/ui.ts';
import { type Arrival, Game, type Wanted } from './world/game.ts';
import { loadFont } from './world/signs.ts';
import type { World } from './worlds/world.ts';

export async function begin(canvas: HTMLCanvasElement, overlay: HTMLElement): Promise<void> {
  const problem = !matchMedia('(any-pointer: fine)').matches ? text.title.phone : document.createElement('canvas').getContext('webgl2') ? null : text.title.noWebgl;
  if (problem) return new Ui(overlay).message(problem);
  const chapter = chosen(location.search, loadSave().chapter);
  const [world] = await Promise.all([chapter.load(), loadFont()]);
  const game = build(canvas, overlay, chapter, world);
  game.title();
  game.start();
  await ready(game, world);
}

/** With `before`, the new world takes over from an old one, and the player does not leave the train. */
function build(canvas: HTMLCanvasElement, overlay: HTMLElement, chapter: Chapter, world: World, before?: Game): Game {
  const game = new Game(canvas, overlay, chapter, world, before && { renderer: before.stage.renderer, sound: before.sound });
  game.rooms.push(...world.rooms(game));
  game.restore();
  game.onward = (id, how, wanted) => change(canvas, overlay, game, id, how, wanted);
  // Handy in the browser console, and used by the browser tests.
  Object.assign(window, { learnai: Object.assign(game, { tools: { askQuestion, text, Raycaster }, ready: false }) });
  return game;
}
async function ready(game: Game, world: World): Promise<void> {
  await world.ready?.(game);
  Object.assign(game, { ready: true });
}

const wagon = (game: Game) => game.rooms.find((r) => r instanceof Ride)!;

/** Another world around the same wagon: same page, same canvas, same sound. The mouse stays captured. */
async function change(canvas: HTMLCanvasElement, overlay: HTMLElement, old: Game, id: number, how: Arrival, wanted: () => Wanted): Promise<boolean> {
  const chapter = chapterOf(id)!;
  let world: World;
  try {
    world = await chapter.load();
  } catch {
    return false;
  }
  // Nobody is pulled out of a menu. Building takes a moment, and for that it is dark.
  while (old.mode !== 'play' || wanted() !== 'yes') {
    if (wanted() === 'no') return false;
    await old.wait(0.1);
  }
  const words = text.ui.arriving(text.chapters[id - 1]!);
  old.ui.dark(words);
  await old.wait(0.35);
  const seat = wagon(old).seat;
  const { hurry, guide: { speed } } = old;
  old.end();
  old.save.chapter = id;
  store(old.save);
  overlay.replaceChildren();
  overlay.className = '';
  try {
    const game = build(canvas, overlay, chapter, world, old);
    game.hurry = hurry;
    game.guide.speed = speed;
    game.ui.dark(words);
    if (testing) history.replaceState(null, '', addressOf(id));
    game.arrive();
    wagon(game).arrive(how, seat);
    game.start();
    void ready(game, world);
    // The first pictures take the longest. Then it gets light.
    await game.wait(0.3);
    game.ui.dark(null);
  } catch (e) {
    // The old world is gone. A new page finds the saved chapter.
    console.error(e);
    location.assign(addressOf(id));
  }
  return true;
}
