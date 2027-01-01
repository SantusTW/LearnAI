/** The game speaks the language of the browser, until the player chooses another one. */
import { english } from '../../src/text/en/index.ts';
import { german } from '../../src/text/de/index.ts';
import { enter, expect, goal, lang, open, test } from './helpers.ts';

const PACKS = { en: english, de: german };
const NAMES = { en: 'English', de: 'Deutsch' };

test('it starts in the language of the browser, and everything can be switched to the other one', async ({ page }) => {
  const other = lang === 'de' ? 'en' : 'de';
  const [mine, next] = [PACKS[lang].text, PACKS[other].text];
  const files: string[] = [];
  page.on('request', (r) => files.push(new URL(r.url()).pathname));
  await open(page);
  await expect(page.locator('html')).toHaveAttribute('lang', lang);
  await expect(page).toHaveTitle(mine.title.page);
  await expect(page.locator('.intro .line')).toHaveText(mine.title.lines[0]!);
  await expect(page.locator('.langs button')).toHaveText(['English', 'Deutsch']);
  await expect(page.locator('.langs .on')).toHaveText(NAMES[lang]);

  // On the start screen. Progress and chapter stay.
  await page.evaluate(() => localStorage.setItem('learnai', JSON.stringify({ version: 2, done: ['welcome', 'nextWord'] })));
  await open(page);
  await page.getByRole('button', { name: NAMES[other] }).click();
  await expect(page.locator('html')).toHaveAttribute('lang', other);
  await page.waitForFunction(() => window.learnai?.ready);
  await expect(page).toHaveTitle(next.title.page);
  await expect(page.locator('#world')).toHaveAttribute('aria-label', next.title.world);
  await expect(page.locator('button.main')).toHaveText(next.title.resume);
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('learnai')!))).toMatchObject({ lang: other, done: ['welcome', 'nextWord'] });

  // It is still chosen on the next day, and everything comes from there: goal, subtitles, voice and machine.
  files.length = 0;
  await open(page);
  await page.evaluate(() => { window.learnai.guide.speed = 1.001; });
  await page.locator('button.main').click();
  await expect(goal(page)).toHaveText(next.feed.talk);
  await expect(page.locator('.caption')).toContainText(PACKS[other].voice['feed.intro'][0]!);
  await expect.poll(() => files.filter((f) => f.includes('/voice/')).length).toBeGreaterThan(0);
  expect(files.filter((f) => f.includes(`/voice/${lang}/`) || f.endsWith(`trained-${lang}.bin`))).toEqual([]);
  expect(files.some((f) => f.endsWith(`trained-${other}.bin`))).toBe(true);

  // Back again in the menu, out of the middle of the game.
  await page.keyboard.press('KeyM');
  await page.locator('.menu .langs').getByRole('button', { name: NAMES[lang] }).click();
  await expect(page.locator('html')).toHaveAttribute('lang', lang);
  await page.waitForFunction(() => window.learnai?.ready);
  await expect(page.locator('button.main')).toHaveText(mine.title.resume);
});

test('a link can ask for a language, and the buttons still work there', async ({ page }) => {
  for (const l of ['de', 'en'] as const) {
    await page.goto(`./?lang=${l}&chapter=2`);
    await page.waitForFunction(() => window.learnai?.ready);
    await expect(page.locator('.intro .line')).toHaveText(PACKS[l].text.title.lines[1]!);
    const other = l === 'de' ? 'en' : 'de';
    await page.getByRole('button', { name: NAMES[other] }).click();
    await expect(page.locator('html')).toHaveAttribute('lang', other);
    await page.waitForFunction(() => window.learnai?.ready);
    await expect(page.locator('.intro .line')).toHaveText(PACKS[other].text.title.lines[1]!);
    expect(new URL(page.url()).search).toBe('?chapter=2');
  }
});

test('long words stay inside their buttons and signs', async ({ page }) => {
  await open(page);
  for (const [width, height] of [[1920, 1080], [1280, 720], [1280, 600], [1000, 640], [800, 600]] as const) {
    await page.setViewportSize({ width, height });
    const wide = await page.evaluate(() => [...document.querySelectorAll('.title :is(button, a, li, p, h1, b, i, span)')].filter((e) => e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).display !== 'inline').map((e) => `${e.className || e.tagName} ${e.textContent?.slice(0, 40)}`));
    expect(wide, `${width}`).toEqual([]);
    const [langs, name] = [(await page.locator('.langs').boundingBox())!, (await page.locator('h1').boundingBox())!];
    expect(langs.y + langs.height <= name.y || langs.x >= name.x + name.width, `${width}`).toBe(true);
  }
  await page.setViewportSize({ width: 1280, height: 720 });
  await enter(page, 'nextWord');
  await page.keyboard.press('KeyM');
  await page.waitForTimeout(400);
  expect(await page.evaluate(() => [...document.querySelectorAll('.menu :is(button, a, li, p, h2, h3, summary, label, span, dt, dd)')].filter((e) => e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).display !== 'inline').map((e) => e.textContent?.slice(0, 40)))).toEqual([]);
});
