/** The guide: speaks a line, shows it as subtitles, and remembers what was said. */
import recordings from '../data/voice.json';
import { type Speaker, speakerOf, voiceEn, type VoiceId } from '../text/voice-en.ts';
import type { Sound } from './sound.ts';

interface Line {
  text: string[];
  /** When each sentence starts, in seconds. */
  at: number[];
  length: number;
}
const LINES = recordings as Record<string, Line>;
/** How long to wait for a recording before going on with subtitles only. */
const PATIENCE = 1.5;

interface Job {
  id: VoiceId;
  end: () => void;
}

export class Guide {
  /** Tests let the guide talk faster. */
  speed = 1;
  private readonly sound: Sound;
  private readonly show: (sentence: string | null, who?: Speaker) => void;
  private readonly queue: Job[] = [];
  private current: { job: Job; line: Line; t: number; from: number | null; stop: () => void } | null = null;
  private readonly loaded = new Map<VoiceId, Promise<AudioBuffer | null>>();
  private starting = false;
  /** Counts line starts, so that a late recording can tell that it is not wanted any more. */
  private turn = 0;
  private loading: Job | null = null;
  private quiet: (() => void)[] = [];
  private last: VoiceId[] = [];
  /** Everything said so far, by room, to read again. */
  readonly said = new Map<string, VoiceId[]>();

  constructor(sound: Sound, show: (sentence: string | null, who?: Speaker) => void) {
    this.sound = sound;
    this.show = show;
  }

  get talking(): boolean {
    return this.current !== null || this.queue.length > 0 || this.starting;
  }

  /** Whose voice can be heard right now. */
  get speaker(): Speaker | null {
    return this.current ? speakerOf(this.current.job.id) : null;
  }

  /** Fetch recordings early, so that the voice does not come late. */
  prepare(prefix: string): void {
    for (const id of Object.keys(voiceEn) as VoiceId[]) if (id.startsWith(prefix)) void this.load(id);
  }
  private load(id: VoiceId): Promise<AudioBuffer | null> {
    let p = this.loaded.get(id);
    if (!p) {
      p = this.sound.record(id);
      this.loaded.set(id, p);
      // Try again later if it did not work.
      void p.then((b) => b === null && this.loaded.delete(id));
    }
    return p;
  }

  /** Say these lines after what is being said now. Resolves when they are over or skipped. */
  say(...ids: VoiceId[]): Promise<void> {
    this.last = ids;
    const all = Promise.all(ids.map((id) => new Promise<void>((end) => this.queue.push({ id, end }))));
    this.advance();
    return all.then(() => {});
  }
  /** Something new happened: stop talking about the old thing. */
  now(...ids: VoiceId[]): Promise<void> {
    this.hush();
    return this.say(...ids);
  }
  hush(): void {
    const { current } = this;
    this.turn++;
    this.starting = false;
    this.loading?.end();
    this.loading = null;
    current?.stop();
    this.current = null;
    this.show(null);
    const jobs = this.queue.splice(0);
    current?.job.end();
    for (const j of jobs) j.end();
    this.checkQuiet();
  }
  /** Resolves when nothing is being said. */
  settled(): Promise<void> {
    return this.talking ? new Promise((ok) => this.quiet.push(ok)) : Promise.resolve();
  }
  private checkQuiet(): void {
    if (this.talking) return;
    for (const ok of this.quiet.splice(0)) ok();
  }
  /** Skip the line that is being said. */
  skip(): void {
    this.current?.stop();
    this.finishLine();
  }
  repeat(): void {
    if (!this.talking && this.last.length) void this.say(...this.last);
  }

  private advance(): void {
    if (this.current || this.starting) return;
    const job = this.queue.shift();
    if (!job) return;
    this.starting = true;
    this.loading = job;
    const wait = this.speed > 1 ? Promise.resolve(null) : Promise.race([this.load(job.id), new Promise<null>((r) => setTimeout(r, PATIENCE * 1000, null))]);
    const turn = ++this.turn;
    void wait.then((buffer) => {
      // Hushed while the recording was still loading.
      if (turn !== this.turn) return;
      this.starting = false;
      this.loading = null;
      const line = LINES[job.id]!;
      this.current = { job, line, t: 0, from: buffer ? this.sound.now : null, stop: buffer ? this.sound.speak(buffer, speakerOf(job.id)) : () => {} };
    });
  }
  private finishLine(): void {
    const { current } = this;
    if (!current) return;
    this.current = null;
    this.show(null);
    current.job.end();
    this.advance();
    this.checkQuiet();
  }

  update(dt: number): void {
    const c = this.current;
    if (!c) return;
    c.t = c.from === null ? c.t + dt * this.speed : this.sound.now - c.from;
    if (c.t >= c.line.length + 0.15) {
      this.finishLine();
      return;
    }
    let i = 0;
    while (i + 1 < c.line.at.length && c.line.at[i + 1]! <= c.t) i++;
    this.show(c.line.text[i]!, speakerOf(c.job.id));
  }

  remember(room: string, ids: VoiceId[]): void {
    const list = this.said.get(room) ?? [];
    for (const id of ids) if (!list.includes(id)) list.push(id);
    this.said.set(room, list);
  }
}
