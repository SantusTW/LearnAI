import { answer, clickThing, doneRooms, enter, expect, goal, isDone, lang, message, open, test, text } from './helpers.ts';

/** The lost words, in the order of the guide's lines, with a neighbour of each; the word with two meanings; and a word close to none of them. */
const WORDS = {
  en: { lost: [['puppy', 'dog'], ['violin', 'piano'], ['queen', 'princess']], riddle: 'apple', found: 'computer', far: 'bus', other: 'banana' },
  de: { lost: [['Welpe', 'Hund'], ['Geige', 'Klavier'], ['Königin', 'Prinzessin']], riddle: 'Jaguar', found: 'Sportwagen', far: 'Bus', other: 'Hund' },
} as const;

test('the whole lesson: three lost words, the word with two meanings, one question', async ({ page }) => {
  await open(page);
  const { lost, riddle, found, far, other } = WORDS[lang];
  const [[first, near], ...rest] = lost;
  await enter(page, 'city');
  await page.waitForTimeout(700);
  await page.screenshot({ path: 'test-results/city-top.png' });

  await clickThing(page, first, 3);
  await expect(goal(page)).toContainText(text.city.find(first));
  await clickThing(page, far, 3);
  await message(page, text.city.wrong(first, far, 0).split(':')[0]!);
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

  await clickThing(page, near, 3);
  await expect(goal(page)).toContainText(text.city.left(2));

  // Dropping a word puts it back at the entrance.
  await clickThing(page, rest[0][0], 3);
  await page.keyboard.press('KeyQ');
  await expect(goal(page)).toContainText(text.city.left(2));
  for (const [word, neighbour] of rest) {
    await clickThing(page, word, 3);
    await clickThing(page, neighbour, 3);
    await page.waitForFunction((w) => window.room('city').stands(w), word);
  }
  await expect(goal(page)).toContainText(text.city.apple, { timeout: 15_000 });
  await clickThing(page, other, 3);
  await clickThing(page, riddle, 3);
  await message(page, found);
  await expect(goal(page)).toContainText(text.nextWord.question);
  await answer(page, 1, 'city-quiz');
  expect(await doneRooms(page)).toEqual([]);
  await answer(page, 2);
  await isDone(page, 'city');
  expect(await doneRooms(page)).toEqual(['city']);
});
