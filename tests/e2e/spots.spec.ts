import { answer, clickThing, doneRooms, enter, expect, goal, isDone, look, message, open, spoken, test } from './helpers.ts';
import type { Page } from '@playwright/test';

const wall = (page: Page, name: string) => look(page, name, [324, 15, 48.5], [338, 19.5, 48.5]);

test('the whole lesson: the cat, the dog, two meanings of bat', async ({ page }) => {
  await open(page);
  await enter(page, 'Spotlights');
  await page.waitForTimeout(300);
  await page.screenshot({ path: 'test-results/spots-start.png' });
  await clickThing(page, 'has 1', 10);
  await message(page, '“has” hardly helps here');
  await clickThing(page, 'dog 8', 10);
  await message(page, 'Tom’s animal');
  await clickThing(page, 'cat 3', 10);
  await spoken(page, 'spot.first');
  await wall(page, 'spots-cat');
  await spoken(page, 'spot.flip');
  await expect(goal(page)).toContainText('One word is new');
  await clickThing(page, 'cat 3', 10);
  await message(page, 'Mia’s animal');
  await clickThing(page, 'dog 8', 10);
  await spoken(page, 'spot.bat');

  const bat = () => page.evaluate(() => window.room('spots').want);
  await clickThing(page, 'She 0', 10);
  expect(await bat()).toBe(0);
  await clickThing(page, 'hits 1', 10);
  await message(page, 'One more word');
  await clickThing(page, 'ball 3', 10);
  await spoken(page, 'spot.sport');
  await wall(page, 'spots-sport');
  await clickThing(page, 'dark 2', 10);
  await clickThing(page, 'cave 3', 10);
  await spoken(page, 'spot.animal');
  await wall(page, 'spots-animal');
  await answer(page, 1);
  expect(await doneRooms(page)).toEqual([]);
  await answer(page, 3);
  await isDone(page, 'spots');
  await page.waitForFunction(() => window.learnai.grid.solid(354, 14, 48));
});
