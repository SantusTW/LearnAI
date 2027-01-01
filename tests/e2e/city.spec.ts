import { answer, clickThing, doneRooms, enter, expect, goal, isDone, message, open, test } from './helpers.ts';

test('the whole lesson: three lost words, the apple, one question', async ({ page }) => {
  await open(page);
  await enter(page, 'Word city');
  await page.waitForTimeout(700);
  await page.screenshot({ path: 'test-results/city-top.png' });

  await clickThing(page, 'puppy', 3);
  await expect(goal(page)).toContainText('Find a neighbour for “puppy”');
  await clickThing(page, 'bus', 3);
  await message(page, 'not close enough');
  await page.screenshot({ path: 'test-results/holding-word.png' });

  // What is carried must not hide the world: measure how much of the screen it covers.
  const covered = await page.evaluate(() => {
    const g = window.learnai;
    const box = new g.player.at.constructor();
    let [x0, x1, y0, y1] = [1, -1, 1, -1];
    g.held.object.traverseVisible((o: any) => { // eslint-disable-line @typescript-eslint/no-explicit-any
      const p = o.geometry?.attributes.position;
      if (!p) return;
      for (let i = 0; i < p.count; i++) {
        box.fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld).project(g.stage.camera);
        x0 = Math.min(x0, box.x); x1 = Math.max(x1, box.x); y0 = Math.min(y0, box.y); y1 = Math.max(y1, box.y);
      }
    });
    return { share: ((x1 - x0) * (y1 - y0)) / 4, left: x0 };
  });
  expect(covered.share).toBeLessThan(0.05);
  expect(covered.left).toBeGreaterThan(0.1);

  await clickThing(page, 'dog', 3);
  await expect(goal(page)).toContainText('2 lost words are left');

  // Dropping a word puts it back at the entrance.
  await clickThing(page, 'violin', 3);
  await page.keyboard.press('KeyQ');
  await expect(goal(page)).toContainText('2 lost words are left');
  for (const [word, neighbour] of [['violin', 'piano'], ['queen', 'princess']] as const) {
    await clickThing(page, word, 3);
    await clickThing(page, neighbour, 3);
    await page.waitForFunction((w) => window.room('city').stands(w), word);
  }
  await expect(goal(page)).toContainText('where does “apple” live?', { timeout: 15_000 });
  await clickThing(page, 'banana', 3);
  await clickThing(page, 'apple', 3);
  await message(page, 'computer');
  await expect(goal(page)).toContainText('answer the question');
  await answer(page, 1, 'city-quiz');
  expect(await doneRooms(page)).toEqual([]);
  await answer(page, 2);
  await isDone(page, 'city');
  expect(await doneRooms(page)).toEqual(['city']);
});
