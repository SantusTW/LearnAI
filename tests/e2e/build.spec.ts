import { clickThing, doneRooms, enter, expect, goal, isDone, look, message, open, spoken, test, text } from './helpers.ts';
import type { Page } from '@playwright/test';

const screens = (page: Page) => page.evaluate(() => [window.room('build').screen.last, window.room('build').second.last] as string[]);
const front = (page: Page, name: string) => look(page, name, [457, 15, 48.5], [471, 20, 48.5]);

test('the whole lesson: five parts, books, learning, writing, careful and wild', async ({ page }) => {
  await open(page);
  await enter(page, 'build');
  await page.waitForTimeout(300);
  await page.screenshot({ path: 'test-results/build-start.png' });
  await clickThing(page, 'part knobs', 3);
  await clickThing(page, 'place chopper', 8);
  await message(page, text.build.wrong(text.build.parts.knobs, '').slice(0, 30));
  await clickThing(page, 'place knobs', 8);
  await spoken(page, 'build.knobs');
  for (const part of ['chances', 'places', 'chopper', 'spots']) {
    await clickThing(page, `part ${part}`, 3);
    await clickThing(page, `place ${part}`, 8);
    await spoken(page, `build.${part}`);
  }
  await expect(goal(page)).toContainText(text.build.books);
  await front(page, 'build-parts');
  await clickThing(page, text.build.learnButton, 3);
  await message(page, text.build.noBook);
  await clickThing(page, 'book pirate', 3);
  await clickThing(page, 'place knobs', 8);
  await page.waitForFunction(() => window.room('build').books.length === 1);
  await clickThing(page, text.build.learnButton, 3);
  await expect(goal(page)).toContainText(text.build.write, { timeout: 60_000 });
  await clickThing(page, text.build.writeButton, 3);
  // All five stages are shown and explained, with the real numbers of this machine.
  for (const stage of ['chopper', 'places', 'spots', 'knobs', 'chances']) await spoken(page, `build.see.${stage}`);
  await front(page, 'build-write');
  await spoken(page, 'build.loop');
  const last = await page.evaluate(() => window.room('build').inside.last);
  expect(last.seen.length).toBeGreaterThan(3);
  expect(last.chances.filter((c: { picked: boolean }) => c.picked)).toHaveLength(1);
  expect((await screens(page))[0]).toMatch(new RegExp(`^${text.build.starts.pirate} .+`, 'i'));
  await clickThing(page, text.build.carefulButton, 3);
  await spoken(page, 'build.careful');
  const [a, b] = await screens(page);
  // Careful: the same again, or nearly.
  expect(a!.split(' ').slice(0, 7)).toEqual(b!.split(' ').slice(0, 7));
  await front(page, 'build-careful');
  await clickThing(page, text.build.wildButton, 3);
  await spoken(page, 'build.wild');
  const [c, d] = await screens(page);
  expect(c).not.toBe(d);
  await front(page, 'build-wild');
  await isDone(page, 'build');
  expect(await doneRooms(page)).toEqual(['build']);

  // Free play: empty it, another book, learn again, and out over the last bridge.
  await clickThing(page, text.build.emptyButton, 3);
  await clickThing(page, 'book space', 3);
  await clickThing(page, 'place knobs', 8);
  await page.waitForFunction(() => window.room('build').books[0] === 'space');
  await clickThing(page, text.build.learnButton, 3);
  await page.waitForFunction(() => /[6-9]\d (of|von) 100/.test(window.room('build').status.last), null, { timeout: 60_000 });
  await look(page, 'build-back', [484, 15, 40], [500, 17, 48.5]);
  expect(await page.evaluate(() => window.learnai.grid.solid(498, 14, 48))).toBe(true);
});
