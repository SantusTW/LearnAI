/** Progress and settings, kept in the player's own browser. */
import { type Lang, LANGS } from './text/pack.ts';

export interface Settings {
  mouse: number;
  angle: number;
  /** Loudness of sounds, and of the guide. */
  volume: number;
  voice: number;
  captions: boolean;
}
export interface SaveData {
  /** Raised when rooms change so much that old progress no longer fits. */
  version: 2;
  done: string[];
  settings: Settings;
  /** The chapter that was visited last. */
  chapter?: number;
  /** Missing until the player has chosen one. Then the language of the browser counts. */
  lang?: Lang;
}

const KEY = 'learnai';
export const DEFAULTS: Settings = { mouse: 1, angle: 72, volume: 0.7, voice: 1, captions: true };

const clamp = (v: unknown, lo: number, hi: number, or: number) => (typeof v === 'number' && Number.isFinite(v) ? Math.min(hi, Math.max(lo, v)) : or);

/** Accepts anything, returns something usable. */
export function readSave(raw: string | null): SaveData {
  let data: Partial<SaveData> = {};
  try {
    const parsed: unknown = JSON.parse(raw ?? '{}');
    if (typeof parsed === 'object' && parsed !== null && (parsed as SaveData).version === 2) data = parsed as SaveData;
  } catch {
    // Broken data counts as no data.
  }
  const s: Partial<Settings> = data.settings ?? {};
  return {
    version: 2,
    done: Array.isArray(data.done) ? data.done.filter((d) => typeof d === 'string') : [],
    ...(typeof data.chapter === 'number' && Number.isInteger(data.chapter) ? { chapter: data.chapter } : {}),
    ...(LANGS.includes(data.lang as Lang) ? { lang: data.lang as Lang } : {}),
    settings: {
      mouse: clamp(s.mouse, 0.2, 3, DEFAULTS.mouse),
      angle: clamp(s.angle, 55, 100, DEFAULTS.angle),
      volume: clamp(s.volume, 0, 1, DEFAULTS.volume),
      voice: clamp(s.voice, 0, 1, DEFAULTS.voice),
      captions: typeof s.captions === 'boolean' ? s.captions : DEFAULTS.captions,
    },
  };
}

export function loadSave(): SaveData {
  try {
    return readSave(localStorage.getItem(KEY));
  } catch {
    return readSave(null);
  }
}

export function store(data: SaveData): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(data));
  } catch {
    // Private windows may refuse. The game works without saving.
  }
}
