import type { Page } from '@playwright/test';
import { answer, clickThing, doneRooms, enter, expect, goal, isDone, message, open, roomState, test, text } from './helpers.ts';

const bring = async (page: Page, book: string) => {
  await clickThing(page, book, 3);
  await clickThing(page, 'mouth', 5);
};
const screenText = (page: Page) => page.evaluate(() => JSON.stringify([window.room('feed').status.last, window.room('feed').screen.last]));
/** A number as it is written in this language. */
const read = (s: string | undefined) => Number(s!.replace(',', '.'));

test('the whole lesson: nonsense, slow guesses, full speed, two questions', async ({ page }) => {
  await open(page);
  await enter(page, 'feed');
  await expect(goal(page)).toContainText(text.feed.talk);
  // Books cannot be taken before it is their turn, so nobody gets lost.
  expect(await page.evaluate(() => [...window.learnai.things].find((t) => t.name === 'farm').hint())).toBeNull();
  await clickThing(page, text.feed.talkButton, 3);
  await expect(goal(page)).toContainText(text.feed.carry, { timeout: 15_000 });

  // Look into a book first. It must stay small in the hand.
  await clickThing(page, 'pirate', 3);
  await expect(page.locator('.held')).toContainText(text.feed.books.pirate);
  await page.waitForTimeout(300);
  await page.screenshot({ path: 'test-results/holding-book.png' });
  await page.keyboard.press('KeyR');
  await expect(page.locator('.note p').first()).toContainText('.');
  await page.locator('.note button').click();
  await page.mouse.move(640, 360);
  await clickThing(page, 'mouth', 5);

  await expect(goal(page)).toContainText(text.feed.guess, { timeout: 15_000 });
  for (let i = 0; i < 3; i++) {
    await clickThing(page, text.feed.guessButton, 6);
    await expect.poll(() => screenText(page), { timeout: 15_000 }).toMatch(/%.? → /);
    const [, before, after] = /: ([\d.,]+)\s?% → ([\d.,]+)\s?%/.exec(await screenText(page))!;
    expect(read(after)).toBeGreaterThan(read(before));
    if (i === 0) await page.screenshot({ path: 'test-results/slow.png' });
  }
  await expect(goal(page)).toContainText(text.feed.fast, { timeout: 15_000 });
  expect((await roomState(page, 'feed')).right).toBeLessThan(10);
  await clickThing(page, text.feed.fastButton, 6);
  await expect(goal(page)).toContainText(text.feed.question, { timeout: 60_000 });
  expect((await roomState(page, 'feed')).right).toBeGreaterThan(65);
  await answer(page, 1);
  await answer(page, 2, 'inside');

  await expect(goal(page)).toContainText(text.feed.predict);
  await answer(page, 1);
  await expect(goal(page)).toContainText(text.feed.ask(text.feed.questions.space));
  await clickThing(page, text.feed.askButton, 6);
  await message(page, text.feed.surprised);
  await isDone(page, 'feed');
  await page.waitForFunction(() => window.learnai.grid.solid(105, 25, 48));
  expect(await doneRooms(page)).toEqual(['feed']);
});

test('free play after the lesson: feed, empty, feed another book', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('learnai', JSON.stringify({ version: 2, done: ['welcome', 'nextWord', 'feed'] })));
  await open(page);
  await enter(page, 'feed');
  const idle = () => page.waitForFunction((talk) => !window.room('feed').state.busy && [...window.learnai.things].some((t) => t.name === talk), text.feed.talkButton, { timeout: 40_000 });
  await bring(page, 'space');
  await page.waitForTimeout(300);
  await idle();
  expect((await roomState(page, 'feed')).right).toBeGreaterThan(65);
  await clickThing(page, text.feed.emptyButton, 3);
  await page.waitForFunction(() => window.room('feed').state.read.length === 0);
  await idle();
  await clickThing(page, text.feed.talkButton, 3);
  await page.waitForTimeout(300);
  await idle();
  await bring(page, 'farm');
  await page.waitForFunction(() => window.room('feed').state.read[0] === 'farm');
});
