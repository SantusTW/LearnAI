/** The sound booth: two messages from Rosa, and neither of them is from Rosa. Any voice can say any sentence. */
import { Group, MeshLambertMaterial } from 'three';
import { box } from '../../parts/parts.ts';
import type { StudioLife } from '../../parts/studio-life.ts';
import { Buttons } from '../../parts/tools.ts';
import { PLOTS } from '../../places/studio.ts';
import { text, type VoiceId } from '../../text/lang.ts';
import { Swarm } from '../../world/boxes.ts';
import type { Game } from '../../world/game.ts';
import { line, Paper } from '../../world/paper.ts';
import { Sign } from '../../world/signs.ts';
import { Place } from '../place.ts';

const t = text.four.booth;
type Who = keyof typeof t.voices;
const WHO = Object.keys(t.voices) as Who[];
const COLORS: Record<Who, string> = { rosa: '#e09aa0', pip: '#cf9455', theo: '#6c86b8', twister: '#a583b5' };
const WALL = -10;
const BARS = 46;
const WIDE = 15;

export class Booth extends Place<StudioLife> {
  override readonly pipAt = [-9.6, -4.4] as const;
  private readonly buttons: Buttons<'one' | 'two' | 'realOne' | 'realTwo' | 'fine' | 'wrong' | Who>;
  private readonly sheet: Paper;
  private readonly title: Sign;
  private readonly bars: Swarm;
  private readonly reels: Group[] = [];
  private loud = 0;

  constructor(game: Game, life: StudioLife) {
    super(game, life, { id: 'booth', name: t.name, card: text.four.cards.booth, plot: PLOTS.booth, steps: 5, say: t.first });
    const f = this.frame;
    // Walls with soft foam in them, so that nothing echoes.
    f.fill(-11, 0, -16, 10, 7, -13, 'h4');
    for (let i = 0; i < 22; i++) for (let j = 0; j < 4; j++) if ((i + j) % 2) f.box(-10.5 + i, 1 + j * 2, -11.94, 0.9, 1.8, 0.2, j % 2 ? '#5d4a70' : '#6d5a82');
    f.fill(-12, 0, -16, -12, 5, -7, 'h4');
    f.fill(11, 0, -16, 11, 5, -7, 'h4');
    // A screen on which voices can be seen.
    f.box(0, 5.1, WALL - 0.2, WIDE + 1, 3, 0.2, '#1d1a2e');
    f.box(0, 6.7, WALL - 0.16, WIDE + 1.4, 0.24, 0.3, '#ff9df0');
    for (const s of [-1, 1]) f.box(s * (WIDE / 2 + 0.6), 3.4, WALL - 0.2, 0.3, 6.8, 0.3, '#47525f');
    this.bars = new Swarm(Array.from({ length: BARS }, (_, i) => (i % 2 ? '#ff9df0' : '#b9a0ff')), new MeshLambertMaterial({ emissive: '#a070c0', emissiveIntensity: 0.7 }));
    f.add(this.bars.mesh);
    // Two tape machines with reels.
    for (const s of [-1, 1]) {
      f.box(s * 4.6, 1, WALL + 1.2, 3, 2, 1, '#47525f');
      f.box(s * 4.6, 2.05, WALL + 1.2, 3.1, 0.1, 1.1, '#edc35a');
      for (const k of [-1, 1]) {
        const reel = new Group();
        for (let i = 0; i < 3; i++) {
          const spoke = box(1.06, 0.2, 0.08, '#dfeaf0');
          spoke.rotation.z = (i * Math.PI) / 3;
          reel.add(spoke);
        }
        reel.position.set(s * 4.6 + k * 0.72, 1.2, WALL + 1.78);
        this.reels.push(reel);
        f.add(reel);
      }
      f.stop(s * 4.6 - 1.5, WALL + 0.7, s * 4.6 + 1.4, WALL + 1.6, 3);
    }
    f.stop(-8.2, WALL - 0.5, 8.1, WALL, 8);
    this.title = new Sign(WIDE, 0.7, '', { color: '#ffd98a', max: 0.7, weight: 700 }, 110);
    this.title.position.set(0, 3.1, WALL);
    this.sheet = new Paper(8.4, 2, { size: 0.15, middle: true, pad: 0.08 }, 130);
    this.sheet.position.set(0, 5.1, WALL + 0.3);
    this.sheet.visible = false;
    f.add(this.title, this.sheet);
    // A microphone on a stand, and a mixing desk.
    f.round(0, 0.06, -8, 0.9, 0.12, '#26303a');
    f.box(0, 1, -8, 0.08, 1.9, 0.08, '#47525f');
    f.round(0, 2.1, -8, 0.36, 0.56, '#9aa4c8');
    f.stop(-0.3, -8.2, 0.2, -7.8, 3);
    f.box(9.4, 0.9, -5, 2, 0.2, 3.6, '#47525f', [0, 0, 0.2]);
    f.box(9.6, 0.4, -5, 1.4, 0.8, 3.2, '#26303a');
    for (let i = 0; i < 12; i++) f.light(9 + (i % 3) * 0.4, 1 + (i % 3) * 0.08, -6.4 + Math.floor(i / 3) * 0.9, 0.16, 0.1, 0.3, ['#8dff9a', '#ffd24a', '#ff7a8a'][i % 3]!);
    f.stop(8.4, -6.8, 10.3, -3.2, 2);
    f.place();

    const at = (x: number, label: string, color: string) => {
      const [a, b] = f.at(x, -5.6);
      return { x: a, z: b, label, color, reach: 10 };
    };
    this.buttons = new Buttons(game, f.floor, {
      one: at(-3.4, t.tapes[0]!, '#d0714f'), two: at(3.4, t.tapes[1]!, '#4a9c95'), realOne: at(-3.4, t.tapes[0]!, '#edc35a'), realTwo: at(3.4, t.tapes[1]!, '#edc35a'),
      fine: at(-2.4, t.fine, '#3f9a5f'), wrong: at(2.4, t.wrong, '#c9443a'),
      ...Object.fromEntries(WHO.map((w, i) => [w, at((i - 1.5) * 3.4, t.voices[w], COLORS[w])])) as Record<Who, ReturnType<typeof at>>,
    });
    game.everyFrame.add((dt) => this.wave(dt));
  }

  /** The bars move with whoever speaks. */
  private wave(dt: number): void {
    const { game } = this;
    if (Math.abs(game.player.at.x - this.frame.plot.x) > 45) return;
    const talks = game.guide.talking && game.room === this && !this.sheet.visible;
    this.loud += ((talks ? 1 : 0) - this.loud) * Math.min(1, dt * 7);
    for (let i = 0; i < BARS; i++) {
      const own = Math.sin(i * 1.7 + game.time * 9) * Math.sin(i * 0.43 - game.time * 5.3) * Math.sin(game.time * 3.1 + i * 0.11);
      const high = this.sheet.visible ? 0 : 0.06 + Math.abs(own) * 2.3 * this.loud;
      this.bars.put(i, (i + 0.5 - BARS / 2) * (WIDE / BARS), 5.1, WALL, 0.2, high, 0.1);
    }
  }
  private async play(machine: 0 | 1, ...ids: VoiceId[]): Promise<void> {
    const { game } = this;
    this.title.say(t.tapes[machine]!);
    game.sound.button();
    const turn = (dt: number) => this.reels.slice(machine * 2, machine * 2 + 2).forEach((r) => (r.rotation.z -= dt * 3));
    game.everyFrame.add(turn);
    await this.tellNow(...ids);
    game.everyFrame.delete(turn);
  }

  protected override async lesson(): Promise<void> {
    if (this.done) return;
    const { game, buttons } = this;
    void this.tell('booth.intro');
    for (const heard = new Set<string>(); heard.size < 2;) {
      const which = (await buttons.press(...(['one', 'two'] as const).filter((n) => !heard.has(n)))) as 'one' | 'two';
      heard.add(which);
      await this.play(which === 'one' ? 0 : 1, which === 'one' ? 'booth.tape.one' : 'booth.tape.two');
    }

    this.next(2, t.real);
    void this.tell('booth.which');
    const first = (await buttons.press('realOne', 'realTwo')) === 'realOne';
    game.sound.no();
    await this.tellNow(first ? 'booth.notOne' : 'booth.notTwo', 'booth.neither');

    this.next(3, t.mixer);
    this.title.say(t.sentence);
    void this.tell('booth.mixer');
    for (const heard = new Set<Who>(); heard.size < 3;) {
      const who = (await buttons.press(...WHO.filter((w) => !heard.has(w)))) as Who;
      heard.add(who);
      await this.tellNow(`booth.${who}.lamp`);
    }
    await this.tell('booth.seconds', 'booth.me');

    this.next(4, t.judge);
    this.title.say(t.judge);
    this.sheet.visible = true;
    for (const [i, { says, fine }] of t.cases.entries()) {
      this.sheet.show([line(says, 'bold')]);
      game.sound.type();
      if (i === 0) void this.tell('booth.judge');
      while (((await buttons.press('fine', 'wrong')) === 'fine') !== fine) {
        game.sound.no();
        await this.tellNow(fine ? 'booth.isFine' : 'booth.isWrong');
      }
      game.sound.good();
      await game.wait(0.3);
    }
    await this.tell('booth.done');
    this.next(5, t.judge);
    await this.quiz(text.four.quiz.booth, 0.4);
    this.sheet.visible = false;
    this.title.say(t.sentence);
    game.finish(this);
  }
  override openWay(instantly: boolean): void {
    if (instantly) this.title.say(t.sentence);
    super.openWay(instantly);
  }
}
