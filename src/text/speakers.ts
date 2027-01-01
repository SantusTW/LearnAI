/** Who says which line. This is the same in every language. */
import { pack } from './lang.ts';

export type Speaker = 'guide' | 'boss' | 'ai' | 'pip' | 'ada' | 'theo' | 'rosa' | 'twister' | 'nonstop' | 'guest' | 'bot' | 'copycat' | 'caller' | 'tape' | 'mayor' | 'yes';
/** Who says this line. */
export function speakerOf(id: string): Speaker {
  if (/^boss\.(says\.|\w+\.claim$)/.test(id)) return 'boss';
  const radio = /^radio\.(\d+)$/.exec(id);
  if (radio) return pack.expert.talk[Number(radio[1]) - 1]!.who;
  // Everybody else stands in the middle of the name of the line.
  return (/\.(boss|ai|pip|ada|theo|rosa|twister|nonstop|guest|bot|copycat|caller|tape|mayor|yes)\./.exec(id)?.[1] as Speaker | undefined) ?? 'guide';
}
