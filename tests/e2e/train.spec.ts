/** The train as the way between the worlds: getting on and off, riding on and back, and what only works while testing. */
import type { Page } from '@playwright/test';
import { CHAPTERS } from '../../src/chapters.ts';
import { arrived, broken, chooseStop, clickThing, doneRooms, expect, getOff, goal, open, spoken, test, text } from './helpers.ts';

/** The same build, at the address where it behaves as it does online. `ONLINE` can be set to test the published game. */
const ONLINE = process.env.ONLINE ?? 'http://127.0.0.1:4174/LearnAI/';
/** Everything up to the end of this chapter, with all rides in between. */
const until = (n: number) => CHAPTERS.slice(0, n).flatMap((c) => [...c.places, ...(c.id < 6 ? [`ride${c.id}`] : [])]);
const begin = async (page: Page) => {
  await page.locator('button.main').click();
  await page.mouse.move(640, 360);
};
/** From wherever the game begins into the train of this chapter, over the platform. */
const getOn = async (page: Page, n: number) => {
  await begin(page);
  await page.evaluate((n) => window.learnai.goTo(n === 1 ? window.room('boss') : window.learnai.rooms[0]), n);
  await clickThing(page, 'train', 8);
  await expect(goal(page)).toContainText(text.rides.choose);
};
const mode = (page: Page) => page.evaluate(() => window.learnai.rooms.at(-1).mode);
const hint = (page: Page, name: string) => page.evaluate((name) => [...window.learnai.things].filter((t) => t.name === name).at(-1).hint(), name);

for (const n of [1, 2, 3, 4, 5, 6]) test(`chapter ${n}: on the train at the platform, and off again`, async ({ page }) => {
  // In the first chapter, the train only comes when the test is won. Everywhere else nothing has to be finished.
  await open(page, n, n === 1 ? CHAPTERS[0]!.places : []);
  // The list that opens the stops knows every place of this world.
  expect(await page.evaluate(() => window.learnai.rooms.filter((r: any) => !r.passage && !r.id.startsWith('ride')).map((r: any) => r.id))).toEqual(CHAPTERS[n - 1]!.places);
  await getOn(page, n);
  await spoken(page, 'train.choose');
  expect(await hint(page, `stop ${n}`)).toBeNull();
  await page.waitForTimeout(500);
  await page.screenshot({ path: `test-results/train-${n}.png` });
  await getOff(page);
  // Right next to the train, on solid ground, and free to walk.
  const walked = await page.evaluate(async () => {
    const g = window.learnai;
    const from = g.player.at.clone();
    const near = Math.min(...[...g.things].filter((t) => t.name === 'train').map((t) => t.box.distanceToPoint(from)));
    for (let i = 0; i < 90; i++) g.player.update(1 / 60, { forward: 1, right: 0, jump: false, run: false });
    return { near, far: from.distanceTo(g.player.at), up: Math.abs(g.player.at.y - from.y) };
  });
  expect(walked.near).toBeLessThan(4);
  expect(walked.far).toBeGreaterThan(4);
  expect(walked.up).toBeLessThan(0.1);
  await page.waitForTimeout(200);
  await page.screenshot({ path: `test-results/train-${n}-off.png` });
});

test('on and back without a start screen, and a new page goes on in the right chapter', async ({ page }) => {
  await open(page, 1, until(1));
  await getOn(page, 1);
  await page.evaluate(() => Object.assign(window, { samePage: true, renderer: window.learnai.stage.renderer }));
  await chooseStop(page, 2);
  await expect(goal(page)).toContainText(text.rides.next(text.chapters[1]!));
  expect(await mode(page)).toBe('short');
  expect(await hint(page, 'door')).toBeNull();
  await page.waitForTimeout(300);
  await page.screenshot({ path: 'test-results/train-leaving.png' });
  await page.waitForFunction(() => window.learnai.chapter.id === 2);
  await page.waitForTimeout(1200);
  await page.screenshot({ path: 'test-results/train-arriving.png' });
  await arrived(page, 2);
  await spoken(page, 'train.there');
  // The same page, the same canvas, and the mouse is still captured.
  expect(await page.evaluate(() => [(window as any).samePage, (window as any).renderer === window.learnai.stage.renderer, document.querySelectorAll('canvas').length, document.pointerLockElement === document.querySelector('canvas'), window.learnai.sound.ctx.state])).toEqual([true, true, 1, true, 'running']);
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('learnai')!).chapter)).toBe(2);
  await getOff(page);
  await expect(page.locator('.title')).toHaveCount(0);
  await spoken(page, 'village.hello');
  await spoken(page, 'village.pip.hello');
  // Nothing was lost on the way.
  expect(await doneRooms(page)).toEqual(until(1));

  // Back from a chapter that is not finished.
  await page.evaluate(() => window.learnai.goTo(window.learnai.rooms[0]));
  await clickThing(page, 'train', 8);
  await chooseStop(page, 1);
  await arrived(page, 1);
  await getOff(page);
  expect(await page.evaluate(() => window.learnai.room.id)).toBe('boss');
  await page.goto('./');
  await page.waitForFunction(() => window.learnai?.ready);
  await expect(page.locator('.intro .chapter')).toHaveText(text.title.chapter(1, text.chapters[0]!));
});

test('round the whole line twice: nothing of the old worlds is left behind', async ({ page }) => {
  test.setTimeout(150_000);
  await open(page, 6, until(6));
  await begin(page);
  await page.evaluate(() => {
    const g = window.learnai;
    g.hurry = 12;
    g.goTo(g.rooms.at(-1));
    Object.assign(window, { renderer: g.stage.renderer });
  });
  const held = () => page.evaluate(() => {
    const { memory, programs } = (window as any).renderer.info;
    return [memory.geometries, memory.textures, programs.length];
  });
  const counts: number[][] = [];
  for (let round = 0; round < 2; round++) {
    for (const n of [1, 2, 3, 4, 5, 6]) {
      await page.waitForFunction(() => window.learnai.rooms.at(-1).mode === 'standing');
      await page.evaluate((id) => window.learnai.rooms.at(-1).choose({ id, missing: null }), n);
      await arrived(page, n);
    }
    await page.waitForTimeout(500);
    counts.push(await held());
  }
  console.log(JSON.stringify(counts));
  for (const [i, most] of [30, 10, 6].entries()) expect(counts[1]![i]! - counts[0]![i]!, `${i}`).toBeLessThanOrEqual(most);
  expect(await doneRooms(page)).toEqual(until(6));
});

test('without a connection the train stays, and the next try works', async ({ page }) => {
  await open(page, 2, until(2));
  await getOn(page, 2);
  broken.what = /ERR_FAILED|dynamically imported module|harbour/;
  await page.route(/assets\/harbour/, (r) => r.abort());
  await chooseStop(page, 3);
  await spoken(page, 'train.stuck');
  expect(await page.evaluate(() => window.messages)).toContain(text.rides.stuck);
  expect(await mode(page)).toBe('standing');
  expect(await page.evaluate(() => [window.learnai.chapter.id, JSON.parse(localStorage.getItem('learnai')!).chapter])).toEqual([2, 2]);
  await getOff(page);
  await page.unroute(/assets\/harbour/);
  await page.evaluate(() => window.learnai.goTo(window.learnai.rooms[0]));
  await clickThing(page, 'train', 8);
  await chooseStop(page, 3);
  await arrived(page, 3);
});

test('whoever leaves a short ride through the menu has not left, and nobody is pulled out of the menu', async ({ page }) => {
  await open(page, 2, until(1));
  await getOn(page, 2);
  await chooseStop(page, 1);
  await page.keyboard.press('KeyM');
  await page.getByRole('button', { name: text.two.gaps.name }).click();
  await page.mouse.move(640, 360);
  await page.waitForTimeout(2500);
  expect(await page.evaluate(() => [window.learnai.chapter.id, window.learnai.room.id, window.learnai.rooms.at(-1).mode])).toEqual([2, 'gaps', 'standing']);
  await page.evaluate(() => window.learnai.goTo(window.learnai.rooms[0]));
  await clickThing(page, 'train', 8);
  await expect(goal(page)).toContainText(text.rides.choose);
  // The menu is open while the train drives through the tunnel: the world waits.
  await chooseStop(page, 1);
  await page.keyboard.press('KeyM');
  await page.waitForTimeout(2500);
  expect(await page.evaluate(() => window.learnai.chapter.id)).toBe(2);
  await expect(page.locator('.menu')).toBeVisible();
  await page.getByRole('button', { name: text.ui.resume }).click();
  await arrived(page, 1);
});

test('while testing, every stop is open, and the whole ride can be tried at any time', async ({ page }) => {
  await open(page, 2, []);
  await getOn(page, 2);
  for (const n of [1, 3, 4, 5, 6]) expect(await hint(page, `stop ${n}`)).toBe(text.rides.to(text.chapters[n - 1]!));
  await clickThing(page, text.rides.whole, 3);
  await spoken(page, 'ride2.in');
  await spoken(page, 'radio.7');
  expect(await mode(page)).toBe('whole');
  await page.keyboard.press('KeyM');
  await expect(page.getByRole('button', { name: text.rides.name })).toBeVisible();
});

test.describe('online', () => {
  test('the start screen only shows the way, and the address chooses no chapter', async ({ page }) => {
    await open(page, undefined, until(1), ONLINE);
    await expect(page.locator('.stops li')).toHaveCount(6);
    await expect(page.locator('.stops a')).toHaveCount(0);
    await expect(page.locator('.map .test')).toHaveCount(0);
    await expect(page.locator('.stops .here')).toContainText(text.chapters[0]!);
    await page.screenshot({ path: 'test-results/online-title.png' });
    await page.goto(ONLINE + '?chapter=4');
    await page.waitForFunction(() => window.learnai?.ready);
    await expect(page.locator('.intro .chapter')).toHaveText(text.title.chapter(1, text.chapters[0]!));
    expect(page.url()).not.toContain('chapter');
  });

  test('the train goes back at any time, and on only when everything is finished', async ({ page }) => {
    await open(page, 2, [...until(1), 'gaps', 'background', 'show'], ONLINE);
    await expect(page.locator('.intro .chapter')).toHaveText(text.title.chapter(2, text.chapters[1]!));
    await getOn(page, 2);
    expect(await page.evaluate((name) => [...window.learnai.things].some((t) => t.name === name), text.rides.whole)).toBe(false);
    const closed = text.rides.closed(text.chapters[1]!, 3, 8);
    for (const n of [3, 4, 5, 6]) expect(await hint(page, `stop ${n}`)).toBe(closed);
    await chooseStop(page, 3);
    await spoken(page, 'train.closed');
    await page.waitForTimeout(400);
    await page.screenshot({ path: 'test-results/online-closed.png' });
    expect(await mode(page)).toBe('standing');
    // The menu does not know a way around either.
    await page.keyboard.press('KeyM');
    await expect(page.locator('.menu .rooms button')).toHaveCount(8);
    await page.getByRole('button', { name: text.ui.resume }).click();
    await page.mouse.move(640, 360);
    await chooseStop(page, 1);
    await arrived(page, 1);
    expect(page.url()).not.toContain('chapter');
    // And forward again, as far as the player has been.
    await chooseStop(page, 2);
    await arrived(page, 2);
  });

  test('with the last place the next stop opens, and the whole ride begins', async ({ page }) => {
    await open(page, 2, [...until(1), ...CHAPTERS[1]!.places], ONLINE);
    await getOn(page, 2);
    expect(await hint(page, 'stop 3')).toBe(text.rides.to(text.chapters[2]!));
    expect(await hint(page, 'stop 4')).toBe(text.rides.closed(text.chapters[2]!, 0, 8));
    await page.keyboard.press('KeyM');
    await expect(page.getByRole('button', { name: text.rides.name })).toBeVisible();
    await page.getByRole('button', { name: text.ui.resume }).click();
    await page.mouse.move(640, 360);
    await chooseStop(page, 3);
    await spoken(page, 'ride2.in');
    expect(await mode(page)).toBe('whole');
  });

  test('from the last stop to the first one, and deleting everything begins there as well', async ({ page }) => {
    await open(page, 6, until(6), ONLINE);
    await getOn(page, 6);
    for (const n of [1, 2, 3, 4, 5]) expect(await hint(page, `stop ${n}`)).toBe(text.rides.to(text.chapters[n - 1]!));
    await chooseStop(page, 4);
    await arrived(page, 4);
    await page.keyboard.press('KeyM');
    const reset = page.getByRole('button', { name: new RegExp(`${text.ui.reset}|${text.ui.resetSure}`) });
    await reset.click();
    await reset.click();
    await expect(page.getByRole('button', { name: text.title.start })).toBeVisible();
    await expect(page.locator('.intro .chapter')).toHaveText(text.title.chapter(1, text.chapters[0]!));
    expect(await doneRooms(page)).toEqual([]);
  });
});
