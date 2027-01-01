/** Progress and settings, kept in the player's own browser. */
import { KINDS, type Project } from './data/project.ts';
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
  /** What the player builds in the last chapter, and what it is called. */
  project?: Project;
  /** Missing until the player has chosen one. Then the language of the browser counts. */
  lang?: Lang;
}

const KEY = 'learnai';
export const DEFAULTS: Settings = { mouse: 1, angle: 72, volume: 0.7, voice: 1, captions: true };

/** No name on a sign is longer. */
export const LONGEST_NAME = 22;
/** Anything that is not a project becomes none. */
function projectIn(raw: unknown): Project | null {
  const p = raw as Partial<Project> | null | undefined;
  if (typeof p !== 'object' || !p || !KINDS.includes(p.kind!) || typeof p.name !== 'string' || !p.name.trim()) return null;
  return { kind: p.kind!, name: p.name.trim().slice(0, LONGEST_NAME) };
}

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
  const project = projectIn(data.project);
  return {
    version: 2,
    done: Array.isArray(data.done) ? data.done.filter((d) => typeof d === 'string') : [],
    ...(typeof data.chapter === 'number' && Number.isInteger(data.chapter) ? { chapter: data.chapter } : {}),
    ...(LANGS.includes(data.lang as Lang) ? { lang: data.lang as Lang } : {}),
    ...(project ? { project } : {}),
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
