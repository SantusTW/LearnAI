/** The phone box: a call with Pip's voice, in a hurry and in secret. Against that, one word helps. */
import { Group } from 'three';
import { Pick, ROW } from '../../parts/cards.ts';
import { box } from '../../parts/parts.ts';
import type { SecretWord, StudioLife } from '../../parts/studio-life.ts';
import { Buttons } from '../../parts/tools.ts';
import { PLOTS } from '../../places/studio.ts';
import { text } from '../../text/lang.ts';
import type { Game, Thing } from '../../world/game.ts';
import { line, Paper } from '../../world/paper.ts';
import { Sign } from '../../world/signs.ts';
import { Place } from '../place.ts';

const t = text.four.call;
type Sign_ = keyof typeof t.words;
/** What belongs to such a call, and what does not prove anything. */
const WARNINGS: readonly Sign_[] = ['hurry', 'money', 'secret'];
const WORDS = Object.keys(t.words) as Sign_[];
const WALL = -9.6;

export class Call extends Place<StudioLife> {
  override readonly pipAt = [6.4, -5.2] as const;
  private readonly receiver = new Group();
  private readonly phone: Thing;
  private answer: (() => void) | null = null;
  private ringing = false;
  private nextRing = 0;
  private readonly screen: Paper;
  private readonly display: Sign;
  private readonly first: Pick<keyof typeof t.answers>;
  private readonly signs: Pick<Sign_>;
  private readonly secrets: Pick<keyof typeof t.wordsToo>;
  private readonly buttons: Buttons<'askWord' | 'believe' | 'hang'>;

  constructor(game: Game, life: StudioLife) {
    super(game, life, { id: 'call', name: t.name, card: text.four.cards.call, plot: PLOTS.call, steps: 5, say: t.first });
    const f = this.frame;
    // A street that is only a film set: painted houses, and a real phone box in front of them.
    for (const [x, w, c, r] of [[-9, 6, '#c9684a', '#7a3b33'], [-3, 5.6, '#4e9fb0', '#2f5d70'], [3, 6, '#d9a441', '#8a5f34'], [9, 5.8, '#a583b5', '#5d4a70']] as const) {
      f.box(x, 3, -13, w, 6, 0.3, c);
      f.box(x, 6.3, -13, w + 0.4, 0.7, 0.5, r);
      for (const dx of [-1.5, 1.5]) for (const up of [2.2, 4.4]) {
        f.box(x + dx, up, -12.82, 1.2, 1.4, 0.06, '#fbf4e6');
        f.light(x + dx, up, -12.78, 1, 1.2, 0.06, '#ffe0a0');
      }
      f.box(x, 1.1, -12.82, 1, 2.2, 0.06, '#4a342c');
    }
    f.stop(-12, -13.5, 11.8, -12.8, 8);
    const red = '#c9443a';
    const [bx, bz] = [-6.4, -8];
    f.box(bx, 0.1, bz, 2.6, 0.2, 2.6, red);
    f.box(bx, 4.5, bz, 2.8, 0.5, 2.8, red);
    f.box(bx, 4.85, bz, 2.2, 0.3, 2.2, red);
    f.light(bx, 4.5, bz + 1.42, 2, 0.34, 0.04, '#fff3c9');
    for (const a of [-1.2, 1.2]) for (const b of [-1.2, 1.2]) f.box(bx + a, 2.3, bz + b, 0.22, 4.2, 0.22, red);
    f.box(bx, 2.3, bz - 1.2, 2.3, 4.2, 0.1, '#8f2f2a');
    f.box(bx, 1.9, bz - 0.9, 1.1, 1.5, 0.5, '#26303a');
    for (let i = 0; i < 9; i++) f.box(bx - 0.06 + (i % 3) * 0.2, 1.9 - Math.floor(i / 3) * 0.2, bz - 0.62, 0.13, 0.13, 0.06, '#fbf4e6');
    f.light(bx, 4.1, bz, 0.7, 0.1, 0.7, '#fff3c9');
    f.stop(bx - 1.3, bz - 1.4, bx + 1.2, bz + 0.4, 6);
    for (const [w, h, x, y] of [[0.2, 0.9, 0, 0], [0.34, 0.3, 0.1, 0.36], [0.34, 0.3, 0.1, -0.36]] as const) {
      const m = box(w, h, 0.24, '#47525f');
      m.position.set(x, y, 0);
      this.receiver.add(m);
    }
    this.receiver.position.set(bx - 0.44, 2, bz - 0.5);
    this.phone = { name: 'phone', box: f.area(bx, 1, bz - 0.5, 2, 2.2, 1.6), reach: 12, hint: () => (this.answer ? t.pickUp : null), use: () => this.answer?.() };
    game.things.add(this.phone);
    // What is being said stands on a big screen.
    f.box(3, 4, WALL - 0.16, 9.4, 5.2, 0.2, '#26203a');
    for (const x of [-1, 7]) f.box(x, 1, WALL - 0.16, 0.3, 2, 0.3, '#47525f');
    f.stop(-1.7, WALL - 0.5, 7.7, WALL - 0.1, 7);
    this.display = new Sign(8.8, 0.7, t.talking, { back: '#8f2f2a', color: '#fbf4e6', max: 0.62, weight: 700 }, 110);
    this.display.position.set(3, 6.1, WALL);
    this.screen = new Paper(8.8, 4, { size: 0.1, pad: 0.06 }, 120);
    this.screen.position.set(3, 3.7, WALL);
    f.add(this.receiver, this.screen, this.display);
    f.place();

    this.first = new Pick(f, ROW, 3.5, t.answers, t.choose);
    this.signs = new Pick(f, ROW, 2.9, t.words, t.warning);
    this.secrets = new Pick(f, ROW, 2.9, t.wordsToo, t.take);
    const at = (x: number, label: string, color: string) => {
      const [a, b] = f.at(x, -5.6);
      return { x: a, z: b, label, color, reach: 10 };
    };
    this.buttons = new Buttons(game, f.floor, { askWord: at(-3.8, t.askWord, '#edc35a'), believe: at(0, t.believe, '#3f9a5f'), hang: at(3.8, t.hang, '#c9443a') });
  }

  override update(dt: number): void {
    super.update(dt);
    if (!this.ringing) return;
    this.receiver.rotation.z = Math.sin(this.game.time * 40) * 0.08;
    this.nextRing -= dt;
    if (this.nextRing > 0) return;
    this.nextRing = 2.6;
    this.game.sound.phone();
  }
  private async ring(): Promise<void> {
    await this.here();
    this.ringing = true;
    this.nextRing = 0;
    this.display.say(t.display);
    await new Promise<void>((ok) => (this.answer = ok));
    this.answer = null;
    this.ringing = false;
    this.receiver.rotation.z = 0;
    this.game.sound.lift();
  }
  private write(...words: string[]): void {
    this.screen.show(words.map((w, i) => line(w, 'bold', { above: i ? 0.5 : 0 })));
  }
  private hangUp(): void {
    this.game.sound.putBack();
    this.write('…');
  }

  protected override async lesson(): Promise<void> {
    if (this.done) return;
    const { game, life } = this;
    const { pip } = life;
    await this.tell('call.pip.away');
    // Pip is not here when the phone rings.
    const home = this.frame.at(...this.pipAt);
    void pip.walk([this.frame.at(11, -6), this.frame.at(11.6, -11.6)], 5).then(() => (pip.group.visible = false));
    await this.ring();
    this.write(...text.four.callLines.help);
    await this.tellNow('call.caller.help');

    this.say = t.what;
    const done = await this.first.next('pay', 'ask', 'back');
    this.first.hide();
    if (done === 'pay') game.sound.coin();
    this.hangUp();
    pip.put(...([this.frame.at(11.6, -11.6)].flatMap(([x, z]) => [x, this.frame.floor, z]) as [number, number, number])).group.visible = true;
    if (done === 'ask') await this.tellNow('call.caller.stutter');
    await Promise.all([pip.walk([this.frame.at(11, -6), home], 6), this.tellNow('call.pip.here')]);
    pip.face(this.spawn.x, this.spawn.z);
    await this.tell(done === 'pay' ? 'call.paid' : done === 'ask' ? 'call.asked' : 'call.back');

    this.next(2, t.signs);
    this.write(...text.four.callLines.help);
    void this.tell('call.signs');
    const found = new Set<Sign_>();
    while (found.size < WARNINGS.length) {
      const w = await this.signs.next(...WORDS.filter((x) => !found.has(x)));
      if (WARNINGS.includes(w)) {
        found.add(w);
        game.sound.good();
      } else {
        game.sound.no();
        void this.tellNow('call.noSign');
      }
    }
    this.signs.hide();
    await this.tellNow('call.three');

    this.next(3, t.secret);
    void this.tell('call.pip.secret');
    for (;;) {
      const w = await this.secrets.next('rosa', 'soup', 'birthday', 'socks');
      if (w === 'soup' || w === 'socks') {
        life.secret = w;
        break;
      }
      game.sound.no();
      await this.tellNow('call.guessable');
    }
    this.secrets.hide();
    game.sound.good();
    await this.tellNow('call.agreed');

    this.next(4, t.rings);
    await this.fakeCall();
    await this.realCall(life.secret);
    game.sound.win();
    await this.tellNow('call.done');
    this.next(5, t.test);
    await this.quiz(text.four.quiz.call, 0.5);
    game.finish(this);
  }
  /** The caller from before tries it once more. */
  private async fakeCall(): Promise<void> {
    const { game } = this;
    this.say = t.rings;
    await this.ring();
    this.say = t.test;
    this.write(text.four.callLines.again);
    await this.tellNow('call.caller.again');
    let asked = false;
    for (;;) {
      const did = await this.buttons.press(...(asked ? (['believe', 'hang'] as const) : (['askWord', 'believe', 'hang'] as const)));
      if (did === 'hang') break;
      if (did === 'askWord') {
        asked = true;
        this.write(text.four.callLines.again, text.four.callLines.wrong);
        await this.tellNow('call.caller.wrong');
      } else {
        game.sound.no();
        await this.tellNow(asked ? 'call.notPip' : 'call.askFirst');
      }
    }
    this.hangUp();
    await this.tellNow('call.hungUp');
  }
  /** And this time it is Pip, from the phone at the station. */
  private async realCall(secret: SecretWord): Promise<void> {
    const { game, life } = this;
    void life.pip.walk([this.frame.at(11, -6), this.frame.at(11.6, -11.6)], 6).then(() => (life.pip.group.visible = false));
    await this.ring();
    this.write(text.four.callLines.late);
    await this.tellNow('call.caller.late');
    let asked = false;
    for (;;) {
      const did = await this.buttons.press(...(asked ? (['believe', 'hang'] as const) : (['askWord', 'believe', 'hang'] as const)));
      if (did === 'askWord') {
        asked = true;
        this.write(text.four.callLines.late, text.quote(`${t.wordsToo[secret]}!`));
        await this.tellNow(`call.caller.${secret}`);
      } else if (did === 'believe' && asked) break;
      else {
        game.sound.no();
        await this.tellNow(asked ? 'call.isPip' : 'call.askFirst');
      }
    }
    this.hangUp();
    const { pip } = life;
    pip.group.visible = true;
    void pip.walk([this.frame.at(11, -6), this.frame.at(...this.pipAt)], 6).then(() => pip.face(this.spawn.x, this.spawn.z));
  }
  override openWay(instantly: boolean): void {
    if (instantly) this.write(text.quote(`${t.wordsToo[this.life.secret]}!`));
    super.openWay(instantly);
  }
}
