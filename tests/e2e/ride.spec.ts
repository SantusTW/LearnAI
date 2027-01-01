/** The little train between the chapters, and the thread through all of them: the talk of the experts. */
import { answer, clickThing, doneRooms, expect, goal, isDone, open, spoken, test } from './helpers.ts';

const ONE = ['welcome', 'nextWord', 'feed', 'hill', 'chopper', 'city', 'spots', 'shelf', 'trust', 'build', 'boss'];
const save = (done: string[], chapter?: number) => JSON.stringify({ version: 2, done, ...(chapter ? { chapter } : {}) });

test('the whole ride after chapter 1, and getting off in chapter 2', async ({ page }) => {
  test.setTimeout(90_000);
  await page.addInitScript((s) => { if (!localStorage.getItem('learnai')) localStorage.setItem('learnai', s); }, save(ONE));
  await open(page);
  await expect(page.locator('.map p')).toContainText('You understand 9 of');
  // Everything else is done, so the game goes on in the train.
  await page.getByRole('button', { name: 'Continue' }).click();
  await expect(goal(page)).toContainText('Listen to the radio');
  await page.waitForTimeout(400);
  await page.screenshot({ path: 'test-results/ride.png' });
  for (let i = 1; i <= 6; i++) await spoken(page, `radio.${i}`);
  // Nobody gets off before the end.
  expect(await page.evaluate(() => [...window.learnai.things].filter((t) => t.name === 'door').at(-1).hint())).toBeNull();

  await answer(page, 1);
  await spoken(page, 'ride1.parameters.facts');
  await answer(page, 2);
  await spoken(page, 'ride1.parameters.right');
  await answer(page, 1);
  await spoken(page, 'ride1.window.right');
  await answer(page, 3);
  await spoken(page, 'ride1.guest.berry');
  await answer(page, 1);
  await spoken(page, 'ride1.guest.name');
  await page.waitForTimeout(300);
  await page.screenshot({ path: 'test-results/ride-guests.png' });
  await answer(page, 2);
  await spoken(page, 'ride1.pip.wish');
  await isDone(page, 'ride1');
  expect(await doneRooms(page)).toEqual([...ONE, 'ride1']);
  await expect(goal(page)).toContainText('How to ask');
  await clickThing(page, 'door', 4);
  await page.waitForURL(/chapter=2/);
  await expect(page.locator('.intro .chapter')).toHaveText('Chapter 2: How to ask');
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('learnai')!).chapter)).toBe(2);
});

test('the train waits in the arena once the test is won', async ({ page }) => {
  await page.addInitScript((s) => localStorage.setItem('learnai', s), save(ONE.filter((r) => r !== 'boss')));
  await open(page);
  const train = () => page.evaluate(() => [...window.learnai.things].some((t) => t.name === 'train' && t.box.min.x > window.room('boss').from));
  expect(await train()).toBe(false);
  await page.addInitScript((s) => localStorage.setItem('learnai', s), save(ONE));
  await open(page);
  expect(await train()).toBe(true);
  await page.locator('button.main').click();
  await page.evaluate(() => window.learnai.goTo(window.room('boss')));
  await page.mouse.move(640, 360);
  await clickThing(page, 'train', 8);
  await expect(page.locator('.goal h2')).toHaveText('The little train');
});

test('the line map leads to every chapter that exists, and remembers the last one', async ({ page }) => {
  await open(page);
  const stops = page.locator('.stops li');
  await expect(stops).toHaveCount(6);
  await expect(page.locator('.stops a')).toHaveCount(1);
  await expect(stops.nth(0).locator('b')).toHaveAttribute('aria-current', 'step');
  for (const i of [2, 3, 4, 5]) await expect(stops.nth(i)).toContainText('later');
  await page.locator('.stops a').click();
  await page.waitForURL(/chapter=2/);
  await expect(page.locator('.intro .chapter')).toHaveText('Chapter 2: How to ask');
  // Without a number in the address, the last one opens again. Nonsense in the address does no harm.
  await open(page);
  await expect(page.locator('.intro .chapter')).toHaveText('Chapter 2: How to ask');
  await open(page, 1);
  await expect(page.locator('.intro .chapter')).toHaveText('Chapter 1: How AI works');
  await open(page, 77);
  await expect(page.locator('.intro .chapter')).toHaveText('Chapter 1: How AI works');
});

test('the notebook collects expert words and reasons, only from rooms that are done', async ({ page }) => {
  await page.addInitScript((s) => localStorage.setItem('learnai', s), save(['welcome', 'nextWord', 'feed']));
  await open(page);
  await expect(page.locator('.map p')).toContainText('You understand 3 of');
  await page.locator('button.main').click();
  await page.mouse.move(640, 360);
  await page.keyboard.press('KeyM');
  await expect(page.locator('.words dt')).toHaveText(['model', 'training', 'parameters']);
  await expect(page.locator('.menu')).toContainText('I get a different answer every time.');
  await expect(page.locator('.menu')).not.toContainText('It cannot count the letters');
  await page.screenshot({ path: 'test-results/notebook.png' });
  await page.getByRole('button', { name: 'Back to the start screen' }).click();
  await expect(page.getByRole('button', { name: 'Continue' })).toBeVisible();
});
