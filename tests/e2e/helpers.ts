import { expect, type Page, test as base } from '@playwright/test';
import { text, use } from '../../src/text/lang.ts';
import type { Lang } from '../../src/text/pack.ts';

type Any = any; // eslint-disable-line @typescript-eslint/no-explicit-any
declare global {
  interface Window { learnai: Any; messages: string[]; lines: string[]; room: (id: string) => Any; tune: (g: Any) => void }
}

/** All texts in the language that is being tested. Only use them inside a test: before, they are not loaded yet. */
export { lang, pack, text, voice } from '../../src/text/lang.ts';

/** What a test breaks on purpose, such as the connection. Every other error still counts. */
export const broken: { what: RegExp | null } = { what: null };

/** Fails a test on any error in the page, not only on failed checks. */
export const test = base.extend<{ page: Page }, { words: void }>({
  // Every lesson is played in every language, see playwright.config.ts.
  words: [async ({}, go, info) => { // eslint-disable-line no-empty-pattern
    await use(info.project.name as Lang);
    await go();
  }, { scope: 'worker', auto: true }],
  page: async ({ page }, go) => {
    // Never remove this: without it the tests take over the real mouse.
    await page.addInitScript({ path: 'tests/e2e/fake-mouse-capture.js' });
    // A test that hangs should say so soon.
    page.setDefaultTimeout(20_000);
    const errors: string[] = [];
    broken.what = null;
    page.on('pageerror', (e) => errors.push(e.stack ?? e.message));
    page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
    await go(page);
    expect(errors.filter((e) => !broken.what?.test(e))).toEqual([]);
  },
});
export { expect };

let opened = 0;
/**
 * Opens the game, in any chapter. On `localhost` the address says which one. Everywhere else the game
 * only knows the chapter that was visited last, as for every player.
 */
export async function open(page: Page, chapter?: number, done?: readonly string[], address = ''): Promise<void> {
  if (done) await page.addInitScript((done) => localStorage.getItem('learnai') ?? localStorage.setItem('learnai', JSON.stringify({ version: 2, done })), done);
  if (chapter) await page.addInitScript(([chapter, n]) => {
    if (location.hostname === 'localhost' || Number(sessionStorage.getItem('opened')) >= n!) return;
    sessionStorage.setItem('opened', String(n));
    localStorage.setItem('learnai', JSON.stringify({ version: 2, done: [], ...JSON.parse(localStorage.getItem('learnai') ?? '{}'), chapter }));
  }, [chapter, ++opened]);
  await page.goto(`${address}./${chapter ? `?chapter=${chapter}` : ''}`);
  await page.waitForFunction(() => window.learnai?.ready);
  // Same lesson, but the guide and all pauses are fast.
  await page.evaluate(() => {
    window.learnai.guide.speed = 30;
    window.learnai.hurry = 5;
    window.room = (id) => window.learnai.rooms.find((r: Any) => r.id === id);
    // Messages and spoken lines are gone quickly at this speed, so keep them all.
    window.lines = [];
    window.messages = [];
    window.tune = ({ ui, guide }) => {
      for (const how of ['say', 'now']) {
        const speak = guide[how]?.bind(guide);
        if (speak) guide[how] = (...ids: string[]) => {
          window.lines.push(...ids);
          return speak(...ids);
        };
      }
      const show = ui.toast.bind(ui);
      ui.toast = (m: string, s?: number) => {
        window.messages.push(m);
        show(m, s);
      };
    };
    let game = window.learnai;
    window.tune(game);
    // The train brings the player into another world, in the same page.
    Object.defineProperty(window, 'learnai', { configurable: true, get: () => game, set: (g) => window.tune((game = g)) });
  });
  await page.mouse.move(640, 360);
}

/** Goes to a room the way a player does: through the menu. */
export async function enter(page: Page, room: string): Promise<void> {
  const names = [text, text.two, text.three, text.four, text.five, text.six] as unknown as Record<string, { name: string } | undefined>[];
  await page.locator('button.main').click();
  await page.mouse.move(640, 360);
  await page.keyboard.press('KeyM');
  await page.getByRole('button', { name: names.find((t) => t[room])![room]!.name }).click();
  await page.mouse.move(640, 360);
  // Coming from the button, the pretended mouse has turned the head. A captured mouse cannot do that.
  await page.evaluate((room) => {
    const g = window.learnai;
    const { yaw, pitch = 0 } = g.rooms.find((r: Any) => r.id === room).spawn;
    Object.assign(g.player, { yaw, pitch });
  }, room);
}

export const goal = (page: Page) => page.locator('.goal p');
/** Waits until a message with this text has been shown at some point. */
export const message = (page: Page, part: string) => expect.poll(() => page.evaluate(() => window.messages.join('\n')), { timeout: 20_000 }).toContain(part);

/** Stand somewhere the game itself says the thing can be clicked from, then really click. */
export async function clickThing(page: Page, name: string, away = 4): Promise<void> {
  await page.waitForFunction(([name, away]) => {
    const g = window.learnai;
    // Rooms may use the same name for different things.
    const { from, to } = g.room;
    const here = (t: Any) => t.box.max.x > from && t.box.min.x < to;
    const thing = [...g.things].find((t: Any) => t.name === name && here(t) && t.hint() !== null);
    if (!thing || g.mode !== 'play') return false;
    const c = thing.box.getCenter(g.player.at.clone());
    for (const d of [away, away * 0.75, away * 1.4]) for (let a = 0; a < 16; a++) {
      const angle = Math.PI + (a % 2 ? 1 : -1) * Math.ceil(a / 2) * (Math.PI / 8);
      const x = c.x + Math.cos(angle) * d;
      const z = c.z + Math.sin(angle) * d;
      let y = Math.floor(thing.box.min.y + 0.01);
      if ([0, 1].some((h) => g.grid.solid(Math.floor(x), y + h, Math.floor(z)))) continue;
      // Outdoors, nobody hears about a place while standing in the next one.
      if (g.room.holds?.(x, z) === false) continue;
      while (y > 0 && !g.grid.solid(Math.floor(x), y - 1, Math.floor(z))) y--;
      g.player.put(x, y, z, Math.atan2(c.x - x, c.z - z) + Math.PI, Math.atan2(c.y - y - 1.6, Math.hypot(c.x - x, c.z - z)));
      // Only where a player can really stand: overlapping something would push them away.
      for (let i = 0; i < 3; i++) g.player.update(1 / 60, { forward: 0, right: 0, jump: false, run: false });
      if (Math.abs(g.player.at.y - y) > 0.05 || !g.player.onGround) continue;
      g.aim();
      if (g.target === thing) return true;
    }
    return false;
  }, [name, away] as const, { timeout: 15_000 }).catch(() => { throw new Error(`"${name}" could not be clicked from anywhere`); });
  await page.mouse.down();
  await page.mouse.up();
}

/** Answers a floating question. Counts from 1, left to right. */
export async function answer(page: Page, n: number, shot?: string): Promise<void> {
  const name = `answer ${n}`;
  await page.waitForFunction((name) => {
    const g = window.learnai;
    const t = [...g.things].find((x: Any) => x.name === name && x.hint() !== null);
    if (!t || g.mode !== 'play') return false;
    const c = t.box.getCenter(g.player.at.clone());
    const e = g.stage.camera.position;
    g.player.yaw = Math.atan2(c.x - e.x, c.z - e.z) + Math.PI;
    g.player.pitch = Math.atan2(c.y - e.y, Math.hypot(c.x - e.x, c.z - e.z));
    return g.target === t;
  }, name, { timeout: 20_000 }).catch(() => { throw new Error(`"${name}" could not be clicked`); });
  if (shot) await page.screenshot({ path: `test-results/${shot}.png` });
  await page.mouse.down();
  await page.mouse.up();
}

/** In the train: chooses a stop on the map at the front. */
export const chooseStop = (page: Page, n: number) => clickThing(page, `stop ${n}`, 7);
/** The train stands at the platform of this chapter, and its door is open. */
export const arrived = (page: Page, n: number) => page.waitForFunction((n) => window.learnai.chapter.id === n && window.learnai.ready && window.room(`ride${n}`).mode === 'standing', n, { timeout: 40_000 });
/** Out of the train, onto the platform. */
export async function getOff(page: Page): Promise<void> {
  await clickThing(page, 'door', 3);
  await page.waitForFunction(() => window.learnai.room.around !== 'train');
}

export const roomState = (page: Page, id: string) => page.evaluate((id) => window.room(id).state, id);
export const isDone = (page: Page, id: string) => page.waitForFunction((id) => window.room(id).done, id, { timeout: 30_000 });
/** Everything the guide has started to say so far. */
export const spoken = (page: Page, id: string) => expect.poll(() => page.evaluate(() => window.lines), { timeout: 30_000 }).toContain(id);
/** Looks from one place to another, as pictures need it. */
export async function look(page: Page, name: string, from: [number, number, number], to: [number, number, number]): Promise<void> {
  await page.evaluate(([[x, y, z], [a, b, c]]) => window.learnai.player.put(x, y, z, Math.atan2(a - x, c - z) + Math.PI, Math.atan2(b - y - 1.6, Math.hypot(a - x, c - z))), [from, to] as const);
  await page.waitForTimeout(250);
  await page.screenshot({ path: `test-results/${name}.png` });
}

export const doneRooms = (page: Page) => page.evaluate(() => JSON.parse(localStorage.getItem('learnai') ?? '{"done":[]}').done as string[]);
