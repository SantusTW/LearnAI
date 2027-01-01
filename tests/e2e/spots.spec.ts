import { answer, clickThing, doneRooms, enter, expect, goal, isDone, look, message, open, pack, spoken, test, text } from './helpers.ts';
import type { Page } from '@playwright/test';

const wall = (page: Page, name: string) => look(page, name, [324, 15, 48.5], [338, 19.5, 48.5]);

test('the whole lesson: the cat, the dog, a word with two meanings', async ({ page }) => {
  await open(page);
  const { first, second, pull } = pack.props.spots;
  const { story, sportSentence, animalSentence } = text.spots;
  const at = (word: string) => `${word} ${story.top.indexOf(word)}`;
  /** The words of a sentence that show what the last one means. */
  const clues = (sentence: readonly string[]) => sentence.map((w, i) => [w, i] as const).filter(([w]) => pull[w]);
  await enter(page, 'spots');
  await page.waitForTimeout(300);
  await page.screenshot({ path: 'test-results/spots-start.png' });
  await clickThing(page, `${story.top[1]} 1`, 10);
  await message(page, text.spots.weak(story.top[1]!));
  await clickThing(page, at(second), 10);
  await message(page, text.spots.other.second);
  await clickThing(page, at(first), 10);
  await spoken(page, 'spot.first');
  await wall(page, 'spots-cat');
  await spoken(page, 'spot.flip');
  await expect(goal(page)).toContainText(text.spots.again);
  await clickThing(page, at(first), 10);
  await message(page, text.spots.other.first);
  await clickThing(page, at(second), 10);
  await spoken(page, 'spot.bat');

  const means = () => page.evaluate(() => window.room('spots').want);
  await clickThing(page, `${sportSentence[0]} 0`, 10);
  expect(await means()).toBe(0);
  const [one, ...more] = clues(sportSentence);
  await clickThing(page, one!.join(' '), 10);
  await message(page, text.spots.more);
  for (const clue of more) await clickThing(page, clue.join(' '), 10);
  await spoken(page, 'spot.sport');
  await wall(page, 'spots-sport');
  for (const clue of clues(animalSentence).slice(0, 2)) await clickThing(page, clue.join(' '), 10);
  await spoken(page, 'spot.animal');
  await wall(page, 'spots-animal');
  await answer(page, 1);
  expect(await doneRooms(page)).toEqual([]);
  await answer(page, 3);
  await isDone(page, 'spots');
  await page.waitForFunction(() => window.learnai.grid.solid(354, 14, 48));
});
