/** The archive: the AI only reads what the search puts in front of it. The player is the search. */
import { Group, MeshBasicMaterial } from 'three';
import { Pick, ROW } from '../../parts/cards.ts';
import type { HarbourLife } from '../../parts/harbour-life.ts';
import { box } from '../../parts/parts.ts';
import { orderOf, Slate } from '../../parts/slate.ts';
import { PLOTS } from '../../places/harbour.ts';
import { PAGES } from '../../data/runs.ts';
import { pack, text, type VoiceId } from '../../text/lang.ts';
import type { PageId } from '../../text/pack.ts';
import { Swarm } from '../../world/boxes.ts';
import type { Game } from '../../world/game.ts';
import { Sign } from '../../world/signs.ts';
import { Berth } from './berth.ts';

const t = text.three.archive;
const MAP = { x: 8.2, z: -9.1, wide: 5.6, low: 1.4, high: 5.2 } as const;
/** The way on the map, from the harbour below to the open sea above: how far to the side, and how high. */
const WAYS = { left: [[0, 0.5], [-0.2, 1.2], [-1.5, 2], [-1.62, 2.7]], right: [[0, 0.5], [0.2, 1.2], [1.5, 2], [1.6, 3], [0.7, 3.9], [0.2, 4.6]] } as const;

export class Archive extends Berth {
  override readonly pipAt = [-10.2, -4.4] as const;
  protected override readonly backAt = [4.4, -5.6] as const;
  readonly slate: Slate;
  /** Which pages the AI has been given, also for the browser tests. */
  readonly tried = new Set<PageId>();
  private readonly cards: Pick<PageId>;
  private readonly send;
  private readonly seek;
  private readonly ship = new Group();
  private readonly trail = new Swarm(Array.from({ length: 34 }, () => '#fffaf0'), new MeshBasicMaterial({ color: '#fffaf0' }));
  private readonly wreck = new Group();

  constructor(game: Game, life: HarbourLife) {
    super(game, life, { id: 'archive', name: t.name, card: text.three.cards.archive, plot: PLOTS.archive, steps: 5, say: t.first });
    const f = this.frame;
    f.house(-12, -17, 24, 6, 7, 'cream', 'clay', {});
    f.stop(-12, -17, 11, -12, 13);
    // Cabinets with many small drawers.
    for (let c = 0; c < 2; c++) for (let i = 0; i < 4; i++) for (let j = 0; j < 5; j++) {
      const [x, y] = [-11.6 + i * 0.95 + c * 20.6, 0.45 + j * 0.9];
      if (!i && !j) {
        f.box(x + 1.42, 2.3, -10.5, 4, 4.7, 0.7, '#7c543b');
        f.stop(x - 0.4, -10.6, x + 3, -10.6, 6);
      }
      f.box(x, y, -10.12, 0.84, 0.78, 0.12, (i + j) % 3 ? '#c99a63' : '#b48450');
      f.box(x, y + 0.1, -10.04, 0.44, 0.22, 0.04, '#fbf4e6');
      f.box(x, y - 0.18, -10.02, 0.16, 0.1, 0.1, '#edc35a');
    }
    this.slate = new Slate(f, -2.9, -9.2, { wide: 9.6, high: 4, letters: 0.07 });
    this.map();
    this.cards = new Pick(f, ROW, 2.6, t.drawers, t.pull, (i) => -5.8 + i * 2.9);
    this.send = this.knob(3.2, -5.6, text.two.board.send);
    this.seek = this.knob(3.2, -5.6, t.searching, '#4a9c95');
    f.place();
  }

  /** A sea map that hangs on the wall. The ship on it can move. */
  private map(): void {
    const f = this.frame;
    const { x, z, wide, low, high } = MAP;
    f.box(x, low + high / 2, z - 0.16, wide + 0.4, high + 0.4, 0.2, '#7c543b');
    f.box(x, low + high / 2, z - 0.05, wide, high, 0.06, '#8fd0d4');
    for (const s of [-1, 1]) f.round(x + s * (wide / 2 + 0.3), 3.5, z - 0.16, 0.3, 7, '#8a5f34');
    f.stop(x - wide / 2, z - 0.5, x + wide / 2, z - 0.5, 8);
    const flat = (px: number, up: number, w: number, h: number, color: string, turn = 0, out = 0) => f.box(x + px, low + up, z + out, w, h, 0.05, color, [0, 0, turn]);
    // Land with the harbour below, deep water above.
    flat(0, 4.75, wide - 0.1, 0.9, '#5fb0c0');
    flat(0, 0.3, wide - 0.1, 0.6, '#e8d9ae');
    flat(-1.9, 0.5, 1.6, 0.5, '#a9c68f');
    flat(1.9, 0.56, 1.5, 0.6, '#a9c68f');
    flat(0, 0.52, 0.9, 0.16, '#b48450');
    for (const [px, up, w, h, turn] of [[0, 2.7, 0.9, 1.2, 0.2], [-0.3, 2.2, 0.7, 0.6, -0.3], [0.35, 3.1, 0.6, 0.7, 0.5]] as const) flat(px, up, w, h, '#6b6f76', turn, 0.03);
    const sign = (words: string, px: number, up: number, color = '#26303a') => {
      const s = new Sign(2.4, 0.4, words, { color, max: 0.72, weight: 700 }, 120);
      s.position.set(x + px, low + up, z + 0.08);
      f.add(s);
    };
    sign(t.map.sea, 0, 4.9);
    sign(t.map.rocks, 0, 3.72);
    sign(t.map.harbour, -1.6, 0.22);
    const put = (g: Group, w: number, h: number, d: number, color: string, px: number, up: number, turn = 0) => {
      const m = box(w, h, d, color);
      m.position.set(px, up, 0);
      m.rotation.z = turn;
      g.add(m);
    };
    put(this.ship, 0.34, 0.66, 0.16, '#9a3038', 0, 0);
    put(this.ship, 0.24, 0.26, 0.24, '#fbf4e6', 0, -0.06);
    put(this.ship, 0.12, 0.12, 0.36, '#d0714f', 0, 0.06);
    put(this.wreck, 0.3, 0.72, 0.1, '#5b4a3c', 0, 0, 0.7);
    put(this.wreck, 0.08, 0.6, 0.14, '#8a5f34', 0.12, 0.2, -0.5);
    this.wreck.position.set(x - 1.62, low + 3.05, z + 0.08);
    this.wreck.visible = false;
    f.add(this.ship, this.wreck, this.trail.mesh);
    this.sailTo(0, 'left');
  }
  /** Where the ship is on its way: 0 is the harbour, 1 the end. */
  private sailTo(k: number, side: keyof typeof WAYS): void {
    const way = WAYS[side];
    const point = (p: number): [number, number] => {
      const at = Math.max(0, Math.min(0.9999, p)) * (way.length - 1);
      const i = Math.floor(at);
      const s = at - i;
      const [a, b, c, d] = [way[Math.max(0, i - 1)]!, way[i]!, way[i + 1]!, way[Math.min(way.length - 1, i + 2)]!];
      const mix = (n: 0 | 1) => 0.5 * (2 * b[n] + (c[n] - a[n]) * s + (2 * a[n] - 5 * b[n] + 4 * c[n] - d[n]) * s * s + (3 * b[n] - a[n] - 3 * c[n] + d[n]) * s ** 3);
      return [mix(0), mix(1)];
    };
    const [x, y] = point(k);
    const [nx, ny] = point(k + 0.02);
    const [px, py] = point(k - 0.02);
    this.ship.position.set(MAP.x + x, MAP.low + y, MAP.z + 0.14);
    this.ship.rotation.z = Math.atan2(ny - py, nx - px) - Math.PI / 2;
    for (let i = 0; i < 34; i++) {
      const p = i / 34;
      const [a, b] = point(p);
      const on = p < k - 0.03 && i % 2 === 0;
      this.trail.put(i, MAP.x + a, MAP.low + b, MAP.z + 0.04, on ? 0.1 : 0, on ? 0.1 : 0, 0.03);
    }
  }

  private async crash(): Promise<void> {
    const { game, ship } = this;
    game.sound.horn();
    await game.tween(3, (k) => this.sailTo(k, 'left'));
    this.wreck.visible = true;
    game.sound.thump();
    game.sound.rumble(1);
    const { x } = ship.position;
    const turn = ship.rotation.z;
    await game.tween(0.9, (k) => {
      ship.position.x = x + Math.sin(k * 40) * 0.07 * (1 - k);
      ship.rotation.z = turn + k * 0.7;
    });
  }
  private async through(): Promise<void> {
    const { game } = this;
    game.sound.horn();
    await game.tween(4, (k) => this.sailTo(k, 'right'));
    game.sound.win();
  }

  /** The AI gets this page, and answers from it. */
  private async read(page: PageId): Promise<void> {
    const { slate, game } = this;
    this.tried.add(page);
    slate.clear();
    slate.order(pack.harbour.route);
    game.sound.lift();
    slate.add('look', pack.harbour.pages[page]);
    await game.wait(1.6);
    await slate.play(`route-${page}`, { keep: true });
  }

  protected override async lesson(): Promise<void> {
    if (this.done) return;
    const { game, slate } = this;
    slate.order(orderOf('route'));
    void this.tell('archive.intro');
    await this.pressed(this.send);
    await slate.play('route');
    await this.tellNow('archive.honest');

    this.next(2, t.search);
    void this.tell('archive.search');
    const both = () => this.tried.has('old') && this.tried.has('new');
    while (!both()) {
      const page = await this.cards.next(...PAGES);
      await this.read(page);
      if (page !== 'old' && page !== 'new') {
        await this.tellNow(page === 'cafe' ? 'archive.cafe' : 'archive.none');
        continue;
      }
      this.cards.hide();
      await this.tellNow(`archive.${page}` as VoiceId);
      if (page === 'old') {
        await this.crash();
        await this.tellNow('archive.crash');
      } else {
        await this.through();
        await this.tellNow('archive.safe');
      }
      if (both()) break;
      if (page === 'old') {
        this.next(3, t.better);
        void this.tell('archive.better');
      } else {
        this.next(3, t.old);
        void this.tell('archive.tryOld');
      }
      await this.turnBack((k) => {
        slate.undo(k);
        this.sailTo(k, page === 'old' ? 'left' : 'right');
      });
      this.wreck.visible = false;
    }

    this.next(4, t.agent);
    void this.tell('archive.agent');
    await this.pressed(this.seek);
    await this.rewind((k) => {
      slate.undo(k);
      this.sailTo(Math.min(k, 1), 'right');
    });
    this.wreck.visible = false;
    slate.clear();
    slate.order(orderOf('route-search'));
    await slate.play('route-search');
    void this.through();
    await this.tellNow('archive.agentDone');
    this.next(5, t.agent);
    await this.quiz(text.three.quiz.archive, 0.4);
    game.finish(this);
  }
  override openWay(instantly: boolean): void {
    if (instantly) {
      this.slate.now('route-search');
      this.sailTo(1, 'right');
    }
    super.openWay(instantly);
  }
}
