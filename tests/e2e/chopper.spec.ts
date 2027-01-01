import { answer, clickThing, doneRooms, enter, expect, goal, isDone, look, message, open, spoken, test } from './helpers.ts';
import type { Page } from '@playwright/test';

const pieces = (page: Page) => page.evaluate(() => window.room('chopper').pieces.map((p: { text: string }) => p.text));
const front = (page: Page, name: string) => look(page, name, [174, 26, 48.5], [186, 28.5, 48.5]);

test('the whole lesson: words, numbers, letter by letter, a word of their own', async ({ page }) => {
  await open(page);
  await enter(page, 'The chopper');
  await front(page, 'chopper-start');
  // Without a word in the hand nothing happens.
  await clickThing(page, 'chopper', 8);
  expect(await pieces(page)).toEqual([]);

  await clickThing(page, 'cat', 3);
  await clickThing(page, 'chopper', 8);
  await spoken(page, 'chop.whole');
  expect(await pieces(page)).toEqual(['cat']);
  await expect(goal(page)).toContainText('2 more words');
  await clickThing(page, 'hippopotamus', 3);
  await clickThing(page, 'chopper', 8);
  await spoken(page, 'chop.cut');
  expect((await pieces(page)).join('')).toBe('hippopotamus');
  expect((await pieces(page)).length).toBeGreaterThan(1);
  await front(page, 'chopper-cut');
  await clickThing(page, 'butterfly', 3);
  await clickThing(page, 'chopper', 8);

  // Only numbers, no word anywhere on the table.
  await spoken(page, 'chop.blind');
  await page.waitForTimeout(500);
  await front(page, 'chopper-blind');
  const seen = await page.evaluate(() => {
    const all: string[] = [window.room('chopper').title.last ?? ''];
    window.room('chopper').shown.traverse((o: { name: string }) => o.name && all.push(o.name));
    return all.join(' ');
  });
  expect(seen).not.toMatch(/straw|berry/);
  await answer(page, 3);
  await message(page, 'three times');
  await spoken(page, 'chop.spell');
  await front(page, 'chopper-reveal');
  await clickThing(page, 'Letter by letter', 3);
  await spoken(page, 'chop.spelled');
  expect((await pieces(page)).map((p: string) => p.trim())).toEqual([...'strawberry']);
  await front(page, 'chopper-letters');

  // Changing one's mind, then a real word.
  await clickThing(page, 'Type a word', 3);
  await expect(page.getByRole('textbox')).toBeFocused();
  await page.keyboard.press('Escape');
  await page.mouse.move(640, 360);
  await clickThing(page, 'Type a word', 3);
  await page.keyboard.type('Wolfgang Amadeus');
  await page.screenshot({ path: 'test-results/chopper-ask.png' });
  await page.keyboard.press('Enter');
  await message(page, '“Wolfgang Amadeus” is');
  expect((await pieces(page)).join('')).toBe('Wolfgang Amadeus');
  await page.mouse.move(640, 360);
  await front(page, 'chopper-own');
  await answer(page, 2);
  expect(await doneRooms(page)).toEqual([]);
  await answer(page, 1);
  await isDone(page, 'chopper');
  await page.waitForFunction(() => window.learnai.grid.solid(204, 25, 48));
});
