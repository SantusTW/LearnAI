import type { Page } from '@playwright/test';
import { answer, clickThing, doneRooms, enter, expect, goal, isDone, message, open, roomState, test } from './helpers.ts';

const bring = async (page: Page, book: string) => {
  await clickThing(page, book, 3);
  await clickThing(page, 'mouth', 5);
};
const screenText = (page: Page) => page.evaluate(() => JSON.stringify([window.room('feed').status.last, window.room('feed').screen.last]));

test('the whole lesson: nonsense, slow guesses, full speed, two questions', async ({ page }) => {
  await open(page);
  await enter(page, 'Feed it');
  await expect(goal(page)).toContainText('Press “Talk”');
  // Books cannot be taken before it is their turn, so nobody gets lost.
  expect(await page.evaluate(() => [...window.learnai.things].find((t) => t.name === 'farm').hint())).toBeNull();
  await clickThing(page, 'Talk', 3);
  await expect(goal(page)).toContainText('Take a book', { timeout: 15_000 });

  // Look into a book first. It must stay small in the hand.
  await clickThing(page, 'pirate', 3);
  await expect(page.locator('.held')).toContainText('Pirate stories');
  await page.waitForTimeout(300);
  await page.screenshot({ path: 'test-results/holding-book.png' });
  await page.keyboard.press('KeyR');
  await expect(page.locator('.note p').first()).toContainText('.');
  await page.locator('.note button').click();
  await page.mouse.move(640, 360);
  await clickThing(page, 'mouth', 5);

  await expect(goal(page)).toContainText('Press “Guess”', { timeout: 15_000 });
  for (let i = 0; i < 3; i++) {
    await clickThing(page, 'Guess', 6);
    await expect.poll(() => screenText(page), { timeout: 15_000 }).toMatch(/Chance for .*→/);
    const [, before, after] = /: ([\d.]+)% → ([\d.]+)%/.exec(await screenText(page))!;
    expect(Number(after)).toBeGreaterThan(Number(before));
    if (i === 0) await page.screenshot({ path: 'test-results/slow.png' });
  }
  await expect(goal(page)).toContainText('Press “Full speed”', { timeout: 15_000 });
  expect((await roomState(page, 'feed')).right).toBeLessThan(10);
  await clickThing(page, 'Full speed', 6);
  await expect(goal(page)).toContainText('what is inside', { timeout: 60_000 });
  expect((await roomState(page, 'feed')).right).toBeGreaterThan(65);
  await answer(page, 1);
  await answer(page, 2, 'inside');

  await expect(goal(page)).toContainText('What do you expect');
  await answer(page, 1);
  await expect(goal(page)).toContainText('Press “Ask”');
  await clickThing(page, 'Ask', 6);
  await message(page, 'Not what you expected');
  await isDone(page, 'feed');
  await page.waitForFunction(() => window.learnai.grid.solid(105, 25, 48));
  expect(await doneRooms(page)).toEqual(['feed']);
});

test('free play after the lesson: feed, empty, feed another book', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('learnai', JSON.stringify({ version: 2, done: ['welcome', 'nextWord', 'feed'] })));
  await open(page);
  await enter(page, 'Feed it');
  const idle = () => page.waitForFunction(() => !window.room('feed').state.busy && [...window.learnai.things].some((t) => t.name === 'Talk'), null, { timeout: 40_000 });
  await bring(page, 'space');
  await page.waitForTimeout(300);
  await idle();
  expect((await roomState(page, 'feed')).right).toBeGreaterThan(65);
  await clickThing(page, 'Empty it', 3);
  await page.waitForFunction(() => window.room('feed').state.read.length === 0);
  await idle();
  await clickThing(page, 'Talk', 3);
  await page.waitForTimeout(300);
  await idle();
  await bring(page, 'farm');
  await page.waitForFunction(() => window.room('feed').state.read[0] === 'farm');
});
