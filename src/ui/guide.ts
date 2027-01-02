/** The guide: speaks a line, shows it as subtitles, and remembers what was said. */
import { pack, voice, type VoiceId } from '../text/lang.ts';
import type { Spoken } from '../text/pack.ts';
import { type Speaker, speakerOf } from '../text/speakers.ts';
import type { Sound } from './sound.ts';

/** How long to wait for a recording before going on with subtitles only. */
const PATIENCE = 1.5;
/** Whoever has heard this share of an aside knows what it is about. */
const ENOUGH = 0.7;

/** A line without a recording still has subtitles, as long as it takes to read them. */
function silent(text: string[]): Spoken {
  const long = text.map((t) => 0.8 + t.length * 0.06);
  return { text, at: long.map((_, i) => long.slice(0, i).reduce((a, b) => a + b, 0)), length: long.reduce((a, b) => a + b, 0) };
}

interface Job {
  id: VoiceId;
  end: () => void;
  /** Not part of a lesson: makes room as soon as the lesson goes on. */
  aside?: boolean;
}

interface Running {
  job: Job;
  line: Spoken;
  t: number;
  /** When its recording began. Null without one. */
  from: number | null;
  stop: () => void;
}

export class Guide {
  /** Tests let the guide talk faster. */
  speed = 1;
  private readonly sound: Sound;
  private readonly show: (sentence: string | null, who?: Speaker) => void;
  private readonly queue: Job[] = [];
  private current: Running | null = null;
  private readonly loaded = new Map<VoiceId, Promise<AudioBuffer | null>>();
  private starting = false;
  /** Counts line starts, so that a late recording can tell that it is not wanted any more. */
  private turn = 0;
  private loading: Job | null = null;
  private quiet: (() => void)[] = [];
  private last: VoiceId[] = [];
  /** Seconds since the last word. */
  quietFor = 0;
  private over = false;
  /** Everything said so far, by room, to read again. */
  readonly said = new Map<string, VoiceId[]>();

  constructor(sound: Sound, show: (sentence: string | null, who?: Speaker) => void) {
    this.sound = sound;
    this.show = show;
  }

  /** A lesson is going on. Asides do not count, nothing waits for them. */
  get talking(): boolean {
    return (this.current !== null && !this.current.job.aside) || this.queue.length > 0 || this.starting;
  }
  /** Somebody can be heard, no matter who. */
  get busy(): boolean {
    return this.talking || this.current !== null;
  }

  /** Whose voice can be heard right now. */
  get speaker(): Speaker | null {
    return this.current ? speakerOf(this.current.job.id) : null;
  }

  /** Fetch recordings early, so that the voice does not come late. */
  prepare(prefix: string): void {
    for (const id of Object.keys(voice) as VoiceId[]) if (id.startsWith(prefix)) void this.load(id);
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
    if (this.over) return new Promise(() => {});
    this.dismiss();
    this.last = ids;
    const all = Promise.all(ids.map((id) => new Promise<void>((end) => this.queue.push({ id, end }))));
    this.advance();
    return all.then(() => {});
  }
  /** Only if nobody speaks, and only until the lesson goes on. Tells whether it was heard. */
  async aside(id: VoiceId): Promise<boolean> {
    const { turn } = this;
    const buffer = await this.recording(id);
    if (this.busy || turn !== this.turn) return false;
    let line: Running | undefined;
    await new Promise<void>((end) => (line = this.begin({ id, end, aside: true }, buffer)));
    return line!.t / line!.line.length > ENOUGH;
  }
  /** The player walks on, so the aside ends. */
  dismiss(): void {
    if (this.current?.job.aside) this.cut();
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
  /** This world is over. No lesson of it goes on, not even those that wait for the end of a sentence. */
  end(): void {
    this.over = true;
    this.turn++;
    this.current?.stop();
    this.current = this.loading = null;
    this.queue.length = this.quiet.length = 0;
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
    // Nobody wants to hear that again.
    if (this.current) this.current.t = this.current.line.length;
    this.cut();
  }
  private cut(): void {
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
    const turn = ++this.turn;
    void this.recording(job.id).then((buffer) => {
      // Hushed while the recording was still loading.
      if (turn !== this.turn) return;
      this.starting = false;
      this.loading = null;
      this.begin(job, buffer);
    });
  }
  /** Null if it takes too long: then there are only subtitles. */
  private recording(id: VoiceId): Promise<AudioBuffer | null> {
    if (this.speed > 1) return Promise.resolve(null);
    return Promise.race([this.load(id), new Promise<null>((r) => setTimeout(r, PATIENCE * 1000, null))]);
  }
  private begin(job: Job, buffer: AudioBuffer | null): Running {
    const line = pack.recordings[job.id] ?? silent(voice[job.id]);
    const stop = buffer ? this.sound.speak(buffer, speakerOf(job.id)) : () => {};
    return (this.current = { job, line, t: 0, from: buffer ? this.sound.now : null, stop });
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
    this.quietFor = this.busy ? 0 : this.quietFor + dt;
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
