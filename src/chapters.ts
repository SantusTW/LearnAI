/** The six stops of the journey. A chapter is only loaded when somebody gets off there. */
import { addressIn, lang } from './text/lang.ts';
import type { World } from './worlds/world.ts';

export interface Chapter {
  id: number;
  load: () => Promise<World>;
}
export const CHAPTERS: readonly Chapter[] = [
  { id: 1, load: async () => (await import('./worlds/machine.ts')).machine },
  { id: 2, load: async () => (await import('./worlds/village.ts')).village() },
  { id: 3, load: async () => (await import('./worlds/harbour.ts')).harbour() },
  { id: 4, load: async () => (await import('./worlds/studio.ts')).studio() },
  { id: 5, load: async () => (await import('./worlds/town.ts')).town() },
  { id: 6, load: async () => (await import('./worlds/field.ts')).field() },
];
/** What has to be finished for the whole chapter to be behind the player: the ride after it, or the last test of all. */
export const throughWith = (id: number, done: readonly string[]): boolean => done.includes(id < CHAPTERS.length ? `ride${id}` : 'table');

/** Which chapter the address asks for, or else the one visited last. */
export function chosen(search: string, last: number | undefined): Chapter {
  const open = (id: number) => CHAPTERS.find((c) => c.id === id);
  const asked = new URLSearchParams(search).get('chapter');
  return open(Number(asked)) ?? open(last ?? 1) ?? CHAPTERS[0]!;
}
export const addressOf = (id: number): string => addressIn(lang, `?chapter=${id}`);
