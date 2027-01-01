import { answer, clickThing, doneRooms, enter, expect, goal, isDone, look, message, open, spoken, test, text } from './helpers.ts';

const RIGHT: Record<string, string> = { party: 'use', mail: 'use', report: 'check', train: 'check', medicine: 'not', password: 'not' };

test('the whole lesson: a guess, the book, six jobs', async ({ page }) => {
  await open(page);
  await enter(page, 'trust');
  await page.waitForTimeout(300);
  await page.screenshot({ path: 'test-results/trust-start.png' });
  await clickThing(page, 'answer blood', 8);
  await message(page, text.trust.wrongGut);
  await expect(goal(page)).toContainText(text.trust.look);
  await clickThing(page, 'book', 3);
  await clickThing(page, 'answer blood', 6);
  await message(page, text.trust.pages.blood);
  await clickThing(page, 'answer age', 6);
  await message(page, text.trust.pages.age);
  await page.waitForTimeout(500);
  await look(page, 'trust-stamps', [410, 15, 48.5], [421, 18, 48.5]);
  await expect(goal(page)).toContainText(text.trust.left(6).trim());
  await page.waitForTimeout(400);

  let first = true;
  let left = 6;
  while (left) {
    await page.waitForFunction(() => window.room('trust').job !== null && [...window.learnai.things].some((t) => t.name === 'job'));
    const job = await page.evaluate(() => window.room('trust').job as string);
    await clickThing(page, 'job', 3);
    if (first) await look(page, 'trust-gates', [410, 15, 48.5], [430, 19, 48.5]);
    const right = RIGHT[job]!;
    const gate = first ? (right === 'use' ? 'not' : 'use') : right;
    await clickThing(page, `gate ${gate}`, 12);
    await spoken(page, `trust.${job}.${first ? 'no' : 'yes'}`);
    if (!first) left--;
    first = false;
  }
  await answer(page, 1);
  expect(await doneRooms(page)).toEqual([]);
  await answer(page, 2);
  await isDone(page, 'trust');
  // Through the middle gate and over the bridge.
  await page.waitForFunction(() => window.learnai.grid.solid(444, 14, 48));
  await page.evaluate(() => window.learnai.player.put(420, 15, 48.5, -Math.PI / 2));
  await page.keyboard.down('KeyW');
  await page.waitForFunction(() => window.learnai.player.at.x > 446);
  await page.keyboard.up('KeyW');
  await expect(page.locator('.goal h2')).toHaveText(text.build.name);
});
