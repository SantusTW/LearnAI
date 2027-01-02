/** Every place of chapter 6, played from beginning to end, with wrong turns on the way. */
import type { Page } from '@playwright/test';
import { type Case, CASES, type Fix, JOBS, JOB_IDS, LOST, type Tool } from '../../src/data/project.ts';
import { answer, clickThing, doneRooms, enter, expect, goal, isDone, open, pack, spoken, test, text } from './helpers.ts';

const t = () => text.six;
/** From where the player stands at the beginning. */
async function shot(page: Page, room: string, name: string, pitch = 0.1): Promise<void> {
  await page.evaluate(([id, pitch]) => {
    const s = window.room(id as string).spawn;
    window.learnai.player.put(s.x, s.y, s.z, s.yaw, pitch);
  }, [room, pitch]);
  await page.waitForTimeout(350);
  await page.screenshot({ path: `test-results/six-${name}.png` });
}
/** Gives a wrong answer first, and then the right one. */
async function quiz(page: Page, room: keyof typeof text.six.quiz): Promise<void> {
  const { answers } = t().quiz[room];
  const right = answers.findIndex((a) => a.right) + 1;
  const wrong = (right % 3) + 1;
  await answer(page, wrong, `six-${room}-quiz`);
  await spoken(page, answers[wrong - 1]!.reply!);
  await answer(page, right);
  await isDone(page, room);
}
const project = (page: Page) => page.evaluate(() => JSON.parse(localStorage.getItem('learnai') ?? '{}').project as { kind: string; name: string } | undefined);
/** What stands on the sign of the house. */
const onHouse = (page: Page) => page.evaluate(() => window.learnai.rooms.find((r: { id: string }) => r.id === 'table').life.house.name.text as string);
const named = (kind: 'club' | 'kitchen' | 'words', name: string, done: string[]) => JSON.stringify({ version: 2, done, project: { kind, name } });

test('the kites: three questions let three ideas go, and one is built and gets a name', async ({ page }) => {
  await open(page, 6);
  expect(await onHouse(page)).toBe(t().soon);
  await enter(page, 'idea');
  await spoken(page, 'idea.again');
  await shot(page, 'idea', 'idea', 0.25);
  // A good idea has to stay.
  await clickThing(page, 'club', 9);
  await spoken(page, 'idea.again.no');
  for (const [ask, kite] of [['again', 'speech'], ['safe', 'skin'], ['clear', 'happy']] as const) {
    await clickThing(page, kite, 9);
    await spoken(page, `idea.${ask}.right`);
  }
  await spoken(page, 'idea.choose');
  await page.waitForTimeout(500);
  await shot(page, 'idea', 'idea-choose', 0.25);
  await clickThing(page, 'kitchen', 9);
  await spoken(page, 'idea.chosen');
  await shot(page, 'idea', 'idea-sign');
  await clickThing(page, 'sign', 4);
  const name = page.locator('.ask input');
  await name.fill('   ');
  await page.getByRole('button', { name: t().idea.ok }).click();
  await expect(name).toBeVisible();
  await name.fill('Oma Ottos Küche <b>');
  await page.screenshot({ path: 'test-results/six-idea-name.png' });
  await name.press('Enter');
  await page.mouse.move(640, 360);
  await spoken(page, 'idea.named');
  await quiz(page, 'idea');
  expect(await doneRooms(page)).toEqual(['idea']);
  expect(await project(page)).toEqual({ kind: 'kitchen', name: 'Oma Ottos Küche <b>' });
  expect(await onHouse(page)).toBe('Oma Ottos Küche <b>');
  await shot(page, 'idea', 'idea-done');
  await spoken(page, 'field.pip.shed');
  await expect(goal(page)).toContainText(t().way.follow(t().shed.name));
  // It is still there on the next day, and can be changed.
  await page.reload();
  await page.waitForFunction(() => window.learnai?.ready);
  expect(await onHouse(page)).toBe('Oma Ottos Küche <b>');
  await open(page, 6);
  await enter(page, 'idea');
  await clickThing(page, 'words', 9);
  await expect.poll(() => project(page)).toEqual({ kind: 'words', name: t().projects.words.name });
});

/** The middle of every bay, seen from the first step. */
const BAY: Record<Tool, readonly [number, number]> = { none: [-8.2, -3.5], chat: [8.2, -7.5], saved: [-8.2, -13.5], agent: [8.2, -13.5] };
const SIZES = Object.keys(BAY) as Tool[];

test('the tool shed: the way to every tool, and too large or too small is not right', async ({ page }) => {
  await open(page, 6);
  await enter(page, 'shed');
  await spoken(page, 'shed.intro');
  await shot(page, 'shed', 'shed');
  const go = (to: readonly [number, number], turn = 0) => page.evaluate(([x, z, turn]) => {
    const { frame } = window.room('shed');
    const [a, b] = frame.at(x, z);
    window.learnai.player.put(a, 15, b, turn, 0.05);
  }, [...to, turn] as const);
  const board = () => page.evaluate(() => window.room('shed').board.text as string);
  const title = (i: number) => (JOB_IDS[i] === 'yours' ? t().shed.jobs.yours(text.quote(t().projects.club.name)) : t().shed.jobs[JOB_IDS[i] as 'sum']);
  for (const [i, job] of JOB_IDS.entries()) {
    await expect.poll(board).toContain(title(i));
    const right = SIZES.indexOf(JOBS[job]);
    await go([0, -4]);
    await page.waitForTimeout(120);
    const other = SIZES[right === SIZES.length - 1 ? 0 : right + 1]!;
    await go(BAY[other], BAY[other][0] < 0 ? Math.PI / 2 : -Math.PI / 2);
    await spoken(page, right === SIZES.length - 1 ? 'shed.small' : 'shed.big');
    await page.waitForTimeout(150);
    if (i < SIZES.length) await page.screenshot({ path: `test-results/six-shed-${other}.png` });
    await go([0, -4]);
    await page.waitForTimeout(120);
    await go(BAY[JOBS[job]], BAY[JOBS[job]][0] < 0 ? Math.PI / 2 : -Math.PI / 2);
    await spoken(page, `shed.${job}`);
  }
  await go([0, -4]);
  await quiz(page, 'shed');
});

test('the tool shed can really be walked through, from the first step into every bay', async ({ page }) => {
  await open(page, 6);
  await enter(page, 'shed');
  const reached = await page.evaluate((bays) => {
    const g = window.learnai;
    const { frame, spawn } = window.room('shed');
    const seen = new Set([`${Math.floor(spawn.x)},${Math.floor(spawn.z)}`]);
    const queue = [[Math.floor(spawn.x), Math.floor(spawn.z)]];
    for (const [x, z] of queue) for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const [i, k] = [x! + a!, z! + b!];
      // Not around the garden, but through it.
      const [, deep] = frame.inside(i + 0.5, k + 0.5);
      if (deep > 1.5 || g.grid.solid(i, 15, k) || g.grid.solid(i, 16, k) || seen.has(`${i},${k}`)) continue;
      seen.add(`${i},${k}`);
      queue.push([i, k]);
    }
    return bays.filter(([, [x, z]]) => {
      const [a, b] = frame.at(x, z);
      return seen.has(`${Math.floor(a)},${Math.floor(b)}`);
    }).map(([name]) => name);
  }, Object.entries(BAY));
  expect(reached).toEqual(Object.keys(BAY));
});

test('the foundation: six blocks fit, three are hollow, and a wrong place gives the block back', async ({ page }) => {
  await open(page, 6);
  await enter(page, 'base');
  const b = t().base;
  await shot(page, 'base', 'base', -0.15);
  const lay = async (block: string, slot: string) => {
    await clickThing(page, `block ${block}`, 3.5);
    await page.waitForFunction((id) => window.learnai.held?.id === id, block);
    await clickThing(page, `slot ${slot}`, 4);
    await page.waitForFunction(() => window.learnai.held === null && !window.room('base').busy);
  };
  const laid = () => page.evaluate(() => [...window.room('base').laid] as string[]);
  await lay('expert', 'who');
  await spoken(page, 'base.expert');
  expect(await laid()).toEqual([]);
  await lay('who', 'what');
  await spoken(page, 'base.place');
  expect(await laid()).toEqual([]);
  await clickThing(page, 'block who', 3.5);
  await page.screenshot({ path: 'test-results/six-base-held.png' });
  await page.keyboard.press('KeyQ');
  await lay('who', 'who');
  await spoken(page, 'base.fits');
  for (const h of ['mistakes', 'effort']) {
    await lay(h, 'never');
    await spoken(page, `base.${h}`);
  }
  await lay('what', 'what');
  await shot(page, 'base', 'base-half', -0.15);
  for (const s of ['look', 'never', 'unknown', 'example']) await lay(s, s);
  await spoken(page, 'base.done');
  const whole = await page.evaluate(() => window.room('base').whole.text as string);
  for (const words of [b.whole, ...Object.values(t().projects.club.blocks)]) expect(whole).toContain(words);
  await shot(page, 'base', 'base-done');
  await quiz(page, 'base');
});

/** The recorded answers. They are in the language of this test, so they can only be loaded inside of one. */
const recorded = () => import('../../src/data/helper.ts');
/** An answer as it stands on a board, without empty lines. */
const asShown = (says: string) => says.split('\n').map((l) => l.trim().replace(/^- /, '')).filter(Boolean).join('\n');

test('the test track: first what a good answer is, then the same eight questions twice, with other answers', async ({ page }) => {
  await page.addInitScript((s) => localStorage.setItem('learnai', s), named('kitchen', 'Küchenhilfe', ['idea', 'shed', 'base']));
  await open(page, 6);
  await enter(page, 'track');
  const k = t().track;
  const { cases } = t().projects.kitchen;
  const { allRuns, answer: given, differs, lamps, shown } = await recorded();
  const [first, second] = shown('kitchen');
  const nothing = new Set<Fix>();
  const green = lamps('kitchen', nothing, first);
  const words = () => page.evaluate(() => window.room('track').board.text as string);
  const runs = () => page.evaluate(() => [...window.room('track').runs] as number[]);
  await expect.poll(words).toContain(cases.plain.ask);
  await shot(page, 'track', 'track');
  await clickThing(page, 'left');
  await spoken(page, 'track.vague');
  for (const [c, at] of [['plain', 'middle'], ['long', 'left'], ['unknown', 'right']] as const) {
    await expect.poll(words).toContain(cases[c].ask);
    await clickThing(page, at);
    await expect.poll(words).toContain(cases[c].must);
  }
  await clickThing(page, t().start);
  for (const c of ['plain', 'long', 'steps', 'fact'] as const) {
    await expect.poll(words, { timeout: 20_000 }).toContain(asShown(given('kitchen', c, nothing, first).says));
    await shot(page, 'track', `track-${c}`);
    if (c === 'long') {
      await clickThing(page, k.good);
      await spoken(page, 'track.look');
    }
    await clickThing(page, green[c] ? k.good : k.bad);
  }
  await spoken(page, 'track.three');
  const scores = allRuns('kitchen');
  expect(await runs()).toEqual([scores[first]]);
  await shot(page, 'track', 'track-three');
  await clickThing(page, k.once);
  await spoken(page, 'track.two');
  expect(await runs()).toEqual([scores[first], scores[second]]);
  // Both answers to the same question hang side by side.
  const pair = await page.evaluate(() => window.room('track').pair.map((p: { text: string }) => p.text) as string[]);
  for (const [i, run] of [first, second].entries()) expect(pair[i]).toContain(asShown(given('kitchen', differs('kitchen'), nothing, run).says));
  expect(await page.evaluate(() => window.room('track').credit.text)).toContain(pack.helped.ai);
  expect(await page.evaluate(() => window.room('track').table.text)).toContain('Küchenhilfe');
  await shot(page, 'track', 'track-two');
  await quiz(page, 'track');
});

test('the repair shop: one part after the other, one that breaks something, and one that helps nothing', async ({ page }) => {
  test.setTimeout(90_000);
  await open(page, 6);
  await enter(page, 'repair');
  const state = () => page.evaluate(() => ({ has: [...window.room('repair').has] as string[], now: { ...window.room('repair').now } as Record<Case, boolean>, runs: [...window.room('repair').runs] as number[] }));
  const { answer: given, lamps, shown } = await recorded();
  const paper = () => page.evaluate(() => window.room('repair').paper.text as string);
  const shows = { short: 'steps', list: 'steps', page: 'fact', tool: 'today', human: 'decide', example: 'style' } as Partial<Record<Fix, Case>>;
  const fit = async (f: Fix) => {
    const before = (await state()).runs.length;
    await clickThing(page, `part ${f}`, 9);
    await expect.poll(async () => (await state()).runs.length, { timeout: 15_000 }).toBe(before + 1);
    await spoken(page, `repair.${f}`);
    // The lamps and the answer are the ones of the real AI.
    const { has, now } = await state();
    const parts = new Set(has) as Set<Fix>;
    expect(now).toEqual(lamps('club', parts));
    if (shows[f]) expect(await paper()).toContain(asShown(given('club', shows[f], parts).says));
  };
  await spoken(page, 'repair.intro');
  await shot(page, 'repair', 'repair');
  // Before one has looked at what went wrong, nothing can be built in.
  expect(await page.evaluate(() => [...window.learnai.things].find((x) => x.name === 'part page').hint())).toBeNull();
  await clickThing(page, 'lamp long', 9);
  await expect.poll(paper).toContain(asShown(given('club', 'long', new Set(), shown('club')[1]).says));
  await shot(page, 'repair', 'repair-look');
  const start = (await state()).now;
  await fit('tuning');
  expect((await state()).now).toEqual(start);
  await fit('short');
  const broken = await state();
  expect(start).toMatchObject({ long: false, steps: true });
  expect(broken.now).toMatchObject({ long: true, steps: false });
  await shot(page, 'repair', 'repair-short');
  await fit('list');
  expect((await state()).now).toMatchObject({ long: true, steps: true });
  for (const f of ['page', 'tool', 'human'] as const) {
    await fit(f);
    await shot(page, 'repair', `repair-${f}`);
  }
  await fit('example');
  const end = await state();
  expect(end.runs).toHaveLength(7);
  expect(end.runs.at(-1)).toBe(CASES.length);
  expect(CASES.every((c) => end.now[c])).toBe(true);
  expect(end.has.sort()).toEqual(['example', 'human', 'list', 'page', 'tool', 'tuning']);
  await spoken(page, 'repair.done');
  await shot(page, 'repair', 'repair-done');
  await quiz(page, 'repair');
  // Whoever has tried it needs no explanation.
  expect(await page.evaluate(() => window.lines)).not.toContain('repair.spare');
});

test('the open doors: too many at once, an honest label, and three visitors', async ({ page }) => {
  test.setTimeout(90_000);
  await open(page, 6);
  await enter(page, 'market');
  const m = t().market;
  await shot(page, 'market', 'market');
  await clickThing(page, 'all');
  await spoken(page, 'market.all');
  await shot(page, 'market', 'market-crowd');
  await clickThing(page, 'three');
  await spoken(page, 'market.three');
  await shot(page, 'market', 'market-label');
  for (const lie of ['never', 'person', 'best']) await clickThing(page, lie, 3.4);
  await spoken(page, 'market.lie');
  for (const l of ['ai', 'wrong', 'ask']) await clickThing(page, l, 3.4);
  await spoken(page, 'market.labelled');
  const label = await page.evaluate(() => window.room('market').label.text as string);
  for (const l of ['ai', 'wrong', 'ask'] as const) expect(label).toContain(m.labels[l]);
  for (const [who, wrong, right] of [['rosa', 'case', 'thanks'], ['mayor', 'later', 'case'], ['guest', 'case', 'later']] as const) {
    await spoken(page, `market.${who}.visit`);
    await clickThing(page, wrong);
    await shot(page, 'market', `market-${who}`);
    await clickThing(page, right);
    await spoken(page, `market.${right}`);
  }
  await spoken(page, 'market.think');
  await clickThing(page, m.doorsButton);
  await spoken(page, 'market.open');
  await shot(page, 'market', 'market-open');
  await quiz(page, 'market');
});

test('your own desk: written, warned about, copied, and never sent or stored', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await open(page, 6);
  const sent: string[] = [];
  page.on('request', (r) => sent.push(r.url() + (r.postData() ?? '')));
  await enter(page, 'plan');
  const p = t().plan;
  await shot(page, 'plan', 'plan');
  const write = async (drawer: string, words: string) => {
    await clickThing(page, drawer);
    await page.locator('.note textarea').fill(words);
    await page.getByRole('button', { name: p.ok }).click();
    await page.mouse.move(640, 360);
  };
  await write('what', 'You help my neighbour with the flowers.');
  await spoken(page, 'plan.more');
  await write('facts', 'My number is 0171 2345678.');
  await spoken(page, 'plan.private');
  expect(await page.evaluate(() => window.room('plan').paper.text)).toContain(text.two.desk.found.phone);
  await write('facts', 'The roses need water every day.');
  await write('tests', '1. How much water?\n2. What is a cactus?');
  await shot(page, 'plan', 'plan-ready');
  await clickThing(page, p.copy);
  await isDone(page, 'plan');
  expect((await page.evaluate(() => navigator.clipboard.readText())).replace(/\r\n/g, '\n')).toBe(
    `${p.parts.what.title}:\nYou help my neighbour with the flowers.\n\n${p.parts.facts.title}:\nThe roses need water every day.\n\n${p.parts.tests.title}:\n1. How much water?\n2. What is a cactus?`);
  const own = new URL(page.url()).origin;
  expect(sent.filter((u) => !u.startsWith(own) || /neighbour|roses|cactus|0171/i.test(decodeURIComponent(u)))).toEqual([]);
  expect(await page.evaluate(() => JSON.stringify(localStorage) + JSON.stringify(sessionStorage))).not.toMatch(/neighbour|roses|cactus|0171/);
  await clickThing(page, p.example);
  await shot(page, 'plan', 'plan-example');
  await clickThing(page, p.clear);
  expect(await page.evaluate(() => window.room('plan').request)).toBe('');
});

const SEVEN = ['idea', 'shed', 'base', 'track', 'repair', 'market', 'plan'];

test('the table: ten friends helped with things from the journey, and the last evening', async ({ page }) => {
  test.setTimeout(150_000);
  await page.addInitScript((s) => { if (!localStorage.getItem('learnai')) localStorage.setItem('learnai', s); }, named('words', 'Mein Wortschatz', SEVEN));
  await open(page, 6);
  expect(await page.evaluate(() => [...window.room('table').life.house.there].sort())).toEqual([...SEVEN].sort());
  await enter(page, 'table');
  await spoken(page, 'table.intro');
  await page.waitForTimeout(300);
  await shot(page, 'table', 'table');
  for (const [i, l] of LOST.entries()) {
    await page.waitForFunction((thing) => window.room('table').lost?.thing === thing, l.thing, { timeout: 30_000 });
    await spoken(page, `table.${l.who}.${l.word}`);
    if (i === 0) {
      await shot(page, 'table', 'table-lost');
      const wrong = LOST[3].thing;
      await clickThing(page, `aid ${wrong}`, 3);
      await page.screenshot({ path: 'test-results/six-table-held.png' });
      await clickThing(page, l.who, 6);
      await spoken(page, 'table.wrong');
    }
    await clickThing(page, `aid ${l.thing}`, 3);
    await clickThing(page, l.who, 6);
    await spoken(page, `table.${l.who}.${l.thing}`);
  }
  expect(await page.evaluate(() => [...window.room('table').explained])).toEqual(LOST.map((l) => l.thing));
  await spoken(page, `radio.${pack.expert.talk.length}`);
  await spoken(page, 'table.theo.turn');
  await shot(page, 'table', 'table-ask');
  await clickThing(page, 'know');
  await spoken(page, 'table.ada.know');
  await clickThing(page, 'start');
  await spoken(page, 'table.ada.start');
  const train = () => page.evaluate(() => [...window.learnai.things].find((x) => x.name === 'train').hint());
  // Everybody may leave at any time, but not in the middle of the last evening.
  expect(await train()).toBe(text.rides.on);
  await clickThing(page, 'enough');
  await isDone(page, 'table');
  await spoken(page, 'field.solved');
  await spoken(page, 'table.rosa.toast');
  expect(await train()).toBeNull();
  await page.waitForTimeout(600);
  await shot(page, 'table', 'finale');
  await spoken(page, 'table.pip.home');
  await shot(page, 'table', 'finale-pip');
  await spoken(page, 'table.end');
  await expect(goal(page)).toContainText(t().way.train, { timeout: 20_000 });
  await expect.poll(train).toBe(text.rides.on);
  expect(await doneRooms(page)).toEqual([...SEVEN, 'table']);
  expect(await project(page)).toEqual({ kind: 'words', name: 'Mein Wortschatz' });
  // The train goes back to every chapter.
  await page.evaluate(() => window.learnai.goTo(window.room('field')));
  await page.mouse.move(640, 360);
  await clickThing(page, 'train', 7);
  await expect(goal(page)).toContainText(text.rides.choose);
  await page.waitForTimeout(300);
  await page.screenshot({ path: 'test-results/six-title-end.png' });
});

test('whoever sits at the table first meets everybody again when all the rest is done', async ({ page }) => {
  await open(page, 6, [...SEVEN.slice(0, 6), 'table']);
  await enter(page, 'plan');
  await page.evaluate(() => window.learnai.finish(window.room('plan')));
  await spoken(page, 'field.solved');
  await expect(goal(page)).toContainText(t().way.home);
  await page.evaluate(() => {
    const [x, z] = window.room('table').life.house.at(0, 0);
    window.learnai.player.put(x, 15, z, Math.PI, 0.1);
  });
  await spoken(page, 'table.rosa.toast');
  await spoken(page, 'table.end');
});
