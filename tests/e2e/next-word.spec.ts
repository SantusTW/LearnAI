import type { Page } from '@playwright/test';
import { answer, clickThing, doneRooms, enter, expect, goal, isDone, message, open, roomState, test, text } from './helpers.ts';

type State = { sentence: string; step: number; busy: boolean; words: string[]; chances: number[] };
const state = (page: Page) => roomState(page, 'nextWord') as Promise<State>;
const free = (page: Page) => page.waitForFunction(() => !window.room('nextWord').state.busy, null, { timeout: 20_000 });

/** Picks words until the sentence is over. */
async function write(page: Page, choose: (s: State, n: number) => number): Promise<string> {
  for (let n = 0; n < 16; n++) {
    await free(page);
    const s = await state(page);
    await clickThing(page, s.words[choose(s, n)]!, 6);
    await page.waitForFunction((old) => window.room('nextWord').state.sentence !== old, s.sentence, { timeout: 10_000 });
    const now = (await state(page)).sentence;
    if (/[.!?]$/.test(now)) return now;
  }
  throw new Error('sentence never ended');
}
const end = (s: State) => s.words.findIndex((w) => w.includes(text.nextWord.fullStop));
const best = (s: State) => s.chances.indexOf(Math.max(...s.chances));
const worst = (s: State) => s.chances.indexOf(Math.min(...s.chances));

test('walk in with the keyboard', async ({ page }) => {
  await open(page);
  await page.screenshot({ path: 'test-results/title.png' });
  await page.getByRole('button', { name: text.title.start }).click();
  await page.mouse.move(640, 360);
  // Moving the test's mouse to the middle turned the view. Look ahead again.
  await page.evaluate(() => { window.learnai.player.yaw = window.learnai.rooms[0].spawn.yaw; window.learnai.player.pitch = 0; });

  // Real walking: over the plate, over the bridge, into the first room.
  await page.keyboard.down('KeyW');
  await page.waitForFunction(() => window.learnai.rooms[0].done, null, { timeout: 15_000 });
  await page.waitForFunction(() => window.learnai.player.at.x > 36, null, { timeout: 20_000 });
  await page.keyboard.up('KeyW');
  await expect(goal(page)).toContainText(text.nextWord.guess);
  expect(await doneRooms(page)).toEqual(['welcome']);
});

test('the whole lesson: be the AI, be strange, watch, chat, answer', async ({ page }) => {
  await open(page);
  await enter(page, 'nextWord');
  await expect(page.locator('.caption')).toHaveClass(/show/);
  await write(page, (s, n) => (n >= 3 && end(s) >= 0 ? end(s) : 2));

  // Only likely words: that is not what was asked.
  await expect(goal(page)).toContainText(text.nextWord.strange);
  await write(page, best);
  await message(page, text.nextWord.notStrange);
  expect((await state(page)).step).toBe(2);
  await write(page, (s, n) => (n === 0 ? worst(s) : end(s) >= 0 ? end(s) : best(s)));

  await expect(goal(page)).toContainText(text.nextWord.auto, { timeout: 15_000 });
  await clickThing(page, text.nextWord.autoButton, 3);
  await expect(goal(page)).toContainText(text.nextWord.chat, { timeout: 40_000 });
  await clickThing(page, text.nextWord.fact.options[2]![0], 6);
  await expect.poll(async () => (await state(page)).words).toContain(text.nextWord.story.options[1]![0]);
  await free(page);
  await page.screenshot({ path: 'test-results/chat-story.png' });
  await clickThing(page, text.nextWord.story.options[3]![0], 6);

  await expect(goal(page)).toContainText(text.nextWord.question);
  await answer(page, 1, 'quiz');
  await answer(page, 3);
  expect(await doneRooms(page)).toEqual([]);
  await answer(page, 2);
  await isDone(page, 'nextWord');
  await page.waitForFunction(() => window.learnai.grid.solid(66, 25, 48));
  expect(await doneRooms(page)).toEqual(['nextWord']);

  // Free play goes on afterwards.
  await write(page, (s) => (end(s) >= 0 ? end(s) : best(s)));

  // Pressing the button counts at any moment, also while the pillars are still moving.
  await page.evaluate(() => {
    const room = window.room('nextWord');
    room.pressed = null;
    room.auto.thing.use();
  });
  await expect.poll(() => page.evaluate((name) => [...window.learnai.things].some((t) => t.name === name), text.nextWord.autoButton), { timeout: 15_000 }).toBe(false);
});
