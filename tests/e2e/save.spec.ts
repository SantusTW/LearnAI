import { answer, enter, expect, goal, open, test, text, voice } from './helpers.ts';

test('progress is kept, shown in the menu and can be deleted', async ({ page }) => {
  await page.addInitScript(() => {
    if (!sessionStorage.getItem('once')) localStorage.setItem('learnai', JSON.stringify({ version: 2, done: ['welcome', 'nextWord'], settings: { angle: 90 } }));
    sessionStorage.setItem('once', '1');
  });
  await open(page);
  await page.getByRole('button', { name: text.title.resume }).click();
  await expect(goal(page)).toContainText(text.feed.talk);
  expect(await page.evaluate(() => [window.learnai.stage.camera.fov, window.learnai.grid.solid(28, 25, 48), window.learnai.grid.solid(63, 25, 48), window.learnai.grid.solid(105, 25, 48)])).toEqual([90, true, true, false]);

  await page.keyboard.press('KeyM');
  await expect(page.locator('.menu .found summary').first()).toHaveText(text.cards.nextWord.name);
  await page.waitForTimeout(500);
  await page.screenshot({ path: 'test-results/menu.png' });
  const credits = page.getByRole('link', { name: text.ui.credits });
  // At the very end of the menu, below the settings.
  const bottom = (await page.locator('.menu .settings').boundingBox())!;
  for (const end of [credits, ...(await page.locator('.menu .plain').all())]) expect((await end.boundingBox())!.y).toBeGreaterThan(bottom.y + bottom.height);
  await credits.scrollIntoViewIfNeeded();
  await page.screenshot({ path: 'test-results/menu-end.png' });
  const file = await page.request.get(new URL((await credits.getAttribute('href'))!, page.url()).href);
  expect(file.headers()['content-type']).toContain('text/plain');
  expect(await file.text()).toContain('SIL OPEN FONT LICENSE');
  for (const icon of await page.locator('head link[rel*="icon"]').all()) expect((await page.request.get(new URL((await icon.getAttribute('href'))!, page.url()).href)).headers()['content-type']).toContain('image/');
  const reset = page.getByRole('button', { name: new RegExp(`${text.ui.reset}|${text.ui.resetSure}`) });
  await reset.click();
  await reset.click();
  await expect(page.getByRole('button', { name: text.title.start })).toBeVisible();
  expect(await page.evaluate(() => window.learnai.save.done)).toEqual([]);
});

test('the start screen has a coffee link that never covers anything else', async ({ page }) => {
  await open(page);
  const card = page.locator('.coffee');
  await expect(card.getByRole('link')).toHaveAttribute('href', text.coffee.link);
  expect(await card.locator('img').evaluate(async (i: HTMLImageElement) => { await i.decode(); return i.naturalWidth; })).toBeGreaterThan(300);
  for (const [width, height] of [[1920, 1080], [1280, 720], [1000, 640], [800, 600]] as const) {
    await page.setViewportSize({ width, height });
    const c = (await card.boundingBox())!;
    const i = (await page.locator('.intro').boundingBox())!;
    expect(c.x > i.x + i.width || c.y > i.y + i.height, `${width}`).toBe(true);
  }
  await page.getByRole('button', { name: text.title.start }).click();
  await expect(card).toHaveCount(0);
});

test('broken saved data does not stop the game', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('learnai', '{oops'));
  await open(page);
  await enter(page, 'nextWord');
  await expect(goal(page)).toContainText(text.nextWord.guess);
});

test('the guide can be skipped, repeated, read, and subtitles switched off', async ({ page }) => {
  await open(page);
  await page.evaluate(() => { window.learnai.guide.speed = 1.001; });
  await enter(page, 'city');
  const caption = page.locator('.caption');
  await expect(caption).toContainText(voice['city.intro']![0]!);
  // One line after the other, until it is quiet.
  await page.keyboard.press('KeyX');
  await expect(caption).toContainText(voice['city.streets']![0]!);
  await page.keyboard.press('KeyX');
  await expect(caption).not.toHaveClass(/show/);
  await page.keyboard.press('KeyT');
  await expect(caption).toContainText(voice['city.intro']![0]!);
  await page.keyboard.press('KeyH');
  await expect(page.locator('.note')).toContainText(voice['city.intro']![1]!);
  await page.locator('.note button').click();
  await page.mouse.move(640, 360);
  await page.keyboard.press('KeyM');
  await page.getByLabel(text.ui.captions).uncheck();
  await page.getByRole('button', { name: text.ui.resume }).click();
  await page.waitForTimeout(200);
  await expect(caption).not.toHaveClass(/show/);
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('learnai')!).settings.captions)).toBe(false);
});

test('the guide really plays its recordings, in step with the subtitles', async ({ page }) => {
  await open(page);
  await page.evaluate(() => { window.learnai.guide.speed = 1; });
  await enter(page, 'city');
  // A start time from the sound clock means that a recording is playing. It can be 0: the clock may only just be starting.
  await page.waitForFunction(() => typeof window.learnai.guide.current?.from === 'number', null, { timeout: 5000 });
  const line = await page.evaluate(() => {
    const c = window.learnai.guide.current;
    return { second: c.line.at[1], text: c.line.text[1], from: c.from };
  });
  // Measured in the page, in the frame in which the subtitle appears: asking from outside can come a second late.
  const heard = await (await page.waitForFunction(({ text, from }) =>
    document.querySelector('.caption')?.textContent === text && window.learnai.sound.now - from, line, { timeout: 10_000 })).jsonValue();
  expect(heard).toBeGreaterThan(line.second - 0.05);
  expect(heard).toBeLessThan(line.second + 0.6);
  // The menu pauses the voice, and it goes on afterwards.
  await page.keyboard.press('KeyM');
  await page.waitForTimeout(150);
  const at = await page.evaluate(() => window.learnai.sound.now);
  await page.waitForTimeout(400);
  expect(await page.evaluate(() => window.learnai.sound.now)).toBeCloseTo(at, 1);
  await page.getByRole('button', { name: text.ui.resume }).click();
  await expect.poll(() => page.evaluate(() => window.learnai.sound.now)).toBeGreaterThan(at + 0.2);
});

test('a question comes back into view when the player turns away', async ({ page }) => {
  await open(page);
  await enter(page, 'nextWord');
  await page.evaluate(async () => {
    const g = window.learnai;
    const { askQuestion } = g.tools;
    (window as any).asked = askQuestion(g, 'nextWord', g.tools.text.quiz.twice); // eslint-disable-line @typescript-eslint/no-explicit-any
    await new Promise((r) => setTimeout(r, 200));
    g.player.yaw += 2.6;
  });
  await page.waitForTimeout(1300);
  const angle = await page.evaluate(() => {
    const g = window.learnai;
    const c = [...g.things].find((t) => t.name === 'answer 2').box.getCenter(g.player.at.clone()).sub(g.stage.camera.position);
    return Math.abs(c.normalize().angleTo(g.player.direction(c.clone())));
  });
  expect(angle).toBeLessThan(0.35);
  await answer(page, 2);
});

test('nobody can fall off or leave the islands', async ({ page }) => {
  await open(page);
  await enter(page, 'nextWord');
  // Run and jump against the edge in 12 directions.
  const lowest = await page.evaluate(async () => {
    const g = window.learnai;
    let low = Infinity;
    for (const room of g.rooms) for (let i = 0; i < 12; i++) {
      g.player.put(room.spawn.x, room.spawn.y, room.spawn.z, (i * Math.PI) / 6);
      for (let f = 0; f < 60 * 16; f++) g.player.update(1 / 60, { forward: 1, right: 0, jump: f % 40 === 0, run: true });
      low = Math.min(low, g.player.at.y);
    }
    return low;
  });
  expect(lowest).toBeGreaterThanOrEqual(13);
});

test('every room can be reached on foot, once the bridges are open', async ({ page }) => {
  await open(page);
  const reached = () => page.evaluate(() => {
    const g = window.learnai;
    const { grid } = g;
    // Somebody 2 blocks tall who can climb one block at a time.
    const stand = (x: number, y: number, z: number) => grid.solid(x, y - 1, z) && !grid.solid(x, y, z) && !grid.solid(x, y + 1, z);
    const { spawn } = g.rooms[0];
    const queue = [[Math.floor(spawn.x), spawn.y, Math.floor(spawn.z)]];
    const seen = new Set([queue[0]!.join()]);
    for (const [x, y, z] of queue as [number, number, number][]) for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) for (const up of [1, 0, -1, -2, -3]) {
      if (up === 1 && grid.solid(x, y + 2, z)) continue;
      const [i, j, k] = [x + a, y + up, z + b];
      if (!stand(i, j, k)) continue;
      const key = [i, j, k].join();
      if (!seen.has(key)) {
        seen.add(key);
        queue.push([i, j, k]);
      }
      break;
    }
    return g.rooms.filter((r: { spawn: { x: number; y: number; z: number } }) => seen.has([Math.floor(r.spawn.x), r.spawn.y, Math.floor(r.spawn.z)].join())).map((r: { id: string }) => r.id);
  });
  expect(await reached()).toEqual(['welcome']);
  await page.evaluate(() => window.learnai.rooms.forEach((r: { openWay?: (now: boolean) => void }) => r.openWay?.(true)));
  await page.waitForTimeout(300);
  expect(await reached()).toEqual(['welcome', 'nextWord', 'feed', 'hill', 'chopper', 'city', 'spots', 'shelf', 'trust', 'build', 'boss']);
});

test('phones get a clear message', async ({ browser, baseURL }) => {
  const c = await browser.newContext({ baseURL, hasTouch: true, isMobile: true, viewport: { width: 390, height: 800 } });
  const p = await c.newPage();
  await p.goto('./');
  await expect(p.getByText(text.title.phone)).toBeVisible();
  await c.close();
});
