/** The language of the game. It is chosen once, before anything else is loaded. */
import { readBooksIn } from '../data/books.ts';
import type { Text } from './en/text.ts';
import type { VoiceId } from './en/voice.ts';
import { testing } from '../testing.ts';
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
/** What the address asks for (/de/ or ?lang=de), or else what was chosen before, or else what the browser speaks. */
export function wanted({ pathname, search }: { pathname: string; search: string }, saved: unknown, browser: readonly string[]): Lang {
  const asked = [/\/([a-z]+)\/?(?:index\.html)?$/.exec(pathname)?.[1], new URLSearchParams(search).get('lang')].find(isLang);
  if (asked) return asked;
  if (isLang(saved)) return saved;
  return browser.map((b) => b.slice(0, 2).toLowerCase()).find(isLang) ?? 'en';
}
/** Every language has its own address. Everything else in the address stays, but chapters are only chosen there while testing. */
export function addressIn(l: Lang, search = ''): string {
  const rest = new URLSearchParams(search);
  rest.delete('lang');
  if (!testing) rest.delete('chapter');
  return `${import.meta.env.BASE_URL}${l}/${rest.size ? `?${rest}` : ''}`;
}
/** A number the way people write it in this language. */
export const num = (n: number, digits = 0): string => n.toLocaleString(lang, { minimumFractionDigits: digits, maximumFractionDigits: digits });
