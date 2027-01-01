/** The six stops of the journey. A chapter is only loaded when somebody gets off there. */
import { addressIn, lang } from './text/lang.ts';
import type { World } from './worlds/world.ts';

export interface Chapter {
  id: number;
  /** Missing as long as the chapter has not been built. */
  load?: () => Promise<World>;
}
export const CHAPTERS: readonly Chapter[] = [
  { id: 1, load: async () => (await import('./worlds/machine.ts')).machine },
  { id: 2, load: async () => (await import('./worlds/village.ts')).village() },
  { id: 3, load: async () => (await import('./worlds/harbour.ts')).harbour() },
  { id: 4 },
  { id: 5 },
  { id: 6 },
];
export const LAST_OPEN = Math.max(...CHAPTERS.filter((c) => c.load).map((c) => c.id));

/** Which chapter the address asks for, or else the one visited last. */
export function chosen(search: string, last: number | undefined): Chapter {
  const open = (id: number) => CHAPTERS.find((c) => c.id === id && c.load);
  const asked = new URLSearchParams(search).get('chapter');
  return open(Number(asked)) ?? open(last ?? 1) ?? CHAPTERS[0]!;
}
export const addressOf = (id: number): string => addressIn(lang, `?chapter=${id}`);
