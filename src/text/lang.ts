/** The language of the game. It is chosen once, before anything else is loaded. */
import { readBooksIn } from '../data/books.ts';
import type { Text } from './en/text.ts';
import type { VoiceId } from './en/voice.ts';
import { type Lang, LANGS, type Pack } from './pack.ts';

export type { Lang, Pack, Text, VoiceId };
export { LANGS };
const PACKS: Record<Lang, () => Promise<Pack>> = {
  en: async () => (await import('./en/index.ts')).english,
  de: async () => (await import('./de/index.ts')).german,
};

// Empty until `use` has been called. Everything that needs them is loaded after that.
export let lang: Lang = 'en';
export let pack = undefined as unknown as Pack;
export let text = undefined as unknown as Text;
export let voice = undefined as unknown as Pack['voice'];

export async function use(which: Lang): Promise<void> {
  pack = await PACKS[which]();
  lang = which;
  text = pack.text;
  voice = pack.voice;
  readBooksIn(which);
}

/** All languages with their own names. This list is the same in every language. */
export const LANGUAGES: Record<Lang, string> = { en: 'English', de: 'Deutsch' };

const isLang = (s: unknown): s is Lang => LANGS.includes(s as Lang);
/** What the address asks for, or else what was chosen before, or else what the browser speaks. */
export function wanted(search: string, saved: unknown, browser: readonly string[]): Lang {
  const asked = new URLSearchParams(search).get('lang');
  if (isLang(asked)) return asked;
  if (isLang(saved)) return saved;
  return browser.map((b) => b.slice(0, 2).toLowerCase()).find(isLang) ?? 'en';
}
/** A number the way people write it in this language. */
export const num = (n: number, digits = 0): string => n.toLocaleString(lang, { minimumFractionDigits: digits, maximumFractionDigits: digits });
