/** Every place of chapter 2, played from beginning to end, with wrong turns on the way. */
import type { Page } from '@playwright/test';
import { answer, clickThing, doneRooms, enter, expect, goal, isDone, look, open, spoken, test } from './helpers.ts';

/** What stands on the answer sheet of a place, once it is complete. */
async function shown(page: Page, room: string, id: string): Promise<string> {
  await page.waitForFunction(([room, id]) => window.room(room!).board.shown === id, [room, id], { timeout: 20_000 });
  return page.evaluate((r) => window.room(r).board.answer.text as string, room);
}
const asked = (page: Page, room: string) => page.evaluate((r) => window.room(r).board.request.text as string, room);
/** From where the player stands at the beginning. */
async function shot(page: Page, room: string, name: string): Promise<void> {
  await page.evaluate((id) => {
    const s = window.room(id).spawn;
    window.learnai.player.put(s.x, s.y, s.z, s.yaw, 0.1);
  }, room);
  await page.waitForTimeout(350);
  await page.screenshot({ path: `test-results/two-${name}.png` });
}
const party = (page: Page) => page.evaluate(() => [...window.learnai.rooms.find((r: { id: string }) => r.id === 'gaps').life.party.there]);

test('the gaps: every gap is a guess, and closing all of them gives the right table', async ({ page }) => {
  await open(page, 2);
  await enter(page, 'The gaps');
  const table = () => page.evaluate(() => window.room('gaps').table);
  const build = async () => {
    await clickThing(page, 'Build');
    await page.waitForFunction(() => window.room('gaps').table && !window.room('gaps').busy);
    return table();
  };
  const first = await build();
  expect(first).toMatchObject({ people: 1, spot: 'roof' });
  await shot(page, 'gaps', 'gaps-roof');
  await spoken(page, 'gaps.task');
  await clickThing(page, 'people');
  const second = await build();
  expect(second.people).toBe(12);
  expect(second.spot).not.toBe('roof');
  await spoken(page, 'gaps.again');
  await shot(page, 'gaps', 'gaps-again');
  // Taking something out opens the gap again.
  await clickThing(page, 'people');
  await clickThing(page, 'high');
  expect(await page.evaluate(() => window.room('gaps').request.text)).toContain('for how many?');
  expect((await build()).people).not.toBe(12);
  await spoken(page, 'gaps.almost');
  await clickThing(page, 'people');
  await clickThing(page, 'where');
  expect(await build()).toEqual({ people: 12, high: 0.75, spot: 'tree' });
  await shot(page, 'gaps', 'gaps-good');
  await answer(page, 1);
  await answer(page, 2);
  await isDone(page, 'gaps');
  expect(await doneRooms(page)).toEqual(['gaps']);
  expect(await party(page)).toEqual(['gaps']);
  // Pip leaves for the next place, and says so.
  await spoken(page, 'village.pip.post');
  await expect(goal(page)).toContainText('Follow Pip: Background');
});

test('background: what the player tells is what the AI was asked', async ({ page }) => {
  await open(page, 2);
  await enter(page, 'Background');
  await clickThing(page, 'Send');
  expect(await shown(page, 'background', 'invite')).toContain('my birthday party');
  await spoken(page, 'background.holes');
  await shot(page, 'background', 'background-empty');
  await spoken(page, 'background.task');
  await clickThing(page, 'why');
  await clickThing(page, 'Send');
  await shown(page, 'background', 'invite-why');
  expect(await asked(page, 'background')).toContain('For thirty years she drove the little village train');
  await expect(goal(page)).toContainText('2 things are still missing');
  await clickThing(page, 'who');
  await clickThing(page, 'where');
  await clickThing(page, 'Send');
  expect(await shown(page, 'background', 'invite-who-where-why')).toContain('All aboard!');
  await shot(page, 'background', 'background-good');
  await answer(page, 3);
  await isDone(page, 'background');
});

test('show it: impossible without an example, easy with one, and three shapes', async ({ page }) => {
  await open(page, 2);
  await enter(page, 'Show it');
  await clickThing(page, 'b');
  await spoken(page, 'show.no');
  await spoken(page, 'show.example');
  await clickThing(page, 'polite');
  await spoken(page, 'show.easy.polite');
  await shot(page, 'show', 'show-example');
  await clickThing(page, 'right');
  await spoken(page, 'show.real');
  await clickThing(page, 'without');
  await shown(page, 'show', 'cards');
  await shot(page, 'show', 'show-without');
  await clickThing(page, 'with');
  expect(await shown(page, 'show', 'cards-example')).toContain('Maestra Mia');
  await spoken(page, 'show.shape');
  for (const s of ['list', 'message', 'table']) {
    await clickThing(page, s);
    await shown(page, 'show', `shape-${s}`);
  }
  await shot(page, 'show', 'show-table');
  await answer(page, 1);
  await isDone(page, 'show');
});

test('bring the letter: without it, with it, and something that is not in it', async ({ page }) => {
  await open(page, 2);
  await enter(page, 'Bring the letter');
  await clickThing(page, 'eat');
  expect(await shown(page, 'letter', 'ask-eat')).toContain('I don\'t know');
  await expect(goal(page)).toContainText('ask for a cake');
  await clickThing(page, 'cake');
  expect(await shown(page, 'letter', 'ask-cake')).toContain('chocolate');
  await shot(page, 'letter', 'letter-risky');
  await spoken(page, 'letter.take');
  await clickThing(page, 'letter', 3);
  await expect(goal(page)).toContainText('Put the letter on the board');
  // It can be read, and put back.
  await page.keyboard.press('KeyR');
  await expect(page.locator('.note')).toContainText('must not eat any nuts');
  await page.locator('.note button').click();
  await page.mouse.move(640, 360);
  await page.keyboard.press('KeyQ');
  await clickThing(page, 'letter', 3);
  await clickThing(page, 'board', 7);
  expect(await asked(page, 'letter')).toContain('he must not eat any nuts');
  await clickThing(page, 'cake');
  expect(await shown(page, 'letter', 'ask-cake-letter')).toContain('nut-free');
  await shot(page, 'letter', 'letter-safe');
  await clickThing(page, 'eat');
  await shown(page, 'letter', 'ask-eat-letter');
  await spoken(page, 'letter.colour');
  await clickThing(page, 'colour');
  expect(await shown(page, 'letter', 'ask-colour-letter')).toContain('The letter doesn\'t say');
  await answer(page, 2);
  await isDone(page, 'letter');
});

test('step by step: the tower falls, then every block is checked, then the speech', async ({ page }) => {
  test.setTimeout(60_000);
  await open(page, 2);
  await enter(page, 'Step by step');
  await clickThing(page, 'Send');
  expect(await shown(page, 'steps', 'plan')).toContain('about 20 guests');
  await shot(page, 'steps', 'steps-plan');
  const tower = () => page.evaluate(() => window.room('steps').tower.map((b: { says: string }) => b.says));
  await page.waitForFunction(() => window.room('steps').tower.length === 5);
  await shot(page, 'steps', 'steps-tower');
  await clickThing(page, 'Check');
  await page.waitForFunction(() => window.room('steps').tower.length === 0);
  await spoken(page, 'steps.slow');
  for (const [i, right] of [true, false, true, false, true].entries()) {
    await page.waitForFunction((n) => window.room('steps').tower.length === n, i + 1);
    if (i < 2) {
      await clickThing(page, right ? 'wrong' : 'right');
      await spoken(page, right ? 'steps.rightNo' : 'steps.wrongOk');
    }
    if (i === 3) await shot(page, 'steps', 'steps-check');
    await clickThing(page, right ? 'right' : 'wrong');
  }
  await spoken(page, 'steps.speech');
  expect(await tower()).toEqual(['12 chairs', 'Start at 3 pm', 'Under the lime tree', 'A cake without nuts', 'Mia plays the violin']);
  await clickThing(page, 'better');
  await shown(page, 'steps', 'speech-better');
  await shot(page, 'steps', 'steps-better');
  await spoken(page, 'steps.better');
  await clickThing(page, 'exact');
  expect(await shown(page, 'steps', 'speech-exact')).toContain('All aboard!');
  await answer(page, 3);
  await isDone(page, 'steps');
});

test('magic words hardly move the scale, one fact does', async ({ page }) => {
  await open(page, 2);
  await enter(page, 'Magic words');
  const tilt = () => page.evaluate(() => window.room('magic').tilt as number);
  await shown(page, 'magic', 'toast');
  for (const s of ['tip', 'expert', 'threat']) {
    await clickThing(page, s);
    await shown(page, 'magic', `toast-${s}`);
    await page.waitForFunction((n) => window.room('magic').used.has(n), s);
  }
  await spoken(page, 'magic.three');
  await expect.poll(tilt).toBeCloseTo(0.105, 2);
  await shot(page, 'magic', 'magic-three');
  await clickThing(page, 'pirate');
  await shown(page, 'magic', 'toast-pirate');
  await spoken(page, 'magic.fact');
  await clickThing(page, 'fact');
  expect(await shown(page, 'magic', 'toast-fact')).toContain('There is a seat for everybody');
  await expect.poll(tilt).toBeLessThan(-0.35);
  await shot(page, 'magic', 'magic-fact');
  await answer(page, 1);
  await isDone(page, 'magic');
});

test('your own request: written, warned about, copied, and never sent or stored', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await open(page, 2);
  const sent: string[] = [];
  page.on('request', (r) => sent.push(r.url() + (r.postData() ?? '')));
  await enter(page, 'Your own request');
  const write = async (drawer: string, words: string) => {
    await clickThing(page, drawer);
    await page.locator('.note textarea').fill(words);
    await page.screenshot({ path: 'test-results/two-desk-write.png' });
    await page.getByRole('button', { name: 'Put it into the drawer' }).click();
    await page.mouse.move(640, 360);
  };
  await write('what', 'Write a note to my neighbour.');
  await spoken(page, 'desk.more');
  await write('know', 'My number is 0171 2345678, call me.');
  await spoken(page, 'desk.private');
  expect(await page.evaluate(() => window.room('desk').paper.text)).toContain('a phone number');
  await shot(page, 'desk', 'desk-private');
  await write('know', 'I am away from 3 to 10 May.\nThe flowers need water.');
  expect(await page.evaluate(() => window.room('desk').paper.text)).not.toContain('private');
  await shot(page, 'desk', 'desk-ready');
  await clickThing(page, 'Copy');
  await isDone(page, 'desk');
  expect((await page.evaluate(() => navigator.clipboard.readText())).replace(/\r\n/g, '\n')).toBe('Write a note to my neighbour.\n\nI am away from 3 to 10 May.\nThe flowers need water.');
  // Only recordings are loaded from our own page, and nothing that was written is kept.
  const own = new URL(page.url()).origin;
  expect(sent.filter((u) => !u.startsWith(own) || /neighbour|flowers|0171/i.test(decodeURIComponent(u)))).toEqual([]);
  expect(await page.evaluate(() => JSON.stringify(localStorage) + JSON.stringify(sessionStorage))).not.toMatch(/neighbour|flowers|0171/);
  // It can be used again and again: an example, and empty drawers.
  await clickThing(page, 'Show an example');
  expect(await page.evaluate(() => window.room('desk').request)).toContain('Write an email to my landlord.');
  await shot(page, 'desk', 'desk-example');
  await clickThing(page, 'Empty the drawers');
  expect(await page.evaluate(() => window.room('desk').request)).toBe('');
});

test('the Wish-Twister, and the party after it', async ({ page }) => {
  test.setTimeout(90_000);
  await page.addInitScript(() => {
    if (!localStorage.getItem('learnai')) localStorage.setItem('learnai', JSON.stringify({ version: 2, done: ['gaps', 'background', 'show', 'letter', 'steps', 'magic', 'desk'] }));
  });
  await open(page, 2);
  await page.getByRole('button', { name: 'Continue' }).click();
  await page.mouse.move(640, 360);
  const wish = async () => {
    await page.waitForFunction(() => window.room('twister').thrown !== null, null, { timeout: 30_000 });
    return page.evaluate(() => window.room('twister').now as string);
  };
  const toss = async (n: number) => {
    await clickThing(page, `answer ${n}`, 5);
    await page.waitForFunction(() => {
      const g = window.learnai;
      const e = g.stage.camera.position;
      const t = [...g.things].find((x) => x.name === 'wish-twister');
      const c = t.box.getCenter(e.clone());
      g.player.yaw = Math.atan2(c.x - e.x, c.z - e.z) + Math.PI;
      g.player.pitch = Math.atan2(c.y - e.y, Math.hypot(c.x - e.x, c.z - e.z));
      return g.target === t;
    });
    await page.mouse.down();
    await page.mouse.up();
  };
  const first = await wish();
  await toss(2);
  await spoken(page, `twister.${first}.no`);
  const seen: string[] = [];
  for (let i = 0; i < 6; i++) {
    const id = await wish();
    seen.push(id);
    await shot(page, 'twister', `twister-${id}`);
    await toss(1);
    await page.waitForFunction((n) => window.room('twister').machine.shields.length === n, 5 - i);
  }
  // The first one came back later, and not at once.
  expect(seen.indexOf(first)).toBe(2);
  expect(new Set(seen).size).toBe(6);
  await isDone(page, 'twister');
  expect(await page.evaluate(() => window.room('twister').score)).toBe(5);
  await expect(goal(page)).toContainText('Go to the lime tree');
  const train = () => page.evaluate(() => [...window.learnai.things].find((t) => t.name === 'train').hint());
  expect(await train()).toBeNull();
  await page.evaluate(() => window.learnai.player.put(80, 15, 47.5, 1.2));
  await spoken(page, 'twister.rosa.hello');
  await page.waitForTimeout(600);
  await look(page, 'two-party', [79, 15, 46.5], [71, 17.2, 54]);
  await spoken(page, 'twister.next');
  await expect.poll(train, { timeout: 20_000 }).not.toBeNull();
  await look(page, 'two-evening', [58, 15, 47], [75, 20, 48]);
  // At the station, the train and the coffee stand are waiting.
  await look(page, 'two-station', [26, 15, 47], [10, 17.4, 46]);
  await look(page, 'two-coffee', [18.5, 15, 54.6], [15, 17.1, 54.6]);
  expect(await page.evaluate(() => [...window.learnai.things].some((t) => t.name === 'coffee'))).toBe(true);
  await page.evaluate(() => window.learnai.goTo(window.room('way')));
  await clickThing(page, 'train', 8);
  await expect(page.locator('.goal h2')).toHaveText('The little train');
  await spoken(page, 'radio.9');
  await page.waitForTimeout(300);
  await page.screenshot({ path: 'test-results/two-ride.png' });
  for (const n of [2, 1, 3, 2, 1]) await answer(page, n);
  await isDone(page, 'ride2');
  await expect(goal(page)).toContainText('still being built');
});

test('an open question stays at its place, and is still there when the player comes back', async ({ page }) => {
  await open(page, 2);
  await enter(page, 'The gaps');
  await clickThing(page, 'Build');
  for (const gap of ['people', 'high', 'where']) await clickThing(page, gap);
  await clickThing(page, 'Build');
  const question = () => page.evaluate(() => {
    const g = window.learnai;
    const t = [...g.things].find((x) => x.name === 'answer 2');
    const signs = g.stage.scene.children.filter((o: { isSprite?: boolean; renderOrder: number; visible: boolean }) => o.isSprite && o.renderOrder === 10 && o.visible).length;
    return { there: !!t, can: !!t?.hint(), signs, asking: g.asking };
  });
  const open4 = { there: true, can: true, signs: 4, asking: 1 };
  await expect.poll(question, { timeout: 20_000 }).toEqual(open4);
  const go = (id: string) => page.evaluate((id) => window.learnai.goTo(window.room(id)), id);
  await go('show');
  await expect.poll(question).toEqual({ there: true, can: false, signs: 0, asking: 0 });
  await go('gaps');
  await expect.poll(question).toEqual(open4);
  await answer(page, 2);
  await isDone(page, 'gaps');
  expect(await question()).toEqual({ there: false, can: false, signs: 0, asking: 0 });
});

test('Pip leads through the village, waits for the player, and the day goes by', async ({ page }) => {
  await open(page, 2);
  await page.locator('button.main').click();
  await page.mouse.move(640, 360);
  await spoken(page, 'village.pip.hello');
  await expect(goal(page)).toContainText('Follow Pip: The gaps');
  const pip = () => page.evaluate(() => ({ ...window.room('gaps').life.pip.at }));
  await page.waitForTimeout(1500);
  const waits = await pip();
  await page.waitForTimeout(700);
  // Nobody followed, so it stands and waits.
  expect(Math.hypot((await pip()).x - waits.x, (await pip()).z - waits.z)).toBeLessThan(0.1);
  expect(Math.hypot(waits.x - 16.5, waits.z - 48.5)).toBeLessThan(15);
  await page.evaluate(() => window.learnai.player.put(30, 15, 36, 0));
  await page.waitForFunction(() => window.room('gaps').holds(window.room('gaps').life.pip.at.x, window.room('gaps').life.pip.at.z));
  // The first place starts when the player walks in.
  await page.keyboard.down('KeyW');
  await page.waitForFunction(() => window.learnai.room.id === 'gaps');
  await page.keyboard.up('KeyW');
  await expect(goal(page)).toContainText('Press “Build”');
  // And later it gets darker, lamp by lamp.
  await page.evaluate(() => {
    const s = JSON.parse(localStorage.getItem('learnai')!);
    localStorage.setItem('learnai', JSON.stringify({ ...s, done: ['gaps', 'background', 'show', 'letter', 'steps', 'magic', 'desk', 'twister'] }));
  });
  await open(page, 2);
  await expect(page.locator('.map p')).toContainText('You understand 6 of');
  await page.getByRole('button', { name: 'Continue' }).click();
  await page.evaluate(() => window.learnai.goTo(window.room('way')));
  await expect.poll(() => page.evaluate(() => window.learnai.stage.dim)).toBeGreaterThan(0.4);
  expect(await party(page)).toHaveLength(8);
  await look(page, 'two-night', [40, 15, 48.5], [72, 21, 48.5]);
});
