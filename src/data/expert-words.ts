/**
 * The thread through all chapters: a talk between two experts. At first it is only noise. Every word
 * lights up once the player has been in the room that shows what it means. What the words are called
 * and what they mean in plain words stands in the package of each language.
 */
import { pack } from '../text/lang.ts';

export const WORDS = {
  model: { chapter: 1, room: 'feed' },
  training: { chapter: 1, room: 'feed' },
  parameters: { chapter: 1, room: 'feed' },
  loss: { chapter: 1, room: 'hill' },
  token: { chapter: 1, room: 'chopper' },
  embedding: { chapter: 1, room: 'city' },
  attention: { chapter: 1, room: 'spots' },
  window: { chapter: 1, room: 'shelf' },
  hallucinate: { chapter: 1, room: 'trust' },

  prompt: { chapter: 2, room: 'gaps' },
  context: { chapter: 2, room: 'background' },
  fewShot: { chapter: 2, room: 'show' },
  grounding: { chapter: 2, room: 'letter' },
  iterate: { chapter: 2, room: 'steps' },
  system: { chapter: 2, room: 'magic' },

  tools: { chapter: 3, room: 'lookout' },
  mcp: { chapter: 3, room: 'plug' },
  agent: { chapter: 3, room: 'crane' },
  loop: { chapter: 3, room: 'crane' },
  injection: { chapter: 3, room: 'bottle' },
  human: { chapter: 3, room: 'stamp' },
  rag: { chapter: 3, room: 'archive' },

  multimodal: { chapter: 4, room: 'camera' },
  diffusion: { chapter: 4, room: 'darkroom' },
  watermark: { chapter: 4, room: 'seal' },
  deepfake: { chapter: 4, room: 'evidence' },

  bias: { chapter: 5, room: 'files' },
  alignment: { chapter: 5, room: 'mirror' },
  open: { chapter: 5, room: 'open' },
  inference: { chapter: 5, room: 'power' },

  evals: { chapter: 6, room: 'track' },
  tuning: { chapter: 6, room: 'repair' },
} as const satisfies Record<string, { chapter: number; room: string }>;
export type WordId = keyof typeof WORDS;
export const WORD_IDS = Object.keys(WORDS) as WordId[];

export interface TalkPart {
  text: string;
  word?: WordId;
}
/** Splits a line into plain text and expert words. */
export function partsOf(line: string): TalkPart[] {
  return line.split(/(\{[^}]+\})/).filter(Boolean).map((p) => {
    const m = /^\{(\w+)\|([^}]+)\}$/.exec(p);
    return m ? { text: m[2]!, word: m[1] as WordId } : { text: p };
  });
}
export const spoken = (line: string): string => partsOf(line).map((p) => p.text).join('');

export const isKnown = (id: WordId, done: readonly string[]): boolean => done.includes(WORDS[id].room);
export interface Known {
  known: { word: string; plain: string }[];
  of: number;
}
export const wordsKnown = (done: readonly string[]): Known => ({ known: WORD_IDS.filter((id) => isKnown(id, done)).map((id) => pack.expert.words[id]), of: WORD_IDS.length });

/** The room in which the player finds out why something goes wrong, for each of the reasons. */
export const REASON_ROOMS = ['nextWord', 'trust', 'feed', 'chopper', 'spots', 'shelf', 'gaps', 'background', 'show', 'letter', 'steps', 'magic', 'lookout', 'crane', 'cargo', 'archive', 'bottle', 'stamp', 'darkroom', 'propstore', 'camera', 'evidence', 'glass', 'files', 'mirror', 'power', 'court', 'shed', 'track', 'repair'] as const;
export const reasonsKnown = (done: readonly string[]) => pack.expert.reasons.filter((_, i) => done.includes(REASON_ROOMS[i]!));
