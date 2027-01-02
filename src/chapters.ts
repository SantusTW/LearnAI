/** The six stops of the journey. A chapter is only loaded when somebody gets off there. */
import { testing } from './testing.ts';
import { addressIn, lang } from './text/lang.ts';
import type { World } from './worlds/world.ts';

export interface Chapter {
  id: number;
  /** Everything that has to be finished here before the train goes on, in the order of the story. */
  places: readonly string[];
  load: () => Promise<World>;
}
export const CHAPTERS: readonly Chapter[] = [
  { id: 1, places: ['welcome', 'nextWord', 'feed', 'hill', 'chopper', 'city', 'spots', 'shelf', 'trust', 'build', 'boss'], load: async () => (await import('./worlds/machine.ts')).machine },
  { id: 2, places: ['gaps', 'background', 'show', 'letter', 'steps', 'magic', 'desk', 'twister'], load: async () => (await import('./worlds/village.ts')).village() },
  { id: 3, places: ['lookout', 'crane', 'cargo', 'plug', 'archive', 'bottle', 'stamp', 'nonstop'], load: async () => (await import('./worlds/harbour.ts')).harbour() },
  { id: 4, places: ['darkroom', 'propstore', 'camera', 'booth', 'evidence', 'seal', 'call', 'copycat'], load: async () => (await import('./worlds/studio.ts')).studio() },
  { id: 5, places: ['glass', 'files', 'mirror', 'power', 'tasks', 'open', 'court', 'meeting'], load: async () => (await import('./worlds/town.ts')).town() },
  { id: 6, places: ['idea', 'shed', 'base', 'track', 'repair', 'market', 'plan', 'table'], load: async () => (await import('./worlds/field.ts')).field() },
];
export const chapterOf = (id: number): Chapter | undefined => CHAPTERS.find((c) => c.id === id);

/** What has to be finished for the whole chapter to be behind the player: the ride after it, or the last test of all. */
export const throughWith = (id: number, done: readonly string[]): boolean => done.includes(id < CHAPTERS.length ? `ride${id}` : 'table');

/** A chapter that is not finished yet, and how far the player is. */
export interface Missing {
  chapter: number;
  done: number;
  of: number;
}
function missingIn(c: Chapter, done: readonly string[]): Missing | null {
  const there = c.places.filter((p) => done.includes(p)).length;
  return there === c.places.length || throughWith(c.id, done) ? null : { chapter: c.id, done: there, of: c.places.length };
}
/** All places are finished, so the train goes on from here. */
export const finished = (id: number, done: readonly string[]): boolean => missingIn(CHAPTERS[id - 1]!, done) === null;

/**
 * What stands in the way to each of the six stops. Null: the train goes there. It goes back at any
 * time, and on from every chapter that is finished. Whoever has been somewhere gets there again, even
 * with an earlier chapter left out: for a while, players could begin with any chapter.
 */
export function stops(done: readonly string[], here: number, all = testing): { id: number; missing: Missing | null }[] {
  const far = Math.max(here, ...CHAPTERS.map((c) => {
    const missing = missingIn(c, done);
    return !missing ? c.id + 1 : missing.done ? c.id : 1;
  }));
  const last = chapterOf(far);
  const missing = last ? missingIn(last, done) : null;
  return CHAPTERS.map((c) => ({ id: c.id, missing: all || c.id <= far ? null : missing }));
}

/** Which chapter the game begins with: the one visited last. Somebody who is testing may ask for one in the address. */
export function chosen(search: string, last: number | undefined, any = testing): Chapter {
  const asked = any ? new URLSearchParams(search).get('chapter') : null;
  return chapterOf(Number(asked)) ?? chapterOf(last ?? 1) ?? CHAPTERS[0]!;
}
export const addressOf = (id: number): string => addressIn(lang, `?chapter=${id}`);
