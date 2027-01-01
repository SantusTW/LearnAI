/** The test at the end of chapter 1: which wrong claims there are, and which ones a player gets. */
import { type Rng } from '../ai/rng.ts';

/** Every claim belongs to the room where the player has seen what is true. */
export const CLAIMS = {
  twice: 'nextWord',
  whole: 'nextWord',
  likely: 'nextWord',
  rules: 'feed',
  sure: 'feed',
  cook: 'feed',
  valley: 'hill',
  stuck: 'hill',
  giant: 'hill',
  berry: 'chopper',
  piece: 'chopper',
  letters: 'city',
  exact: 'city',
  apple: 'city',
  alone: 'spots',
  few: 'spots',
  forever: 'shelf',
  once: 'shelf',
  link: 'trust',
  medicine: 'trust',
} as const;
export type ClaimId = keyof typeof CLAIMS;
export type TestedRoom = (typeof CLAIMS)[ClaimId];
export const TESTED: readonly TestedRoom[] = ['nextWord', 'feed', 'hill', 'chopper', 'city', 'spots', 'shelf', 'trust'];

export function shuffle<T>(list: readonly T[], rng: Rng): T[] {
  const out = [...list];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [out[i], out[j]] = [out[j]!, out[i]!];
  }
  return out;
}

/** One claim from every room, mixed. */
export function drawClaims(rng: Rng): ClaimId[] {
  const ids = Object.keys(CLAIMS) as ClaimId[];
  return shuffle(TESTED.flatMap((room) => shuffle(ids.filter((id) => CLAIMS[id] === room), rng).slice(0, 1)), rng);
}

/** What happened in one test. */
export class Score {
  private readonly missed = new Set<ClaimId>();
  private readonly asked: readonly ClaimId[];

  constructor(asked: readonly ClaimId[]) {
    this.asked = [...asked];
  }
  miss(id: ClaimId): void {
    this.missed.add(id);
  }
  /** Whether the claim of this room was answered right at the first try. */
  knew(room: TestedRoom): boolean {
    return this.asked.some((id) => CLAIMS[id] === room && !this.missed.has(id));
  }
  /** The first room to look at again, if there is one. */
  get weakest(): TestedRoom | null {
    return TESTED.find((room) => !this.knew(room)) ?? null;
  }
  get right(): number {
    return TESTED.filter((room) => this.knew(room)).length;
  }
}
