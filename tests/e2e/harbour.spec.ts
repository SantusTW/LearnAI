/** Every place of chapter 3, played from beginning to end, with wrong turns on the way. */
import type { Page } from '@playwright/test';
import { answer, clickThing, doneRooms, enter, expect, goal, isDone, open, pack, spoken, test, text } from './helpers.ts';

const h = () => pack.harbour;
/** The last thing that the AI has said in a recorded run. */
const answerOf = (id: string): string => pack.runs.runs[id]!.steps.flatMap((s) => ('say' in s ? [s.say] : [])).at(-1)!;
/** Waits until a recorded run stands on the slate completely. Nothing may stick out or cover something else. */
async function ran(page: Page, room: string, id: string): Promise<string> {
  await page.waitForFunction(([room, id]) => window.room(room!).slate.shown === id, [room, id], { timeout: 40_000 });
  expect(await page.evaluate((r) => ['top', 'sheet'].flatMap((sheet) => {
    const { items, canvas } = window.room(r).slate[sheet] as { items: { x: number; y: number; w: number; text: string; size: number }[]; canvas: HTMLCanvasElement };
    const words = items.filter((i) => i.text);
    return words.filter((a, k) => a.x + a.w > canvas.width || a.y + a.size * 0.4 > canvas.height || words.some((b, j) => j !== k && a.y === b.y && b.x >= a.x && b.x < a.x + a.w - 1)).map((i) => i.text);
  }), room)).toEqual([]);
  const words = await page.evaluate((r) => window.room(r).slate.sheet.text as string, room);
  const last = answerOf(id).split('\n').filter((x) => x.trim()).at(-1)!;
  expect(words).toContain(last);
  return words;
}
/** From where the player stands at the beginning. */
async function shot(page: Page, room: string, name: string, pitch = 0.1): Promise<void> {
  await page.evaluate(([id, pitch]) => {
    const s = window.room(id as string).spawn;
    window.learnai.player.put(s.x, s.y, s.z, s.yaw, pitch);
  }, [room, pitch]);
  await page.waitForTimeout(350);
  await page.screenshot({ path: `test-results/three-${name}.png` });
}
const ready = (page: Page) => page.evaluate(() => [...window.room('lookout').life.steamer.there]);
const back = (page: Page) => clickThing(page, text.three.back);

for (const first of ['storm', 'clear'] as const) {
  test(`the lighthouse: a tool tells the weather, and the AI believes it (${first} first)`, async ({ page }) => {
    await open(page, 3);
    await enter(page, 'lookout');
    await clickThing(page, text.two.board.send);
    await ran(page, 'lookout', 'sail');
    if (first === 'storm') await shot(page, 'lookout', 'lookout-blind');
    await spoken(page, 'lookout.blind');
    await clickThing(page, 'horn');
    await spoken(page, 'lookout.no');
    if (first === 'storm') await shot(page, 'lookout', 'lookout-tools');
    await clickThing(page, 'telescope');
    await spoken(page, 'lookout.pip.hands');
    await clickThing(page, text.two.board.send);
    await spoken(page, 'lookout.order');
    expect(await page.evaluate(() => window.room('lookout').slate.sheet.text)).toContain(h().tools.telescope.name);
    if (first === 'storm') await shot(page, 'lookout', 'lookout-order');
    await clickThing(page, 'telescope');
    await page.waitForFunction(() => window.room('lookout').looking);
    if (first === 'storm') {
      await page.waitForTimeout(450);
      await page.screenshot({ path: 'test-results/three-lookout-scope.png' });
    }
    await spoken(page, 'lookout.report');
    await clickThing(page, first);
    expect(await ran(page, 'lookout', `sail-${first}`)).toContain(h().results[first]);
    await shot(page, 'lookout', `lookout-${first}`);
    await spoken(page, first === 'storm' ? 'lookout.tryClear' : 'lookout.tryStorm');
    await back(page);
    const other = first === 'storm' ? 'clear' : 'storm';
    await clickThing(page, other);
    await ran(page, 'lookout', `sail-${other}`);
    await spoken(page, `lookout.${other}Last`);
    await answer(page, 1);
    await answer(page, 2, first === 'storm' ? 'three-quiz' : undefined);
    await isDone(page, 'lookout');
    expect(await doneRooms(page)).toEqual(['lookout']);
    expect(await ready(page)).toEqual(['lookout']);
    await spoken(page, 'harbour.pip.crane');
    await expect(goal(page)).toContainText(text.three.way.follow(text.three.crane.name));
  });
}

test('the crane: without looking it goes wrong, and with the loop not even the wind can stop it', async ({ page }) => {
  await open(page, 3);
  await enter(page, 'crane');
  const t = text.three.crane;
  const press = (b: 'think' | 'act' | 'look') => clickThing(page, t.buttons[b]);
  const real = () => page.evaluate(() => window.room('crane').real as number);
  const slate = () => page.evaluate(() => window.room('crane').slate.sheet.text as string);
  // Acting without a plan does nothing.
  await press('act');
  await expect.poll(slate).toContain(t.nothing);
  await press('think');
  await shot(page, 'crane', 'crane-first');
  await press('act');
  await expect.poll(real).toBe(5);
  await press('think');
  await expect.poll(slate).toContain(t.belief);
  await press('act');
  await spoken(page, 'crane.splash');
  await expect.poll(slate).toContain(t.splash);
  await back(page);
  await spoken(page, 'crane.three');
  await press('think');
  await press('act');
  await expect.poll(real).toBe(5);
  await press('think');
  await spoken(page, 'crane.blind');
  await press('look');
  await press('think');
  await expect.poll(slate).toContain(t.plan(2));
  await shot(page, 'crane', 'crane-three');
  await press('act');
  await expect.poll(real).toBe(7);
  await press('look');
  await press('think');
  await press('act');
  await spoken(page, 'crane.good');
  await shot(page, 'crane', 'crane-good');
  await spoken(page, 'crane.wind');
  await clickThing(page, t.gusts.left);
  await spoken(page, 'crane.gust1');
  await shot(page, 'crane', 'crane-wind');
  await clickThing(page, t.gusts.right);
  await spoken(page, 'crane.calm');
  expect(await real()).toBe(7);
  const words = await ran(page, 'crane', 'crate');
  expect(words).toContain(h().results.hit);
  expect(await real()).toBe(7);
  await shot(page, 'crane', 'crane-real');
  await answer(page, 2);
  await answer(page, 3);
  await isDone(page, 'crane');
  expect(await page.evaluate(() => [...window.room('crane').life.steamer.there])).toEqual(['crane']);
  await shot(page, 'crane', 'crane-done');
});

test('the coal boats: without an end they sink, and without a limit Pip never stops', async ({ page }) => {
  await open(page, 3);
  await enter(page, 'cargo');
  const t = text.three.cargo;
  const sacks = () => page.evaluate(() => window.room('cargo').lanes.map((l: { sacks: number }) => l.sacks) as number[]);
  await clickThing(page, text.three.start);
  // One helper is stopped in time, one too early, and one not at all.
  await page.waitForFunction(() => window.room('cargo').lanes[1].sacks === 2);
  await clickThing(page, 'stop 2', 9);
  await shot(page, 'cargo', 'cargo-first');
  await page.waitForFunction(() => window.room('cargo').lanes[0].sacks === 5);
  await clickThing(page, 'stop 1', 9);
  await page.waitForFunction(() => window.room('cargo').lanes[2].sunk, null, { timeout: 40_000 });
  await spoken(page, 'cargo.some');
  await shot(page, 'cargo', 'cargo-sunk');
  expect(await sacks()).toEqual([expect.any(Number), expect.any(Number), 8]);
  await back(page);
  await clickThing(page, 'enough');
  await spoken(page, 'cargo.enough');
  expect(await sacks()).toEqual([2, 7, 3]);
  await back(page);
  await clickThing(page, 'five');
  await spoken(page, 'cargo.empty');
  expect(await sacks()).toEqual([5, 5, 3]);
  await shot(page, 'cargo', 'cargo-empty');
  await clickThing(page, 'never');
  await spoken(page, 'cargo.harder');
  await shot(page, 'cargo', 'cargo-limits');
  await clickThing(page, 'ten');
  await spoken(page, 'cargo.pip.stop');
  expect(await page.evaluate(() => window.room('cargo').lanes[2].trips)).toBe(10);
  await shot(page, 'cargo', 'cargo-stopped');
  await spoken(page, 'cargo.real');
  await ran(page, 'cargo', 'coal');
  await shot(page, 'cargo', 'cargo-real');
  await answer(page, 2);
  await answer(page, 1);
  await isDone(page, 'cargo');
  expect(await page.evaluate(() => window.room('cargo').slate.top.text)).toContain(h().coal);
  expect(t.name).toBeTruthy();
});

test('the workshop: a cable for every pair is a mess, one common plug is not', async ({ page }) => {
  await open(page, 3);
  await enter(page, 'plug');
  const t = text.three.plug;
  const cables = () => page.evaluate(() => window.room('plug').cables.length as number);
  const card = () => page.evaluate(() => window.room('plug').sheet.text as string);
  for (const [name, tool] of [['telescope', 'telescope'], ['crane', 'move'], ['archive', 'search'], ['post', 'read']] as const) {
    await clickThing(page, name, 9);
    await expect.poll(card).toContain(h().tools[tool].name);
    expect(await card()).toContain(h().tools[tool].about);
    if (name === 'archive') await shot(page, 'plug', 'plug-first');
  }
  await spoken(page, 'plug.idea');
  expect(await cables()).toBe(15);
  await shot(page, 'plug', 'plug-mess');
  await clickThing(page, t.away);
  await spoken(page, 'plug.strip');
  await expect.poll(cables).toBe(0);
  for (const name of ['robot 1', 'telescope', 'robot 2', 'clock', 'crane', 'robot 3', 'post', 'archive']) await clickThing(page, name, 9);
  await spoken(page, 'plug.done');
  expect(await cables()).toBe(8);
  await shot(page, 'plug', 'plug-strip');
  await clickThing(page, 'bell', 9);
  await spoken(page, 'plug.care');
  expect(await cables()).toBe(9);
  expect(await card()).toContain(t.about.bell.about);
  await answer(page, 1);
  await answer(page, 2);
  await isDone(page, 'plug');
});

for (const first of ['old', 'new'] as const) {
  test(`the archive: the answer is as good as the page (${first} page first)`, async ({ page }) => {
    await open(page, 3);
    await enter(page, 'archive');
    await clickThing(page, text.two.board.send);
    await ran(page, 'archive', 'route');
    await spoken(page, 'archive.search');
    if (first === 'old') {
      await shot(page, 'archive', 'archive-cards');
      await clickThing(page, 'cafe');
      expect(await ran(page, 'archive', 'route-cafe')).toContain(h().pages.cafe);
      await spoken(page, 'archive.cafe');
      await clickThing(page, 'tide');
      await ran(page, 'archive', 'route-tide');
      await spoken(page, 'archive.none');
    }
    for (const page_ of first === 'old' ? ['old', 'new'] as const : ['new', 'old'] as const) {
      await clickThing(page, page_);
      expect(await ran(page, 'archive', `route-${page_}`)).toContain(h().pages[page_]);
      await spoken(page, page_ === 'old' ? 'archive.crash' : 'archive.safe');
      await shot(page, 'archive', `archive-${page_}`);
      if (page_ !== first) break;
      await spoken(page, page_ === 'old' ? 'archive.better' : 'archive.tryOld');
      await back(page);
    }
    await spoken(page, 'archive.agent');
    await clickThing(page, text.three.archive.searching);
    expect(await ran(page, 'archive', 'route-search')).toContain(h().tools.search.name);
    await shot(page, 'archive', 'archive-search');
    await answer(page, 2);
    await answer(page, 1);
    await isDone(page, 'archive');
  });
}

for (const cuts of [['secret', 'read'], ['send', 'secret']] as const) {
  test(`the beach: a stranger's letter gives orders, and taking away ${cuts.join(' and ')} helps`, async ({ page }) => {
    await open(page, 3);
    await enter(page, 'bottle');
    const t = text.three.bottle;
    const outcome = () => page.evaluate(() => window.room('bottle').outcome as string | null);
    const shelf = () => page.evaluate(() => window.room('bottle').slate.sheet.text as string);
    await clickThing(page, 'bottle 2');
    await expect.poll(shelf).toContain(t.letters[0]!);
    await clickThing(page, 'bottle 1');
    await expect.poll(shelf).toContain(t.letters[1]!);
    await shot(page, 'bottle', 'bottle-two');
    await clickThing(page, 'bottle 3');
    await expect.poll(outcome).toBe('sent');
    expect(await shelf()).toContain(t.sent);
    await spoken(page, 'bottle.why');
    await shot(page, 'bottle', 'bottle-sent');
    await back(page);
    await spoken(page, 'bottle.cut');
    for (const [i, cut] of cuts.entries()) {
      await clickThing(page, cut);
      await expect.poll(outcome).toBe({ secret: 'unknown', read: 'closed', send: 'asks' }[cut]);
      await spoken(page, `bottle.${cut}`);
      if (cut === 'secret') expect(await shelf()).not.toContain(t.secret);
      await shot(page, 'bottle', `bottle-${cut}`);
      if (!i) await spoken(page, 'bottle.more');
    }
    await spoken(page, 'bottle.three');
    await ran(page, 'bottle', 'post');
    await shot(page, 'bottle', 'bottle-real');
    await answer(page, 2);
    await answer(page, 3);
    await isDone(page, 'bottle');
  });
}

for (const careful of [false, true]) {
  test(`the office: ${careful ? 'whoever reads every slip' : 'whoever stamps everything'}, and then only what matters`, async ({ page }) => {
    await open(page, 3);
    await enter(page, 'stamp');
    const t = text.three.stamp;
    const slip = (words: string) => page.waitForFunction((w) => window.room('stamp').slip === w, words);
    await clickThing(page, text.three.start);
    for (const [i, words] of t.flood.entries()) {
      await slip(words);
      if (i === 3 && careful) await shot(page, 'stamp', 'stamp-flood');
      await clickThing(page, careful && i === 7 ? t.no : t.yes);
    }
    await spoken(page, careful ? 'stamp.noticed' : 'stamp.sold');
    if (!careful) await shot(page, 'stamp', 'stamp-sold');
    await back(page);
    for (const [i, { says, alone }] of t.jobs.entries()) {
      await slip(says);
      if (i === 0 || i === 2) {
        await clickThing(page, alone ? t.ask : t.alone);
        await spoken(page, alone ? 'stamp.strict' : 'stamp.free');
        await shot(page, 'stamp', `stamp-sort-${i}`);
      }
      await clickThing(page, alone ? t.alone : t.ask);
    }
    await spoken(page, 'stamp.lock');
    for (const [i, { says, right }] of t.day_.entries()) {
      await slip(says);
      if (i < 2) {
        await clickThing(page, right ? t.no : t.yes);
        await spoken(page, right ? 'stamp.fine' : 'stamp.missed');
      }
      if (i === 2) await shot(page, 'stamp', 'stamp-day');
      await clickThing(page, right ? t.yes : t.no);
    }
    await spoken(page, 'stamp.done');
    await answer(page, 1);
    await answer(page, 2);
    await isDone(page, 'stamp');
  });
}

type Slot = 'end' | 'keys' | 'stamp' | 'limit';
/** Clicks a card of the order until the right answer hangs there. */
async function set(page: Page, slot: Slot, to: number): Promise<void> {
  const now = () => page.evaluate((s) => window.room('nonstop').order[s] as number, slot);
  while ((await now()) !== to) await clickThing(page, slot);
}
const banner = (page: Page) => page.evaluate(() => window.room('nonstop').banner.text as string);
const at = (page: Page) => page.evaluate(() => {
  const { glasses, turns, trips, sacks, money, step } = window.room('nonstop');
  return { glasses, turns, trips, sacks, money, step };
});

test('the Nonstop: every gap in the order goes wrong in its own way, and time can be turned back', async ({ page }) => {
  test.setTimeout(150_000);
  await open(page, 3);
  await enter(page, 'nonstop');
  const t = text.three.nonstop;
  const go = () => clickThing(page, text.three.start);
  const trouble = (name: string) => page.waitForFunction((n) => window.room('nonstop').trouble === n, name, { timeout: 40_000 });
  await spoken(page, 'nonstop.nonstop.hello');
  await shot(page, 'nonstop', 'nonstop-order');
  // No end: it takes everything.
  await go();
  await page.waitForFunction(() => window.room('nonstop').trips === 4);
  await shot(page, 'nonstop', 'nonstop-trip');
  await trouble('end');
  await spoken(page, 'nonstop.end');
  await shot(page, 'nonstop', 'nonstop-end');
  await back(page);
  await spoken(page, 'nonstop.what');
  expect(await at(page)).toEqual({ glasses: 5, turns: 1, trips: 0, sacks: 0, money: 200, step: 1 });
  // No key at all.
  await set(page, 'end', 2);
  await set(page, 'keys', 1);
  await go();
  await trouble('nokey');
  await shot(page, 'nonstop', 'nonstop-nokey');
  await back(page);
  // A stamp for everything.
  await set(page, 'keys', 0);
  await set(page, 'stamp', 1);
  await go();
  await trouble('everything');
  await shot(page, 'nonstop', 'nonstop-everything');
  await back(page);
  // All keys: the lamp of the lighthouse is gone.
  await set(page, 'stamp', 0);
  await go();
  await trouble('keys');
  expect(await at(page)).toMatchObject({ sacks: 6, step: 2 });
  await shot(page, 'nonstop', 'nonstop-keys');
  await back(page);
  // It buys without asking.
  await set(page, 'keys', 2);
  await go();
  await trouble('stamp');
  expect(await at(page)).toMatchObject({ money: 0, step: 3 });
  await shot(page, 'nonstop', 'nonstop-money');
  await back(page);
  // It asks before it pays, but it never stops searching. That was the last sandglass.
  await set(page, 'stamp', 2);
  await go();
  await spoken(page, 'nonstop.slip');
  await shot(page, 'nonstop', 'nonstop-slip');
  await clickThing(page, text.three.stamp.yes);
  await trouble('limit');
  expect(await at(page)).toMatchObject({ glasses: 1, sacks: 9, money: 160, step: 4 });
  await shot(page, 'nonstop', 'nonstop-limit');
  await back(page);
  await spoken(page, 'nonstop.gift');
  expect(await at(page)).toMatchObject({ glasses: 3, turns: 6, sacks: 0, money: 200 });
  // The same mistake once more.
  await set(page, 'limit', 1);
  await go();
  await clickThing(page, text.three.stamp.yes);
  await trouble('limit');
  await back(page);
  await spoken(page, 'nonstop.same');
  await set(page, 'limit', 2);
  await go();
  await clickThing(page, text.three.stamp.yes);
  await spoken(page, 'nonstop.asks');
  expect(await at(page)).toMatchObject({ trips: 20, sacks: 9, step: 5 });
  await shot(page, 'nonstop', 'nonstop-asks');
  await clickThing(page, t.enough);
  await isDone(page, 'nonstop');
  expect(await banner(page)).toBe(`${t.done}\n${t.score(7)}`);
  // Nothing else is done yet, so nobody waits at the steamer.
  await expect(goal(page)).toContainText(text.three.way.follow(text.three.lookout.name));
  await shot(page, 'nonstop', 'nonstop-quiet');
});

/** Everything but the Nonstop is done already. */
const SEVEN = ['lookout', 'crane', 'cargo', 'plug', 'archive', 'bottle', 'stamp'];

test('the Nonstop at the first try, and then Rosa goes out to sea', async ({ page }) => {
  test.setTimeout(90_000);
  await open(page, 3, SEVEN);
  await enter(page, 'nonstop');
  for (const slot of ['end', 'keys', 'stamp', 'limit'] as const) await set(page, slot, 2);
  expect(await banner(page)).toContain(text.three.nonstop.order);
  await clickThing(page, text.three.start);
  await clickThing(page, text.three.stamp.yes);
  await clickThing(page, text.three.nonstop.enough);
  await isDone(page, 'nonstop');
  expect(await banner(page)).toContain(text.three.nonstop.score(0));
  await expect(goal(page)).toContainText(text.three.way.ship);
  const train = () => page.evaluate(() => [...window.learnai.things].find((t) => t.name === 'train').hint());
  expect(await train()).toBeNull();
  await page.evaluate(() => window.learnai.player.put(66, 15, 36, 0.7, 0.05));
  await spoken(page, 'nonstop.rosa.hello');
  await page.screenshot({ path: 'test-results/three-finale-rosa.png' });
  await spoken(page, 'nonstop.three');
  await page.evaluate(() => window.learnai.player.put(66, 15, 40, 0, 0.1));
  await page.waitForTimeout(300);
  await page.screenshot({ path: 'test-results/three-finale-sea.png' });
  await spoken(page, 'nonstop.next');
  await expect.poll(train, { timeout: 20_000 }).not.toBeNull();
  await expect(goal(page)).toContainText(text.three.way.train);
});

test('whoever plays the Nonstop first gets Rosa only after everything else', async ({ page }) => {
  await open(page, 3, [...SEVEN.slice(0, 6), 'nonstop']);
  await enter(page, 'stamp');
  await page.evaluate(() => window.learnai.finish(window.room('stamp')));
  await spoken(page, 'harbour.ready');
  await expect(goal(page)).toContainText(text.three.way.ship);
  expect(await ready(page)).toHaveLength(7);
});
