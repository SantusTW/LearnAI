/**
 * The chopper of a real, well known chat AI: the pieces "cl100k_base" that OpenAI
 * published for GPT-4. Only the pieces with Latin letters are included.
 */
export interface Piece {
  text: string;
  /** The number the AI gets to see. Null for signs that are not in our list. */
  id: number | null;
}

const PARTS = /'(?:s|t|re|ve|m|ll|d)|[^\r\n\p{L}\p{N}]?\p{L}+|\p{N}{1,3}| ?[^\s\p{L}\p{N}]+|\s+(?!\S)|\s+/giu;

export class RealChopper {
  private readonly ids = new Map<string, number>();

  /** One piece per line, in the order of their numbers. A tab and a number skip that many. */
  constructor(list: string) {
    let id = 0;
    for (const line of list.split('\n')) {
      if (line[0] === '\t') id += Number(line.slice(1));
      else this.ids.set(line, id++);
    }
  }

  chop(text: string): Piece[] {
    return (text.normalize('NFC').match(PARTS) ?? []).flatMap((part) => this.chopPart(part));
  }

  /** Joins the pair with the lowest number, until nothing can be joined any more. */
  private chopPart(part: string): Piece[] {
    const parts = [...part];
    while (parts.length > 1) {
      let best = Infinity;
      let at = -1;
      for (let i = 0; i + 1 < parts.length; i++) {
        const id = this.ids.get(parts[i]! + parts[i + 1]!);
        if (id !== undefined && id < best) {
          best = id;
          at = i;
        }
      }
      if (at < 0) break;
      parts.splice(at, 2, parts[at]! + parts[at + 1]!);
    }
    return parts.map((text) => ({ text, id: this.ids.get(text) ?? null }));
  }
}

let loading: Promise<RealChopper> | undefined;
/** Fetched when the player gets close to the room that needs it. */
export function loadRealChopper(): Promise<RealChopper> {
  loading ??= fetch(import.meta.env.BASE_URL + 'pieces.txt').then(async (r) => {
    if (!r.ok) throw new Error(`Could not load the pieces (${r.status}).`);
    return new RealChopper(await r.text());
  });
  loading.catch(() => (loading = undefined));
  return loading;
}
