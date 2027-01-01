/** Three answers that sound equally sure, and six jobs that need different care. */
import { DoubleSide, Group, Mesh, MeshBasicMaterial, PlaneGeometry, Vector3 } from 'three';
import { shuffle } from '../data/claims.ts';
import { box, boxAt, makeBook } from '../parts/parts.ts';
import { burst } from '../parts/know-it-all.ts';
import { askQuestion } from '../parts/quiz.ts';
import { discard, throwFromHand, Tile } from '../parts/tools.ts';
import { text } from '../text/en.ts';
import type { VoiceId } from '../text/voice-en.ts';
import type { Game } from '../world/game.ts';
import { LOW, makeIsland, MID } from '../world/land.ts';
import { laboratory } from '../places/lab.ts';
import { Decor } from '../world/decor.ts';
import { floatingSign, Sign } from '../world/signs.ts';
import { AHEAD, Room } from './room.ts';

const t = text.trust;
type Claim = keyof typeof t.says;
type Gate = keyof typeof t.gates;
type Job = keyof typeof t.jobs;
const FLOOR = LOW;
const W = 401;
const Z = MID + 0.5;
const ORDER: readonly Claim[] = ['hearts', 'age', 'blood'];
const MADE_UP: Claim = 'age';
/** Which gate each job belongs through. */
export const RIGHT: Record<Job, Gate> = { party: 'use', mail: 'use', report: 'check', train: 'check', medicine: 'not', password: 'not' };
const GATES = [['use', -8.5, '#7fae5b', '✓'], ['check', 0, '#edc35a', '?'], ['not', 8.5, '#c0442a', '✕']] as const;
/** The answers stand in front of the gates, and sink into the ground later. */
const SCREENS = W + 20;
const GATE = W + 28;

export class Trust extends Room {
  readonly id = 'trust';
  readonly name = t.name;
  readonly card = text.cards.trust;
  override readonly around = 'lab';
  readonly from = W - 3;
  readonly to = W + 43;
  readonly spawn = { x: W + 5, y: FLOOR, z: Z, yaw: AHEAD, pitch: 0.06 };
  readonly bridge = [W + 38, W + 47] as const;
  override readonly bridgeFloor = FLOOR;
  protected readonly lines = ['trust.', 'quiz.trust.'];
  protected readonly after = t.done;
  private readonly screens = new Group();
  private readonly frames = new Map<Claim, { tile: Tile; stamp: Sign }>();
  private readonly curtains = new Map<Gate, Mesh<PlaneGeometry, MeshBasicMaterial>>();
  private readonly known = new Set<Claim>();
  private guessed: ((c: Claim) => void) | null = null;
  private looked: ((c: Claim) => void) | null = null;
  private tossed: ((g: Gate) => void) | null = null;
  /** The job that is waiting, for the tests. */
  job: Job | null = null;

  constructor(game: Game) {
    super(game);
    this.steps = 4;
    this.say = t.guess;
    const { grid } = game;
    makeIsland(grid, { x0: W, x1: W + 39, z0: 24, z1: 73, floor: FLOOR, ground: 'mint', corner: 6, depth: 12, seed: 88, rim: 'cream', under: ['copper', 'slate'] });
    grid.fill(W + 1, FLOOR - 1, MID - 1, W + 38, FLOOR - 1, MID + 1, 'path');
    grid.fill(W + 8, FLOOR - 1, 36, W + 26, FLOOR - 1, 60, 'cream');
    this.buildGates();
    this.buildScreens();
    this.buildBook();
    this.crew = laboratory(new Decor(game, this, FLOOR));
  }

  private buildGates(): void {
    const { game } = this;
    for (const [id, dz, color, icon] of GATES) {
      const z = MID + dz;
      const [a, b] = [Math.floor(z) - 3, Math.floor(z) + 3];
      for (const side of [a, b]) game.grid.fill(GATE, FLOOR, side, GATE + 1, FLOOR + 6, side, 'cream');
      game.grid.fill(GATE, FLOOR + 7, a, GATE + 1, FLOOR + 7, b, 'cream');
      const mid = (a + b + 1) / 2;
      const curtain = new Mesh(new PlaneGeometry(5, 7), new MeshBasicMaterial({ color, transparent: true, opacity: 0.55, side: DoubleSide, depthWrite: false }));
      curtain.rotation.y = -Math.PI / 2;
      curtain.position.set(GATE + 0.8, FLOOR + 3.5, mid);
      this.curtains.set(id, curtain);
      const name = floatingSign(`${icon} ${t.gates[id]}`, 1.5, { back: '#26303a', color: '#fbf4e6', weight: 700, max: 0.5 }, 100, 6.8);
      name.position.set(GATE - 0.4, FLOOR + 9, mid);
      game.stage.scene.add(curtain, name);
      game.things.add({
        name: `gate ${id}`,
        box: boxAt(GATE + 0.5, FLOOR, mid, 3, 10, 7),
        reach: 40,
        floating: true,
        hint: () => (this.tossed && game.held?.kind === 'job' ? t.toss(game.held.name, t.gates[id]) : null),
        use: () => {
          if (game.held?.kind !== 'job') return;
          const done = this.tossed;
          this.tossed = null;
          if (!done) return;
          game.guide.hush();
          void throwFromHand(game, new Vector3(GATE + 0.8, FLOOR + 3.4, mid)).then(() => done(id));
        },
      });
    }
  }

  private buildScreens(): void {
    const { game } = this;
    ORDER.forEach((id, i) => {
      const z = Z + (i - 1) * 7.6;
      const tile = new Tile(`“${t.says[id]}”`, 2.6, '#26303a', 6.8, { color: '#f5e6bf', max: 0.24, weight: 600 });
      tile.group.position.set(SCREENS, FLOOR + 3.3, z);
      const foot = box(0.6, 2, 0.6, '#55616f');
      foot.position.set(0.1, -2.3, 0);
      const stamp = new Sign(6.8, 0.9, '', { back: '#3d8a84', color: '#fbf4e6', max: 0.6, weight: 700 }, 90);
      stamp.rotation.y = -Math.PI / 2;
      stamp.position.set(-0.24, 1.85, 0);
      stamp.visible = false;
      tile.group.add(foot, stamp);
      this.frames.set(id, { tile, stamp });
      this.screens.add(tile.group);
      game.things.add({
        name: `answer ${id}`,
        box: boxAt(SCREENS, FLOOR + 1, z, 0.8, 4.6, 6.8),
        reach: 20,
        hint: () => (this.guessed ? t.pick : this.looked && game.held?.kind === 'proof' ? (this.known.has(id) ? t.checked : t.check) : null),
        use: () => {
          if (this.guessed) this.guessed(id);
          else if (this.looked && game.held?.kind === 'proof' && !this.known.has(id)) this.looked(id);
        },
      });
    });
    game.stage.scene.add(this.screens);
  }

  private buildBook(): void {
    const { game } = this;
    const [x, z] = [W + 11.5, Z + 5];
    const stand = box(1.2, 1, 1.2, '#55616f');
    stand.position.set(x, FLOOR + 0.5, z);
    const book = makeBook('#4a5f94', t.book);
    const home = () => {
      book.position.set(x, FLOOR + 1.5, z);
      book.rotation.set(0, 0, 0);
      book.scale.setScalar(1);
      game.stage.scene.add(book);
    };
    home();
    game.stage.scene.add(stand);
    game.things.add({
      name: 'book',
      box: boxAt(x, FLOOR, z, 1.2, 2.2, 1.2),
      solid: true,
      hint: () => (this.looked && game.held?.kind !== 'proof' ? t.take : null),
      use: () => game.take({ kind: 'proof', id: 'octopus', name: t.book, object: book, size: 0.26, putBack: home, read: () => ({ name: t.book, lines: ORDER.map((c) => t.pages[c]) }) }),
    });
  }

  // --- the lesson ------------------------------------------------------------

  protected override async lesson(): Promise<void> {
    const { game } = this;
    if (this.done) return this.rest();

    // 1. A guess from the gut.
    void this.tellNow('trust.intro').then(() => this.guessed && this.tell('trust.ai.hearts', 'trust.ai.age', 'trust.ai.blood'));
    const guess = await new Promise<Claim>((ok) => (this.guessed = ok));
    this.guessed = null;
    this.frames.get(guess)!.tile.paint('#6b4a3f', 0.2);
    game.sound.tap();
    game.ui.toast(guess === MADE_UP ? t.rightGut : t.wrongGut, 5);

    // 2. Look it up.
    this.next(2, t.look);
    void this.tellNow('trust.gut');
    while (this.known.size < ORDER.length) {
      const id = await new Promise<Claim>((ok) => (this.looked = ok));
      this.stamp(id);
      if (id === MADE_UP) {
        // The other two are no secret any more.
        await game.wait(1.5);
        for (const c of ORDER) if (!this.known.has(c)) this.stamp(c, false);
      }
    }
    this.looked = null;
    await this.tellNow('trust.found');
    game.dropHeld();

    // 3. Six jobs, three gates.
    this.next(3, t.sort);
    await game.tween(1.2, (k) => (this.screens.position.y = -k * 7));
    this.screens.visible = false;
    for (const c of ORDER) for (const thing of game.things) if (thing.name === `answer ${c}`) game.things.delete(thing);
    void this.tellNow('trust.jobs');
    const jobs = shuffle(Object.keys(RIGHT) as Job[], Math.random);
    while (jobs.length) {
      const job = jobs.shift()!;
      this.say = t.left(jobs.length + 1) + t.sort;
      const gate = await this.offer(job);
      const right = RIGHT[job] === gate;
      if (right) game.sound.good();
      else {
        game.sound.no();
        jobs.push(job);
      }
      await this.tellNow(`trust.${job}.${right ? 'yes' : 'no'}` as VoiceId);
    }
    this.job = null;

    // 4. Has it arrived?
    this.next(4, t.question);
    await askQuestion(game, this.id, text.quiz.trust);
    game.finish(this);
    void this.tell('trust.end');
    this.rest();
  }
  /** The gates are open. */
  private rest(): void {
    this.screens.visible = false;
    for (const thing of [...this.game.things]) if (ORDER.some((c) => thing.name === `answer ${c}`)) this.game.things.delete(thing);
    for (const c of this.curtains.values()) c.visible = false;
  }

  private stamp(id: Claim, aloud = true): void {
    const { tile, stamp } = this.frames.get(id)!;
    const ok = id !== MADE_UP;
    this.known.add(id);
    tile.paint(ok ? '#2f5f5a' : '#8f3420', 0.15);
    stamp.say(ok ? `✓ ${t.isTrue}` : `✕ ${t.isFalse}`, { back: ok ? '#3d8a84' : '#c0442a' });
    stamp.visible = true;
    if (!aloud) return;
    this.game.guide.hush();
    this.game.ui.toast(t.pages[id], 9);
    if (ok) this.game.sound.good();
    else this.game.sound.no();
  }

  /** Puts a job on the stand and waits until it flies through a gate. */
  private async offer(job: Job): Promise<Gate> {
    const { game } = this;
    this.job = job;
    const [x, z] = [W + 11.5, Z - 4.5];
    const words = t.jobs[job];
    const block = new Group();
    block.add(box(1, 1, 1, '#edc35a', 0.25));
    const label = floatingSign(words, 1.25, { back: '#fbf4e6', weight: 700, max: 0.32 }, 120, 4.8);
    const stand = box(1.4, 1, 1.4, '#55616f');
    stand.position.set(x, FLOOR + 0.5, z);
    label.position.set(x, FLOOR + 2.9, z);
    const home = () => {
      block.position.set(x, FLOOR + 1.55, z);
      block.rotation.set(0, 0, 0);
      block.scale.setScalar(1);
      label.visible = true;
      game.stage.scene.add(block);
    };
    home();
    game.stage.scene.add(stand, label);
    game.sound.pillar(0.5, 0);
    const thing = {
      name: 'job',
      box: boxAt(x, FLOOR, z, 1.6, 3.6, 1.8),
      reach: 14,
      hint: () => (game.held?.kind === 'job' ? null : t.lift(words)),
      use: () => {
        game.take({ kind: 'job', id: job, name: words, object: block, size: 0.16, putBack: home });
        label.visible = false;
      },
    };
    game.things.add(thing);
    const gate = await new Promise<Gate>((ok) => (this.tossed = ok));
    game.things.delete(thing);
    const color = GATES.find((g) => g[0] === gate)![2];
    void burst(game, this.curtains.get(gate)!.position.clone(), color, 12, 0.3, FLOOR);
    for (const o of [block, label, stand]) discard(o);
    return gate;
  }

  override update(): void {
    for (const c of this.curtains.values()) c.material.opacity = 0.45 + Math.sin(this.game.time * 1.7) * 0.1;
  }
}
