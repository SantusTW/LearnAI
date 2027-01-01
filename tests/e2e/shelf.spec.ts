import { answer, clickThing, doneRooms, enter, expect, goal, isDone, look, open, spoken, test, text } from './helpers.ts';
import type { Page } from '@playwright/test';

const said = (page: Page) => page.evaluate(() => window.room('shelf').said);
const front = (page: Page, name: string) => look(page, name, [366, 15, 48.5], [380, 18, 48.5]);

test('the whole lesson: the name falls off, the nuts are put back', async ({ page }) => {
  await open(page);
  await enter(page, 'shelf');
  await clickThing(page, text.shelf.sendButton, 3);
  await spoken(page, 'shelf.two');
  await clickThing(page, text.shelf.sendButton, 3);
  await spoken(page, 'shelf.ai.noted');
  await clickThing(page, text.shelf.sendButton, 3);
  await spoken(page, 'shelf.full');
  expect(await said(page)).toEqual(['name', null, 'nuts', null, 'joke', null]);
  await front(page, 'shelf-full');
  await clickThing(page, text.shelf.sendButton, 3);
  await spoken(page, 'shelf.fell');
  expect(await said(page)).toEqual(['nuts', null, 'joke', null, 'joke2', null]);
  await front(page, 'shelf-fell');

  await clickThing(page, text.shelf.nameButton, 3);
  await spoken(page, 'shelf.forgot');
  expect(await page.evaluate(() => window.lines)).toContain('shelf.ai.noname');
  expect(await said(page)).toEqual(['joke', null, 'joke2', null, 'askName', null]);

  // Asking right away goes wrong.
  await expect(goal(page)).toContainText(text.shelf.snack);
  await clickThing(page, text.shelf.snackButton, 3);
  await spoken(page, 'shelf.nuts');
  expect(await page.evaluate(() => window.lines)).toContain('shelf.ai.cake');
  await front(page, 'shelf-cake');
  // The wrong message does not help either.
  await clickThing(page, 'fallen joke', 3);
  await clickThing(page, 'shelf', 7);
  await page.waitForFunction(() => window.room('shelf').said.at(-1) === 'joke');
  await clickThing(page, 'fallen nuts', 3);
  await page.waitForTimeout(200);
  await page.screenshot({ path: 'test-results/shelf-carry.png' });
  await clickThing(page, 'shelf', 7);
  await page.waitForFunction(() => window.room('shelf').said.at(-1) === 'nuts');
  await clickThing(page, text.shelf.snackButton, 3);
  await spoken(page, 'shelf.safe');
  await answer(page, 3);
  expect(await doneRooms(page)).toEqual([]);
  await answer(page, 2);
  await isDone(page, 'shelf');
  await page.waitForFunction(() => window.learnai.grid.solid(398, 14, 48));

  // Afterwards the shelf still works: put the name back and ask.
  await clickThing(page, 'fallen name', 3);
  await clickThing(page, 'shelf', 7);
  await page.waitForFunction(() => window.room('shelf').said.at(-1) === 'name');
  await clickThing(page, text.shelf.nameButton, 3);
  await spoken(page, 'shelf.ai.name');
});
