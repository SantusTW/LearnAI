/** Every place of chapter 2, played from beginning to end, with wrong turns on the way. */
import type { Page } from '@playwright/test';
import { arrived, chooseStop, answer, clickThing, doneRooms, enter, expect, goal, isDone, look, open, pack, spoken, test, text } from './helpers.ts';
import type { Mark } from '../../src/world/paper.ts';
import { WORD_IDS } from '../../src/data/expert-words.ts';

/** What stands on the answer sheet of a place, once it is complete. */
async function shown(page: Page, room: string, id: string): Promise<string> {
  await page.waitForFunction(([room, id]) => window.room(room!).board.shown === id, [room, id], { timeout: 20_000 });
  // No word covers another one or sticks out, on both sheets and in every language.
  expect(await page.evaluate((r) => ['request', 'answer'].flatMap((sheet) => {
    const { items, canvas } = window.room(r).board[sheet] as { items: { x: number; y: number; w: number; text: string }[]; canvas: HTMLCanvasElement };
    const words = items.filter((i) => i.text);
    return words.filter((a, k) => a.x + a.w > canvas.width || a.y > canvas.height || words.some((b, j) => j !== k && a.y === b.y && b.x >= a.x && b.x < a.x + a.w - 1)).map((i) => i.text);
  }), room)).toEqual([]);
  return page.evaluate((r) => window.room(r).board.answer.text as string, room);
}
const said = (m: Mark) => (typeof m === 'string' ? m : m[0]);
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
  await enter(page, 'gaps');
  const table = () => page.evaluate(() => window.room('gaps').table);
  const build = async () => {
    await clickThing(page, text.two.gaps.build);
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
  expect(await page.evaluate(() => window.room('gaps').request.text)).toContain(text.two.gaps.missing.people);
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
  await expect(goal(page)).toContainText(text.two.way.follow(text.two.background.name));
});

test('background: what the player tells is what the AI was asked', async ({ page }) => {
  await open(page, 2);
  await enter(page, 'background');
  await clickThing(page, text.two.board.send);
  expect((await shown(page, 'background', 'invite')).toLowerCase()).toContain(said(pack.requests.marks.holes[0]!).toLowerCase());
  await spoken(page, 'background.holes');
  await shot(page, 'background', 'background-empty');
  await spoken(page, 'background.task');
  await clickThing(page, 'why');
  await clickThing(page, text.two.board.send);
  await shown(page, 'background', 'invite-why');
  expect(await asked(page, 'background')).toContain(pack.requests.facts.why);
  await expect(goal(page)).toContainText(text.two.background.left(2));
  await clickThing(page, 'who');
  await clickThing(page, 'where');
  await clickThing(page, text.two.board.send);
  const whole = await shown(page, 'background', 'invite-who-where-why');
  for (const marks of Object.values(pack.requests.marks.known)) expect(marks.some((m) => whole.includes(said(m)))).toBe(true);
  await shot(page, 'background', 'background-good');
  await answer(page, 3);
  await isDone(page, 'background');
});

test('show it: impossible without an example, easy with one, and three shapes', async ({ page }) => {
  await open(page, 2);
  await enter(page, 'show');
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
  expect(await shown(page, 'show', 'cards-example')).toContain('Mia');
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
  await enter(page, 'letter');
  await clickThing(page, 'eat');
  expect(await shown(page, 'letter', 'ask-eat')).toContain(said(pack.requests.marks.answers['ask-eat']![0]!));
  await expect(goal(page)).toContainText(text.two.letter.cake);
  await clickThing(page, 'cake');
  expect(await shown(page, 'letter', 'ask-cake')).toContain(said(pack.requests.marks.answers['ask-cake']![0]!));
  await shot(page, 'letter', 'letter-risky');
  await spoken(page, 'letter.take');
  await clickThing(page, 'letter', 3);
  await expect(goal(page)).toContainText(text.two.letter.put);
  // It can be read, and put back.
  await page.keyboard.press('KeyR');
  await expect(page.locator('.note')).toContainText(pack.requests.marks.source);
  await page.locator('.note button').click();
  await page.mouse.move(640, 360);
  await page.keyboard.press('KeyQ');
  await clickThing(page, 'letter', 3);
  await clickThing(page, 'board', 7);
  expect(await asked(page, 'letter')).toContain(pack.requests.marks.source);
  await clickThing(page, 'cake');
  expect(await shown(page, 'letter', 'ask-cake-letter')).toContain(said(pack.requests.marks.answers['ask-cake-letter']![0]!));
  await shot(page, 'letter', 'letter-safe');
  await clickThing(page, 'eat');
  await shown(page, 'letter', 'ask-eat-letter');
  await spoken(page, 'letter.colour');
  await clickThing(page, 'colour');
  expect(await shown(page, 'letter', 'ask-colour-letter')).toContain(said(pack.requests.marks.answers['ask-colour-letter']![0]!));
  await answer(page, 2);
  await isDone(page, 'letter');
});

test('step by step: the tower falls, then every block is checked, then the speech', async ({ page }) => {
  test.setTimeout(60_000);
  await open(page, 2);
  await enter(page, 'steps');
  await clickThing(page, text.two.board.send);
  expect(await shown(page, 'steps', 'plan')).toContain(said(pack.requests.marks.guessed[1]!));
  await shot(page, 'steps', 'steps-plan');
  const tower = () => page.evaluate(() => window.room('steps').tower.map((b: { says: string }) => b.says));
  await page.waitForFunction(() => window.room('steps').tower.length === 5);
  await shot(page, 'steps', 'steps-tower');
  await clickThing(page, text.two.steps.checkIt);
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
  expect(await tower()).toEqual(text.two.steps.blocks.map((b) => ('fixed' in b ? b.fixed : b.says)));
  await clickThing(page, 'better');
  await shown(page, 'steps', 'speech-better');
  await shot(page, 'steps', 'steps-better');
  await spoken(page, 'steps.better');
  await clickThing(page, 'exact');
  expect(await shown(page, 'steps', 'speech-exact')).toContain(said(pack.requests.marks.jokes['speech-exact']![0]!));
  await answer(page, 3);
  await isDone(page, 'steps');
});

test('magic words hardly move the scale, one fact does', async ({ page }) => {
  await open(page, 2);
  await enter(page, 'magic');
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
  expect(await shown(page, 'magic', 'toast-fact')).toContain(said(pack.requests.marks.own[1]!));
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
  await enter(page, 'desk');
  const write = async (drawer: string, words: string) => {
    await clickThing(page, drawer);
    await page.locator('.note textarea').fill(words);
    await page.screenshot({ path: 'test-results/two-desk-write.png' });
    await page.getByRole('button', { name: text.two.desk.ok }).click();
    await page.mouse.move(640, 360);
  };
  await write('what', 'Write a note to my neighbour.');
  await spoken(page, 'desk.more');
  await write('know', 'My number is 0171 2345678, call me.');
  await spoken(page, 'desk.private');
  expect(await page.evaluate(() => window.room('desk').paper.text)).toContain(text.two.desk.found.phone);
  await shot(page, 'desk', 'desk-private');
  await write('know', 'I am away from 3 to 10 May.\nThe flowers need water.');
  expect(await page.evaluate(() => window.room('desk').paper.text)).not.toContain('private');
  await shot(page, 'desk', 'desk-ready');
  await clickThing(page, text.two.desk.copy);
  await isDone(page, 'desk');
  expect((await page.evaluate(() => navigator.clipboard.readText())).replace(/\r\n/g, '\n')).toBe('Write a note to my neighbour.\n\nI am away from 3 to 10 May.\nThe flowers need water.');
  // Only recordings are loaded from our own page, and nothing that was written is kept.
  const own = new URL(page.url()).origin;
  expect(sent.filter((u) => !u.startsWith(own) || /neighbour|flowers|0171/i.test(decodeURIComponent(u)))).toEqual([]);
  expect(await page.evaluate(() => JSON.stringify(localStorage) + JSON.stringify(sessionStorage))).not.toMatch(/neighbour|flowers|0171/);
  // It can be used again and again: an example, and empty drawers.
  await clickThing(page, text.two.desk.example);
  expect(await page.evaluate(() => window.room('desk').request)).toContain(text.two.desk.parts.what.hint.split(': ')[1]!);
  await shot(page, 'desk', 'desk-example');
  await clickThing(page, text.two.desk.clear);
  expect(await page.evaluate(() => window.room('desk').request)).toBe('');
});

test('the Wish-Twister, and the party after it', async ({ page }) => {
  test.setTimeout(90_000);
  await page.addInitScript(() => {
    if (!localStorage.getItem('learnai')) localStorage.setItem('learnai', JSON.stringify({ version: 2, done: ['gaps', 'background', 'show', 'letter', 'steps', 'magic', 'desk'] }));
  });
  await open(page, 2);
  await page.getByRole('button', { name: text.title.resume }).click();
  await page.mouse.move(640, 360);
  const wish = async () => {
    await page.waitForFunction(() => window.room('twister').path.landed !== null, null, { timeout: 30_000 });
    return page.evaluate(() => window.room('twister').now as string);
  };
  /** Stands in front of a stone, looks ahead, and really walks and jumps. */
  const hop = async (answer: number | null, jump = true) => {
    await page.evaluate((answer) => {
      const r = window.room('twister');
      const stone = r.path.stones.find((s: { answer: number }) => s.answer === answer);
      const [x] = stone ? r.frame.inside(stone.top.x, stone.top.z) : [-1.5];
      const [a, b] = r.frame.at(x, r.path.row ? -3.9 - (r.path.row - 1) * 3 : -1.2);
      window.learnai.player.put(a, 15, b, r.spawn.yaw, -0.05);
    }, answer);
    await page.waitForFunction(() => window.learnai.player.onGround);
    await page.keyboard.down('KeyW');
    if (jump) await page.keyboard.press('Space', { delay: 120 });
    await page.waitForFunction((jump) => {
      const { player } = window.learnai;
      return jump ? window.room('twister').path.landed === null : player.at.y < 14.5;
    }, jump);
    await page.keyboard.up('KeyW');
  };
  /** How far ahead the player is, and how high. */
  const where = () => page.evaluate(() => {
    const { at } = window.learnai.player;
    return { ahead: -window.room('twister').frame.inside(at.x, at.z)[1], up: at.y };
  });
  const first = await wish();
  await shot(page, 'twister', 'twister-start');
  // Water is the first thing to be seen between the stones, and not the meadow around the village.
  expect(await page.evaluate(() => {
    const g = window.learnai;
    const { frame } = window.room('twister');
    const ray = new g.tools.Raycaster();
    ray.camera = g.stage.camera;
    return [[-1.5, -4], [1.5, -8], [6, -12], [-8, -19]].map(([x, z]) => {
      ray.set(frame.point(x, 0.3, z), g.player.at.clone().set(0, -1, 0));
      const hit = ray.intersectObjects(g.stage.scene.children, true).find((h: { object: { visible: boolean } }) => h.object.visible);
      return [hit.point.y.toFixed(2), hit.object.material.color.b > hit.object.material.color.r * 2];
    });
  })).toEqual(Array(4).fill(['14.16', true]));
  // Walking off the edge without a jump: wet, and back on dry land with a hint. Nothing is lost.
  await hop(null, false);
  await expect(goal(page)).toContainText(text.two.twister.jump);
  await expect.poll(where).toEqual({ ahead: expect.closeTo(0.6, 1), up: 15 });
  expect(await wish()).toBe(first);
  // A wrong stone goes down with whoever stands on it. The wish stays, with two stones left.
  await hop(1);
  await spoken(page, `twister.${first}.no`);
  await expect.poll(where).toEqual({ ahead: expect.closeTo(0.6, 1), up: 15 });
  expect(await wish()).toBe(first);
  expect(await page.evaluate(() => window.room('twister').path.stones.filter((s: { sunk: boolean }) => s.sunk).length)).toBe(1);
  const seen: string[] = [];
  for (let i = 0; i < 6; i++) {
    const id = await wish();
    seen.push(id);
    await page.waitForTimeout(500);
    await page.evaluate(() => {
      const r = window.room('twister');
      const [a, b] = r.frame.at(-0.5, r.path.row ? -3.9 - (r.path.row - 1) * 3 : -1.2);
      window.learnai.player.put(a, 15, b, r.spawn.yaw, 0.14);
    });
    await page.waitForTimeout(120);
    await page.screenshot({ path: `test-results/two-twister-${i + 1}.png` });
    await hop(0);
    await page.waitForFunction((n) => window.room('twister').path.row === n, i + 1);
    // He gets smaller with every gap that is closed.
    expect((await where()).up).toBe(15);
  }
  expect(new Set(seen).size).toBe(6);
  await isDone(page, 'twister');
  expect(await page.evaluate(() => window.room('twister').score)).toBe(5);
  // The floor is a floor again, and he is smaller than the player.
  const after = await page.evaluate(() => {
    const r = window.room('twister');
    const g = window.learnai;
    let holes = 0;
    for (let x = -12; x <= 11; x++) for (let z = -21; z <= -3; z++) {
      const [a, b] = r.frame.at(x + 0.5, z + 0.5).map(Math.floor);
      if (!g.grid.solid(a, 14, b) || g.grid.solid(a, 15, b)) holes++;
    }
    return { holes, size: r.machine.group.scale.y * 9.5 };
  });
  expect(after.holes).toBe(0);
  expect(after.size).toBeLessThan(1.6);
  await page.screenshot({ path: 'test-results/two-twister-small.png' });
  await expect(goal(page)).toContainText(text.two.way.party);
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
  await expect(page.locator('.goal h2')).toHaveText(text.rides.name);
  await chooseStop(page, 3);
  await spoken(page, 'radio.9');
  await page.waitForTimeout(300);
  await page.screenshot({ path: 'test-results/two-ride.png' });
  for (const n of [2, 1, 3, 2, 1]) await answer(page, n);
  await arrived(page, 3);
  await expect(goal(page)).toContainText(text.chapters[2]!);
});

test('an open question stays at its place, and is still there when the player comes back', async ({ page }) => {
  await open(page, 2);
  await enter(page, 'gaps');
  await clickThing(page, text.two.gaps.build);
  for (const gap of ['people', 'high', 'where']) await clickThing(page, gap);
  await clickThing(page, text.two.gaps.build);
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
  await expect(goal(page)).toContainText(text.two.way.follow(text.two.gaps.name));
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
  await expect(goal(page)).toContainText(text.two.gaps.first);
  // And later it gets darker, lamp by lamp.
  await page.evaluate(() => {
    const s = JSON.parse(localStorage.getItem('learnai')!);
    localStorage.setItem('learnai', JSON.stringify({ ...s, done: ['gaps', 'background', 'show', 'letter', 'steps', 'magic', 'desk', 'twister'] }));
  });
  await open(page, 2);
  await expect(page.locator('.map p')).toContainText(text.title.words(6, WORD_IDS.length));
  await page.getByRole('button', { name: text.title.resume }).click();
  await page.evaluate(() => window.learnai.goTo(window.room('way')));
  await expect.poll(() => page.evaluate(() => window.learnai.stage.dim)).toBeGreaterThan(0.4);
  expect(await party(page)).toHaveLength(8);
  await look(page, 'two-night', [40, 15, 48.5], [72, 21, 48.5]);
});
