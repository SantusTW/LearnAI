/**
 * Footsteps and voices are recordings, everything else is made here.
 * The machine speaks with single recorded words that are played one by one.
 */
import stepTimes from '../data/steps.json';
import { lang, pack } from '../text/lang.ts';
import type { Speaker } from '../text/speakers.ts';

export type Ground = 'grass' | 'path' | 'stone' | 'wood';
/** Where the player is, for what can be heard in the background. */
export type Place = 'hall' | 'print' | 'library' | 'hill' | 'factory' | 'city' | 'theatre' | 'store' | 'lab' | 'workshop' | 'arena' | 'train' | 'village' | 'harbour' | 'studio' | 'town' | 'field';
/** Start and length of every recorded step, left and right foot in turn. */
const STEPS = stepTimes as unknown as Record<Ground, [number, number][]>;

export class Sound {
  private ctx: BaseAudioContext | undefined;
  private fx: GainNode | undefined;
  private air: GainNode | undefined;
  private robot: AudioNode | undefined;
  private guide: GainNode | undefined;
  private arena: AudioNode | undefined;
  private radio: AudioNode | undefined;
  private noise: AudioBuffer | undefined;
  private words: Promise<AudioBuffer | null> | undefined;
  private levels = { sounds: 0.7, voice: 1 };
  private steps: AudioBuffer | null = null;
  private foot = 0;
  private lastStep = [-1, -1];
  private nextSmall = 5;

  /** A given context is only for tests. The game starts its own after the first click. */
  constructor(given?: BaseAudioContext) {
    if (given) this.build(given);
  }

  /** Browsers only allow sound after a click. */
  wake(): void {
    try {
      if (!this.ctx) this.build(new AudioContext());
      this.pause(false);
    } catch {
      // No sound device: the game works silently, with subtitles.
    }
  }
  pause(on: boolean): void {
    if (!(this.ctx instanceof AudioContext)) return;
    void (on ? this.ctx.suspend() : this.ctx.resume());
  }
  setLevels(sounds: number, voice: number): void {
    this.levels = { sounds, voice };
    if (this.fx) this.fx.gain.value = sounds;
    if (this.air) this.air.gain.value = sounds;
    if (this.guide) this.guide.gain.value = voice;
  }

  private build(ctx: BaseAudioContext): void {
    this.ctx = ctx;
    const gain = (v: number, to: AudioNode) => {
      const g = ctx.createGain();
      g.gain.value = v;
      g.connect(to);
      return g;
    };
    // Keeps many sounds at once from distorting.
    const limit = ctx.createDynamicsCompressor();
    limit.threshold.value = -9;
    limit.ratio.value = 8;
    limit.connect(ctx.destination);
    this.fx = gain(this.levels.sounds, limit);
    this.air = gain(this.levels.sounds, limit);
    this.guide = gain(this.levels.voice, limit);
    // The Know-It-All stands in a big arena: more bass and an echo.
    const bass = ctx.createBiquadFilter();
    bass.type = 'lowshelf';
    bass.frequency.value = 260;
    bass.gain.value = 5;
    const echo = ctx.createDelay(1);
    echo.delayTime.value = 0.17;
    const fading = gain(0.3, echo);
    bass.connect(this.guide);
    bass.connect(echo);
    echo.connect(fading);
    echo.connect(gain(0.22, this.guide));
    this.arena = bass;
    // Voices from a radio have no low and no high notes.
    const low = ctx.createBiquadFilter();
    low.type = 'highpass';
    low.frequency.value = 420;
    const high = ctx.createBiquadFilter();
    high.type = 'lowpass';
    high.frequency.value = 3200;
    low.connect(high);
    high.connect(gain(1.35, this.guide));
    this.radio = low;

    this.noise = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const d = this.noise.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;

    // The machine's voice: a small speaker with a metallic buzz.
    const band = ctx.createBiquadFilter();
    band.type = 'bandpass';
    band.frequency.value = 1300;
    band.Q.value = 0.6;
    const ring = gain(0.55, this.guide);
    const buzz = ctx.createOscillator();
    buzz.frequency.value = 62;
    buzz.connect(gain(0.45, ring.gain as unknown as AudioNode));
    buzz.start();
    band.connect(ring);
    this.robot = gain(1.5, band);
    this.wind();
    this.ready = this.fetch('sounds/steps').then((b) => void (this.steps = b));
  }
  /** Done when the footsteps are loaded. */
  ready: Promise<void> = Promise.resolve();

  // --- building blocks -------------------------------------------------------

  private note(freq: number, at: number, length: number, loud: number, type: OscillatorType = 'triangle', to = freq): void {
    if (!this.ctx || !this.fx) return;
    const t = this.ctx.currentTime + at;
    const osc = this.ctx.createOscillator();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    osc.frequency.exponentialRampToValueAtTime(to, t + length);
    osc.connect(this.shape(t, length, loud));
    osc.start(t);
    osc.stop(t + length + 0.02);
  }
  private rustle(freq: number, at: number, length: number, loud: number, width = 0.8, kind: BiquadFilterType = 'bandpass'): void {
    if (!this.ctx || !this.fx || !this.noise) return;
    const t = this.ctx.currentTime + at;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noise;
    const f = this.ctx.createBiquadFilter();
    f.type = kind;
    f.frequency.value = freq;
    f.Q.value = width;
    src.connect(f).connect(this.shape(t, length, loud));
    src.start(t, Math.random() * 1.5, length + 0.02);
  }
  private shape(t: number, length: number, loud: number): GainNode {
    const g = this.ctx!.createGain();
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(loud, t + 0.006);
    g.gain.exponentialRampToValueAtTime(0.0001, t + length);
    g.connect(this.fx!);
    return g;
  }

  // --- moving around ---------------------------------------------------------

  /** One recorded step. Never the same one twice in a row, and always a little different. */
  step(ground: Ground, hard = 1, after = 0, pitch = 1): void {
    if (!this.ctx || !this.fx || !this.steps) return;
    this.foot ^= 1;
    const all = STEPS[ground];
    const free = all.map((_, i) => i).filter((i) => i % 2 === this.foot && i !== this.lastStep[this.foot]);
    const i = free[Math.floor(Math.random() * free.length)]!;
    this.lastStep[this.foot] = i;
    const [start, length] = all[i]!;
    const src = this.ctx.createBufferSource();
    src.buffer = this.steps;
    src.playbackRate.value = pitch * (0.95 + Math.random() * 0.1);
    const g = this.ctx.createGain();
    g.gain.value = 0.75 * hard * (0.85 + Math.random() * 0.3);
    src.connect(g).connect(this.fx);
    src.start(this.ctx.currentTime + after, start, length);
  }
  /** Pushing off with one foot. */
  jump(ground: Ground): void { this.step(ground, 0.8, 0, 1.15); }
  /** Both feet, one just after the other, heavier than a step. */
  land(ground: Ground): void { this.step(ground, 1.4, 0, 0.86); this.step(ground, 1.1, 0.035, 0.9); }

  // --- things ----------------------------------------------------------------

  tap(): void { this.rustle(2200, 0, 0.04, 0.9, 1.2); this.note(340, 0, 0.1, 0.6, 'triangle', 230); }
  button(): void { this.note(160, 0, 0.1, 0.7, 'square', 85); this.rustle(1500, 0, 0.05, 1.1, 1.2); this.note(520, 0.08, 0.14, 0.45, 'triangle', 570); }
  /** An AI writes another word. */
  type(): void { this.rustle(3200, 0, 0.018, 0.22, 1.3); }
  /** The wheels of the train cross a gap between two rails. */
  rail(quiet: boolean, after = 0): void { const l = quiet ? 0.05 : 0.11; [after, after + 0.13].forEach((at) => { this.note(92, at, 0.07, l, 'sine', 70); this.rustle(1100, at, 0.03, l * 0.9, 1); }); }
  whistle(): void { [[740, 0, 0.35], [880, 0, 0.35], [740, 0.45, 0.8], [880, 0.45, 0.8]].forEach(([f, at, long]) => this.note(f!, at!, long!, 0.12, 'triangle', f! * 0.985)); this.rustle(2600, 0, 1.2, 0.05, 0.6); }
  steam(): void { this.rustle(3600, 0, 1.3, 0.28, 0.4); this.rustle(2000, 0.1, 0.9, 0.15, 0.5); }
  /** The horn of a big ship. */
  horn(): void { [98, 147].forEach((f) => { this.note(f, 0, 1.7, 0.3, 'sawtooth', f * 0.985); this.note(f * 2, 0, 1.5, 0.1, 'triangle', f * 1.97); }); this.rustle(300, 0, 1.3, 0.12, 0.5); }
  /** Time runs backwards: everything slides up again. */
  rewind(): void { for (let i = 0; i < 16; i++) this.note(260 + i * 42, i * 0.06, 0.07, 0.17, 'triangle', 340 + i * 50); this.rustle(900, 0, 1, 0.16, 0.5); }
  /** A rubber stamp comes down on paper. */
  stamp(): void { this.note(120, 0, 0.12, 0.8, 'sine', 62); this.rustle(900, 0, 0.06, 1, 0.8); }
  /** The bell of the harbour. */
  ring(): void { [0, 0.55].forEach((at) => [660, 1320, 1990].forEach((f, i) => this.note(f, at, 1.1 - i * 0.25, 0.22 / (i + 1), 'sine'))); }
  /** One more coin is gone. */
  coin(): void { [1660, 2210].forEach((f, i) => this.note(f, i * 0.06, 0.16, 0.1, 'triangle')); }
  /** The crane moves along its rail. */
  motor(length = 0.8): void { this.note(74, 0, length, 0.3, 'sawtooth', 82); this.rustle(420, 0, length, 0.22, 0.7); }
  gust(): void { this.rustle(700, 0, 0.9, 0.9, 0.5); this.rustle(1400, 0.15, 0.7, 0.5, 0.6); }
  /** Thunder far away. */
  thunder(): void { this.rustle(120, 0, 1.8, 1.6, 0.5, 'lowpass'); }
  door(): void { this.rustle(600, 0, 0.25, 0.4, 0.6); this.note(120, 0.25, 0.12, 0.5, 'sine', 70); [784, 988].forEach((f, i) => this.note(f, 0.32 + i * 0.14, 0.3, 0.14, 'sine')); }
  /** One of the giant keys at the entrance goes down. */
  key(): void { this.rustle(1700, 0, 0.03, 0.55, 1.1); this.note(210, 0.005, 0.07, 0.28, 'triangle', 150); this.rustle(900, 0.05, 0.04, 0.25, 0.9); }
  lift(): void { this.rustle(2600, 0, 0.1, 0.9, 0.7); [392, 587].forEach((f, i) => this.note(f, 0.03 + i * 0.07, 0.2, 0.5, 'triangle', f * 1.04)); }
  putBack(): void { [494, 330].forEach((f, i) => this.note(f, i * 0.07, 0.13, 0.28)); this.note(110, 0.1, 0.1, 0.4, 'sine', 65); }
  swallow(): void { this.note(330, 0, 0.35, 0.4, 'sawtooth', 70); this.rustle(500, 0.12, 0.3, 0.45, 0.8); this.note(75, 0.36, 0.2, 0.55, 'sine', 45); }
  plank(i: number): void { this.note(170 + i * 14, 0, 0.13, 0.5, 'triangle', 110 + i * 14); this.rustle(800, 0, 0.05, 0.25); }
  /** A likelier word sounds higher. */
  pillar(chance: number, i: number): void { this.note(196 + chance * 560, i * 0.07, 0.34, 0.5, 'triangle', 210 + chance * 620); }
  knob(i: number): void { for (let n = 0; n < 5; n++) this.rustle(2800, i * 0.05 + n * 0.055, 0.028, 1.5, 1.6); }
  tick(good: number): void { this.rustle(3000, 0, 0.02, 0.8, 1.4); this.note(260 + good * 520, 0, 0.06, 0.24, 'square'); }
  no(): void { this.note(196, 0, 0.16, 0.42, 'square', 180); this.note(147, 0.15, 0.24, 0.42, 'square', 130); }
  good(): void { [523, 659, 784].forEach((f, i) => this.note(f, i * 0.08, 0.32, 0.36)); }
  win(): void { [392, 523, 659, 784, 1047].forEach((f, i) => this.note(f, i * 0.1, 0.5, 0.36)); }

  // --- the test ----------------------------------------------------------------

  /** A block flies through the air. */
  toss(): void { this.rustle(700, 0, 0.3, 0.7, 0.7); this.rustle(1500, 0.08, 0.35, 0.45, 0.7); }
  /** A shield breaks into pieces. */
  shatter(): void {
    this.note(90, 0, 0.35, 0.9, 'sine', 40);
    this.rustle(1800, 0, 0.25, 1.3, 0.5);
    for (let i = 0; i < 7; i++) this.note(1300 + Math.random() * 1900, 0.03 + i * 0.045, 0.16, 0.16, 'triangle');
  }
  /** Bounces off without doing anything. */
  clang(): void { [310, 467, 733].forEach((f) => this.note(f, 0, 0.5, 0.22, 'triangle', f * 0.99)); this.rustle(2600, 0, 0.05, 0.9, 1.2); }
  /** Something heavy lands. */
  /** Something falls into water. */
  splash(big: number): void { this.rustle(900, 0, 0.3, 1.1 * big, 0.5); this.rustle(2600, 0.05, 0.45, 0.6 * big, 0.5); this.note(240, 0, 0.16, 0.5 * big, 'sine', 90); }
  thump(): void { this.note(100, 0, 0.28, 0.9, 'sine', 42); this.rustle(420, 0, 0.18, 0.9, 0.6); }
  /** All the little robots in the arena are happy. */
  cheer(): void {
    for (let i = 0; i < 16; i++) { const f = 480 + Math.random() * 620; this.note(f, Math.random() * 0.9, 0.16, 0.07, 'triangle', f * 1.35); }
    for (let i = 0; i < 22; i++) this.rustle(1500 + Math.random() * 900, 0.1 + i * 0.07 + Math.random() * 0.05, 0.04, 0.32, 0.9);
  }
  /** A deep roll while something huge wakes up or falls. */
  rumble(length = 1.6): void { this.rustle(85, 0, length, 3, 0.5, 'lowpass'); this.note(55, 0, length, 0.5, 'sine', 38); }

  /** The blade comes down. */
  chop(): void { this.rustle(3200, 0, 0.05, 1.5, 0.6); this.note(720, 0.012, 0.09, 0.3, 'triangle', 640); this.note(130, 0.02, 0.14, 0.9, 'sine', 60); }
  /** A lamp is switched on. */
  lamp(): void { this.rustle(3600, 0, 0.018, 1.1, 1.6); this.note(880, 0.03, 0.4, 0.16, 'sine', 890); }
  /** One hop of the little robot. */
  hop(size: number): void { this.note(420 - size * 180, 0, 0.12, 0.3, 'triangle', 560 - size * 200); this.rustle(700, 0.05, 0.06, 0.5); }

  // --- the air ---------------------------------------------------------------

  private wind(): void {
    const ctx = this.ctx!;
    const src = ctx.createBufferSource();
    src.buffer = this.noise!;
    src.loop = true;
    const low = ctx.createBiquadFilter();
    low.type = 'lowpass';
    low.frequency.value = 330;
    const g = ctx.createGain();
    g.gain.value = 0.2;
    const slow = ctx.createOscillator();
    slow.frequency.value = 0.09;
    const depth = ctx.createGain();
    depth.gain.value = 0.09;
    slow.connect(depth).connect(g.gain);
    src.connect(low).connect(g).connect(this.air!);
    src.start();
    slow.start();
  }
  /** Now and then something quiet that belongs to this place. Nothing while the guide speaks. */
  live(dt: number, place: Place, hush: boolean): void {
    this.nextSmall -= dt;
    if (this.nextSmall > 0 || hush) return;
    this.nextSmall = 4 + Math.random() * 7;
    const list = this.small[place];
    list[Math.floor(Math.random() * list.length)]!();
  }
  readonly small: Record<Place, (() => void)[]> = {
    hall: [() => this.gear(), () => this.chime()],
    // The press comes down, and paper is pulled out.
    print: [() => { this.note(84, 0, 0.16, 0.16, 'sine', 60); this.rustle(700, 0, 0.07, 0.12, 0.8); this.page(0.2); }, () => this.page()],
    library: [() => this.page(), () => this.page(), () => this.shelved()],
    hill: [() => this.birdsong(), () => this.gear()],
    // Something rolls over the belt, and a pipe lets off steam.
    factory: [() => { for (let i = 0; i < 5; i++) this.rustle(1300, i * 0.085, 0.03, 0.2, 1.3); }, () => this.rustle(4200, 0, 0.55, 0.1, 0.5), () => this.gear()],
    city: [() => this.birdsong(), () => [1180, 1180].forEach((f, i) => this.note(f, i * 0.16, 0.3, 0.05, 'sine'))],
    // The audience moves in its seats.
    theatre: [() => this.murmur(5, 0.035), () => this.rustle(480, 0, 0.3, 0.32, 0.6)],
    store: [() => this.shelved(), () => [700, 700].forEach((f, i) => this.note(f, i * 0.2, 0.1, 0.05, 'triangle'))],
    // Bubbles, and two glasses that touch.
    lab: [() => { for (let i = 0; i < 5; i++) { const f = 320 + Math.random() * 260; this.note(f, i * 0.11, 0.07, 0.11, 'sine', f * 1.7); } }, () => [2350, 3120].forEach((f, i) => this.note(f, i * 0.03, 0.35, 0.05, 'sine'))],
    workshop: [() => [0, 0.34].forEach((at) => { this.note(880, at, 0.09, 0.07, 'triangle', 760); this.rustle(1900, at, 0.03, 0.22, 1.2); }), () => [0, 0.22, 0.44].forEach((at) => this.rustle(2600, at, 0.16, 0.09, 0.7))],
    arena: [() => this.murmur(8, 0.045)],
    train: [() => this.note(1480, 0, 0.5, 0.03, 'sine')],
    village: [() => this.birdsong(), () => this.birdsong(), () => this.rustle(900, 0, 1.4, 0.05, 0.4)],
    harbour: [() => this.wave(), () => this.wave(), () => this.gull(), () => this.gull(), () => this.bell()],
    town: [() => this.birdsong(), () => this.birdsong(), () => this.bicycle(), () => this.murmur(4, 0.025), () => this.tower()],
    field: [() => this.birdsong(), () => this.birdsong(), () => this.sheep(), () => this.rustle(900, 0, 1.6, 0.05, 0.4)],
    studio: [() => this.crickets(), () => this.crickets(), () => this.projector(), () => this.clapper(0.1), () => this.murmur(4, 0.03)],
  };
  /** Water runs up against the quay and back again. */
  private wave(): void { this.rustle(620, 0, 1.5, 0.16, 0.4); this.rustle(1500, 0.5, 1.5, 0.08, 0.5); }
  /** A gull cries, two or three times. */
  gull(loud = 0.035): void { for (let i = 0, n = 2 + Math.floor(Math.random() * 2); i < n; i++) { const f = 1250 + Math.random() * 160; this.note(f, i * 0.34, 0.26, loud, 'sawtooth', f * 0.72); this.note(f * 1.5, i * 0.34, 0.2, loud * 0.5, 'triangle', f * 1.1); } }
  /** A bell on a buoy, far out. */
  private bell(): void { [0, 0.7].forEach((at) => { this.note(523, at, 0.8, 0.045, 'sine'); this.note(1320, at, 0.5, 0.02, 'sine'); }); }
  /** A sheep, far away on the meadow. */
  private sheep(): void { const f = 290 + Math.random() * 90; for (let i = 0; i < 7; i++) this.note(f * (i % 2 ? 1.05 : 0.97), i * 0.085, 0.1, 0.022, 'sawtooth', f * (i % 2 ? 0.97 : 1.05)); }
  /** A bicycle rings twice. */
  private bicycle(): void { for (const at of [0, 0.13, 0.5, 0.63]) this.note(2350, at, 0.16, 0.035, 'triangle', 2300); }
  /** The clock of the church, far away. */
  private tower(): void { [659, 523].forEach((f, i) => { this.note(f, i * 0.8, 1.3, 0.05, 'sine'); this.note(f * 2.76, i * 0.8, 0.5, 0.014, 'sine'); }); }
  private crickets(): void { for (let i = 0; i < 3; i++) for (let k = 0; k < 5; k++) this.note(4300, i * 0.5 + k * 0.045, 0.03, 0.018, 'sine', 4350); }
  /** A film runs through a projector. */
  projector(length = 1.4, loud = 0.06): void { for (let at = 0; at < length; at += 0.065) this.rustle(2100, at, 0.025, loud, 1.1); }
  /** Somebody claps two pieces of wood together, and the scene starts. */
  clapper(loud = 0.9): void { this.rustle(1900, 0, 0.05, loud, 0.9); this.note(620, 0, 0.06, loud * 0.35, 'triangle', 480); }
  /** An old telephone. */
  phone(): void { for (const at of [0, 0.5]) for (let i = 0; i < 9; i++) { this.note(1180, at + i * 0.04, 0.04, 0.12, 'triangle'); this.note(1480, at + 0.02 + i * 0.04, 0.04, 0.1, 'triangle'); } }
  /** Many small voices far away. */
  private murmur(n: number, loud: number): void { for (let i = 0; i < n; i++) { const f = 300 + Math.random() * 320; this.note(f, Math.random() * 0.8, 0.13, loud, 'triangle', f * (0.85 + Math.random() * 0.4)); } }
  private birdsong(): void { const f = 2100 + Math.random() * 900; for (let i = 0, n = 2 + Math.floor(Math.random() * 3); i < n; i++) this.note(f, i * 0.16, 0.1, 0.07, 'sine', f * (i % 2 ? 0.82 : 1.25)); }
  /** Somebody turns a page. */
  private page(at = 0): void { this.rustle(3400, at, 0.16, 0.16, 0.6); this.rustle(2300, at + 0.11, 0.22, 0.2, 0.6); }
  /** A book is put back on a shelf. */
  private shelved(): void { this.rustle(900, 0, 0.12, 0.14, 0.7); this.note(120, 0.1, 0.12, 0.13, 'sine', 80); }
  /** A big gear far away: two heavy clicks. */
  private gear(): void { for (const at of [0, 0.42]) { this.note(92, at, 0.3, 0.13, 'sine', 70); this.rustle(520, at, 0.09, 0.12, 0.8); } }
  /** Light runs along the board far below. */
  private chime(): void { const f = 660 + Math.random() * 300; [1, 1.5, 2].forEach((k, i) => this.note(f * k, i * 0.13, 0.5, 0.035, 'sine')); }
  /** A little robot says hello. */
  greet(): void { [620, 830, 740].forEach((f, i) => this.note(f, i * 0.09, 0.09, 0.12, 'triangle', f * 1.08)); }

  // --- voices ----------------------------------------------------------------

  /** Loads a recording. Null if that is not possible, then subtitles have to do. */
  record(name: string): Promise<AudioBuffer | null> {
    return this.fetch(`voice/${lang}/${name}`);
  }
  private async fetch(path: string): Promise<AudioBuffer | null> {
    if (!this.ctx) return null;
    try {
      const res = await fetch(`${import.meta.env.BASE_URL}${path}.mp3`);
      return res.ok ? await this.ctx.decodeAudioData(await res.arrayBuffer()) : null;
    } catch {
      return null;
    }
  }
  get now(): number {
    return this.ctx?.currentTime ?? 0;
  }
  /** Plays the guide or somebody else. Returns a way to stop it softly. */
  speak(buffer: AudioBuffer, who: Speaker = 'guide'): () => void {
    const ctx = this.ctx!;
    const src = ctx.createBufferSource();
    const g = ctx.createGain();
    src.buffer = buffer;
    src.connect(g).connect({ guide: this.guide!, boss: this.arena!, ai: this.robot!, pip: this.guide!, ada: this.radio!, theo: this.radio!, rosa: this.guide!, twister: this.arena!, nonstop: this.arena!, guest: this.guide!, bot: this.guide!, copycat: this.guide!, caller: this.radio!, tape: this.radio!, mayor: this.guide!, yes: this.guide! }[who]);
    src.start();
    return () => {
      g.gain.setTargetAtTime(0, ctx.currentTime, 0.04);
      src.stop(ctx.currentTime + 0.2);
    };
  }
  /** The machine says one word. Returns how long that takes in seconds. */
  async machineSays(word: string): Promise<number> {
    const w = word.toLowerCase().replace(/[^\p{L}]/gu, '');
    const at = pack.words[w];
    if (!this.ctx) return 0.3;
    const all = await (this.words ??= this.record('words'));
    if (!at || !all) {
      // Pieces that are not words are only a beep.
      if (w) this.note(150 + (w.charCodeAt(0) % 9) * 22, 0, 0.13, 0.2, 'square');
      return 0.2;
    }
    const src = this.ctx.createBufferSource();
    src.buffer = all;
    src.connect(this.robot!);
    src.start(0, Math.max(0, at[0] - 0.02), at[1] + 0.06);
    return at[1];
  }
}
