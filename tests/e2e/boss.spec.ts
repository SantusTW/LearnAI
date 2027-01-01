import type { Page } from '@playwright/test';
import { clickThing, doneRooms, enter, expect, goal, isDone, open, test } from './helpers.ts';

const BOSS = 'boss';
/** Waits for the next claim and returns which one it is. */
async function claim(page: Page): Promise<string> {
  await page.waitForFunction((i) => window.room(i).thrown !== null, BOSS, { timeout: 30_000 });
  return page.evaluate((i) => window.room(i).now, BOSS);
}
/** Look at the machine and click. */
async function toss(page: Page): Promise<void> {
  await page.waitForFunction(() => {
    const g = window.learnai;
    const e = g.stage.camera.position;
    const t = [...g.things].find((x) => x.name === 'know-it-all');
    const c = t.box.getCenter(e.clone());
    g.player.yaw = Math.atan2(c.x - e.x, c.z - e.z) + Math.PI;
    g.player.pitch = Math.atan2(c.y - e.y, Math.hypot(c.x - e.x, c.z - e.z));
    return g.target === t;
  });
  await page.mouse.down();
  await page.mouse.up();
}
async function throwAnswer(page: Page, n: number): Promise<void> {
  await claim(page);
  await clickThing(page, `answer ${n}`, 5);
  await toss(page);
}
const score = (page: Page) => page.evaluate((i) => {
  const s = window.room(i).score;
  return [s.right, s.weakest];
}, BOSS);

const coffee = (page: Page) => page.evaluate(() => [...window.learnai.things].some((t) => t.name === 'coffee'));

test('the whole test: one wrong answer comes back, eight true ones win', async ({ page }) => {
  test.setTimeout(60_000);
  await open(page);
  await enter(page, 'The Know-It-All');
  const first = await claim(page);
  await expect(goal(page)).toContainText('Pick up the true answer');
  await page.screenshot({ path: 'test-results/boss-claim.png' });

  // Taking one, putting it back, taking another one.
  await clickThing(page, 'answer 1', 5);
  await expect(goal(page)).toContainText('click to throw');
  await page.keyboard.press('KeyQ');
  expect(await page.evaluate(() => window.learnai.held)).toBeNull();
  await clickThing(page, 'answer 3', 5);
  await clickThing(page, 'answer 2', 5);
  expect(await page.evaluate(() => window.learnai.held.id)).toBe('1');
  await toss(page);
  await expect(goal(page)).toContainText('will come back');
  // The shields close up in front of the head, and open again. None of them breaks.
  const wall = () => page.evaluate((i) => window.room(i).machine.wall, BOSS);
  await expect.poll(wall).toBeGreaterThan(0.95);
  await expect.poll(wall).toBe(0);
  expect(await page.evaluate((i) => window.room(i).machine.shields.length, BOSS)).toBe(8);

  const asked: string[] = [];
  const stands: boolean[] = [];
  for (let i = 0; i < 8; i++) {
    asked.push(await claim(page));
    expect(asked[i]).not.toBe(i < 7 ? first : '');
    expect(await page.evaluate((b) => window.room(b).machine.shields.length, BOSS)).toBe(8 - i);
    expect(await doneRooms(page)).toEqual([]);
    stands.push(await coffee(page));
    await throwAnswer(page, 1);
    await page.waitForFunction(([b, n]) => window.room(b as string).machine.shields.length === n, [BOSS, 7 - i] as const);
  }
  expect(asked[7]).toBe(first);
  await isDone(page, BOSS);
  expect(await page.evaluate(() => window.learnai.player.at.x)).toBeGreaterThan(504);
  expect(await doneRooms(page)).toEqual(['boss']);
  // The coffee stand comes only now. Nothing is really opened outside.
  expect(stands).toEqual(Array(8).fill(false));
  await expect.poll(() => coffee(page)).toBe(true);
  await page.context().route('https://buymeacoffee.com/**', (r) => r.fulfill({ contentType: 'text/html', body: 'coffee' }));
  const tab = page.context().waitForEvent('page');
  await clickThing(page, 'coffee', 4);
  await expect(await tab).toHaveURL('https://buymeacoffee.com/santustw');
  await (await tab).close();
  await page.bringToFront();
  const [right, weakest] = await score(page);
  expect(right).toBe(7);
  expect(weakest).not.toBeNull();
  await page.evaluate(() => window.learnai.player.put(510, 15, 48.5, -Math.PI / 2, 0.1));
  await page.waitForTimeout(400);
  await page.screenshot({ path: 'test-results/boss-score.png' });

  // Once more, with other claims.
  await clickThing(page, 'Fight again', 3);
  await claim(page);
  expect(await coffee(page)).toBe(false);
  expect(await page.evaluate((b) => window.room(b).machine.shields.length, BOSS)).toBe(8);
});

test('walking off in the middle does not break the test, and later it can be played again', async ({ page }) => {
  await page.addInitScript(() => {
    if (!localStorage.getItem('learnai')) localStorage.setItem('learnai', JSON.stringify({ version: 2, done: ['welcome', 'nextWord', 'feed', 'hill', 'chopper', 'city', 'spots', 'shelf', 'trust', 'build'] }));
  });
  await open(page);
  // From the last room over the last bridge, on foot.
  await enter(page, 'Build your AI');
  await page.evaluate(() => window.learnai.player.put(490, 15, 48.5, -Math.PI / 2));
  await page.keyboard.down('KeyW');
  await page.waitForFunction(() => window.learnai.player.at.x > 507);
  await page.keyboard.up('KeyW');
  await expect(page.locator('.goal h2')).toHaveText('The Know-It-All');

  await claim(page);
  await clickThing(page, 'answer 1', 5);
  await page.keyboard.press('KeyM');
  await page.getByRole('button', { name: 'Feed it' }).click();
  await page.mouse.move(640, 360);
  expect(await page.evaluate(() => window.learnai.held)).toBeNull();
  await page.keyboard.press('KeyM');
  await page.getByRole('button', { name: 'The Know-It-All' }).click();
  await page.mouse.move(640, 360);
  await throwAnswer(page, 1);
  await page.waitForFunction((b) => window.room(b).machine.shields.length === 7, BOSS);

  // Solved on an earlier day: the arena is quiet until the button is pressed.
  await page.evaluate(() => {
    const s = JSON.parse(localStorage.getItem('learnai')!);
    localStorage.setItem('learnai', JSON.stringify({ ...s, done: [...s.done, 'boss'] }));
  });
  await open(page);
  await enter(page, 'The Know-It-All');
  await expect(goal(page)).toContainText('Chapter 1 finished');
  expect(await page.evaluate((b) => window.room(b).machine, BOSS)).toBeNull();
  await clickThing(page, 'Fight again', 3);
  await claim(page);
});

test('subtitles show who is speaking', async ({ page }) => {
  await open(page);
  await page.evaluate(() => { window.learnai.guide.speed = 1.001; });
  await enter(page, 'The Know-It-All');
  await expect(page.locator('.caption')).toContainText('Stop right there!');
  await expect(page.locator('.caption b')).toHaveText('Know-It-All');
  await page.waitForFunction(() => window.room('boss').machine.shields.every((s: { visible: boolean }) => s.visible));
  await page.keyboard.press('KeyX');
  await expect(page.locator('.caption')).toContainText('This is the test for chapter one.');
  await expect(page.locator('.caption b')).toHaveCount(0);
});
