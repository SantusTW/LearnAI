/** The little train between the chapters, and the thread through all of them: the talk of the experts. */
import { answer, clickThing, doneRooms, expect, goal, isDone, open, pack, spoken, test, text } from './helpers.ts';
import { WORD_IDS } from '../../src/data/expert-words.ts';

const ONE = ['welcome', 'nextWord', 'feed', 'hill', 'chopper', 'city', 'spots', 'shelf', 'trust', 'build', 'boss'];
const save = (done: string[], chapter?: number) => JSON.stringify({ version: 2, done, ...(chapter ? { chapter } : {}) });

test('the whole ride after chapter 1, and getting off in chapter 2', async ({ page }) => {
  test.setTimeout(90_000);
  await page.addInitScript((s) => { if (!localStorage.getItem('learnai')) localStorage.setItem('learnai', s); }, save(ONE));
  await open(page);
  await expect(page.locator('.map p')).toContainText(text.title.words(9, WORD_IDS.length));
  // Everything else is done, so the game goes on in the train.
  await page.getByRole('button', { name: text.title.resume }).click();
  await expect(goal(page)).toContainText(text.rides.listen);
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
  await expect(goal(page)).toContainText(text.chapters[1]!);
  await clickThing(page, 'door', 4);
  await page.waitForURL(/chapter=2/);
  await expect(page.locator('.intro .chapter')).toHaveText(text.title.chapter(2, text.chapters[1]!));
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
  await expect(page.locator('.goal h2')).toHaveText(text.rides.name);
});

test('the line map leads to every chapter that exists, and remembers the last one', async ({ page }) => {
  await open(page);
  const stops = page.locator('.stops li');
  await expect(stops).toHaveCount(6);
  await expect(page.locator('.stops a')).toHaveCount(5);
  await expect(stops.nth(0).locator('b')).toHaveAttribute('aria-current', 'step');
  await page.locator('.stops a').first().click();
  await page.waitForURL(/chapter=2/);
  await expect(page.locator('.intro .chapter')).toHaveText(text.title.chapter(2, text.chapters[1]!));
  // Without a number in the address, the last one opens again. Nonsense in the address does no harm.
  await open(page);
  await expect(page.locator('.intro .chapter')).toHaveText(text.title.chapter(2, text.chapters[1]!));
  await open(page, 1);
  await expect(page.locator('.intro .chapter')).toHaveText(text.title.chapter(1, text.chapters[0]!));
  await page.locator('.stops a').last().click();
  await page.waitForURL(/chapter=6/);
  await expect(page.locator('.intro .chapter')).toHaveText(text.title.chapter(6, text.chapters[5]!));
  await open(page, 1);
  await open(page, 77);
  await expect(page.locator('.intro .chapter')).toHaveText(text.title.chapter(1, text.chapters[0]!));
});

test('the notebook collects expert words and reasons, only from rooms that are done', async ({ page }) => {
  await page.addInitScript((s) => localStorage.setItem('learnai', s), save(['welcome', 'nextWord', 'feed']));
  await open(page);
  await expect(page.locator('.map p')).toContainText(text.title.words(3, WORD_IDS.length));
  await page.locator('button.main').click();
  await page.mouse.move(640, 360);
  await page.keyboard.press('KeyM');
  await expect(page.locator('.words dt')).toHaveText((['model', 'training', 'parameters'] as const).map((id) => pack.expert.words[id].word));
  await expect(page.locator('.menu')).toContainText(pack.expert.reasons[0]!.says);
  await expect(page.locator('.menu')).not.toContainText(pack.expert.reasons[3]!.says);
  await page.screenshot({ path: 'test-results/notebook.png' });
  await page.getByRole('button', { name: text.ui.map }).click();
  await expect(page.getByRole('button', { name: text.title.resume })).toBeVisible();
});

const TWO = ['gaps', 'background', 'show', 'letter', 'steps', 'magic', 'desk', 'twister'];
const THREE = ['lookout', 'crane', 'cargo', 'plug', 'archive', 'bottle', 'stamp', 'nonstop'];

test('the ride after chapter 2 leads to the harbour', async ({ page }) => {
  await open(page, 2, [...ONE, 'ride1', ...TWO]);
  await page.locator('button.main').click();
  await page.mouse.move(640, 360);
  await expect(page.locator('.goal h2')).toHaveText(text.rides.name);
  for (const n of [2, 1, 3, 2, 1]) await answer(page, n);
  await isDone(page, 'ride2');
  await spoken(page, 'ride2.end');
  await expect(goal(page)).toContainText(text.chapters[2]!);
  await clickThing(page, 'door', 4);
  await page.waitForURL(/chapter=3/);
  await expect(page.locator('.intro .chapter')).toHaveText(text.title.chapter(3, text.chapters[2]!));
});

test('the ride after chapter 3: 22 expert words are clear now, and the next stop is the studio', async ({ page }) => {
  await open(page, 3, [...ONE, ...TWO, ...THREE]);
  await expect(page.locator('.map p')).toContainText(text.title.words(22, WORD_IDS.length));
  await page.screenshot({ path: 'test-results/three-title.png' });
  await page.locator('button.main').click();
  await page.mouse.move(640, 360);
  await expect(page.locator('.goal h2')).toHaveText(text.rides.name);
  await spoken(page, 'radio.12');
  await page.waitForTimeout(300);
  await page.screenshot({ path: 'test-results/three-ride.png' });
  await answer(page, 1);
  await spoken(page, 'ride3.loop.same');
  await answer(page, 2);
  await answer(page, 3);
  await answer(page, 1);
  await answer(page, 2);
  await page.waitForTimeout(300);
  await page.screenshot({ path: 'test-results/three-ride-guests.png' });
  await answer(page, 1);
  await isDone(page, 'ride3');
  await spoken(page, 'ride3.end');
  await expect(goal(page)).toContainText(text.chapters[3]!);
  await clickThing(page, 'door', 4);
  await page.waitForURL(/chapter=4/);
  await expect(page.locator('.intro .chapter')).toHaveText(text.title.chapter(4, text.chapters[3]!));
});

const FOUR = ['darkroom', 'propstore', 'camera', 'seal', 'booth', 'evidence', 'call', 'copycat'];
const FIVE = ['glass', 'files', 'mirror', 'power', 'tasks', 'open', 'court', 'meeting'];

test('the ride after chapter 4 leads through the morning to the town', async ({ page }) => {
  await open(page, 4, [...ONE, ...TWO, ...THREE, ...FOUR]);
  await expect(page.locator('.map p')).toContainText(text.title.words(26, WORD_IDS.length));
  await page.locator('button.main').click();
  await page.mouse.move(640, 360);
  await spoken(page, 'radio.14');
  for (const n of [1, 3, 2]) await answer(page, n);
  await spoken(page, 'ride4.guest.clock');
  await page.waitForTimeout(300);
  await page.screenshot({ path: 'test-results/four-ride.png' });
  for (const n of [3, 1]) await answer(page, n);
  await isDone(page, 'ride4');
  await spoken(page, 'ride4.end');
  await expect(goal(page)).toContainText(text.chapters[4]!);
  await clickThing(page, 'door', 4);
  await page.waitForURL(/chapter=5/);
});

test('the ride after chapter 5: 30 of 32 words, and the last stop is the open field', async ({ page }) => {
  await open(page, 5, [...ONE, ...TWO, ...THREE, ...FOUR, ...FIVE]);
  await expect(page.locator('.map p')).toContainText(text.title.words(30, WORD_IDS.length));
  await page.locator('button.main').click();
  await page.mouse.move(640, 360);
  await spoken(page, 'radio.16');
  await page.waitForTimeout(300);
  await page.screenshot({ path: 'test-results/five-ride.png' });
  for (const n of [2, 1, 3]) await answer(page, n);
  await spoken(page, 'ride5.guest.fish');
  await page.waitForTimeout(300);
  await page.screenshot({ path: 'test-results/five-ride-guests.png' });
  await answer(page, 2);
  await spoken(page, 'ride5.fish.fish');
  for (const n of [1, 3]) await answer(page, n);
  await isDone(page, 'ride5');
  await spoken(page, 'ride5.end');
  await expect(goal(page)).toContainText(text.chapters[5]!);
  await clickThing(page, 'door', 4);
  await page.waitForURL(/chapter=6/);
  await expect(page.locator('.intro .chapter')).toHaveText(text.title.chapter(6, text.chapters[5]!));
});

const SIX = ['idea', 'shed', 'base', 'track', 'repair', 'market', 'plan', 'table'];

test('at the end of the journey, all 32 expert words are clear, and no train leads any further', async ({ page }) => {
  await open(page, 6, [...ONE, ...TWO, ...THREE, ...FOUR, ...FIVE, ...SIX]);
  await expect(page.locator('.map p')).toContainText(text.title.words(WORD_IDS.length, WORD_IDS.length));
  await page.screenshot({ path: 'test-results/six-title.png' });
  await page.locator('button.main').click();
  await page.mouse.move(640, 360);
  await page.keyboard.press('KeyM');
  await expect(page.locator('.words dt')).toHaveCount(WORD_IDS.length);
  await page.screenshot({ path: 'test-results/six-notebook.png' });
  expect(await page.evaluate(() => window.learnai.rooms.some((r: { id: string }) => r.id.startsWith('ride')))).toBe(false);
});
