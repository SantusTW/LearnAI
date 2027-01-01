/** Spoken lines that are made from other texts, the same way in every language. */
import { spoken } from '../data/expert-words.ts';
import type { WishId } from './en/wishes.ts';
import type { TalkLine } from './pack.ts';

const sentences = (s: string): string[] => s.match(/[^.?!]+[.?!]+/g)!.map((x) => x.trim());
/** The talk of the two experts: radio.1 is the first line, and so on. */
export const radioLines = (talk: readonly TalkLine[]) =>
  Object.fromEntries(talk.map((l, i) => [`radio.${i + 1}`, sentences(spoken(l.text))])) as Record<`radio.${number}`, string[]>;
/** The pieces that can be thrown at the Wish-Twister, as they are read out: twister.cake.1 and so on. */
export const wishLines = (wishes: Record<WishId, { answers: string[] }>) =>
  Object.fromEntries((Object.keys(wishes) as WishId[]).flatMap((id) =>
    wishes[id].answers.map((a, i) => [`twister.${id}.${i + 1}`, [`${a[0]!.toUpperCase()}${a.slice(1)}.`]]))) as Record<`twister.${WishId}.${1 | 2 | 3}`, string[]>;
