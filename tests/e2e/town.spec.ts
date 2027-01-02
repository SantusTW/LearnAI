/** Every place of chapter 5, played from beginning to end, with wrong turns on the way. */
import type { Page } from '@playwright/test';
import { COINS, COST, JOB_IDS, type Measure, MEASURES, spent, vote } from '../../src/data/town.ts';
import { answer, clickThing, doneRooms, enter, expect, goal, isDone, open, spoken, test, text } from './helpers.ts';

const t = () => text.five;
/** From where the player stands at the beginning. */
async function shot(page: Page, room: string, name: string, pitch = 0.1): Promise<void> {
  await page.evaluate(([id, pitch]) => {
    const s = window.room(id as string).spawn;
    window.learnai.player.put(s.x, s.y, s.z, s.yaw, pitch);
  }, [room, pitch]);
  await page.waitForTimeout(350);
  await page.screenshot({ path: `test-results/five-${name}.png` });
}
/** Gives a wrong answer first, and then the right one. */
async function quiz(page: Page, room: keyof typeof text.five.quiz): Promise<void> {
  const { answers } = t().quiz[room];
  const right = answers.findIndex((a) => a.right) + 1;
  const wrong = (right % 3) + 1;
  await answer(page, wrong, room === 'glass' ? 'five-quiz' : undefined);
  await spoken(page, answers[wrong - 1]!.reply!);
  await answer(page, right);
  await isDone(page, room);
}
const chances = (page: Page) => page.evaluate(() => [...window.room('files').chances] as [number, number]);
const knobs = (page: Page, room: string) => page.evaluate((room) => ({ ...window.room(room).bars.at }) as Record<string, number>, room);

test('the glass letterbox: black out the private parts, and only those', async ({ page }) => {
  await open(page, 5);
  await enter(page, 'glass');
  const g = t().glass;
  const pieces = (id: keyof typeof g.letters, kind: string) => g.letters[id].lines.flat().filter((p) => p[1] === kind).map((p) => p[0]);
  await clickThing(page, g.send);
  await spoken(page, 'glass.seen');
  await shot(page, 'glass', 'glass-open');
  const [first, ...rest] = pieces('doctor', 'private');
  await clickThing(page, pieces('doctor', 'needed')[0]!, 7);
  await clickThing(page, first!, 7);
  for (const p of rest) await clickThing(page, p, 7);
  await clickThing(page, g.send);
  await spoken(page, 'glass.missing');
  // What was blacked out by mistake can be shown again.
  await clickThing(page, pieces('doctor', 'needed')[0]!, 7);
  await clickThing(page, g.send);
  await spoken(page, 'glass.ok.doctor');
  await shot(page, 'glass', 'glass-ok');
  for (const id of ['friend', 'work'] as const) {
    await spoken(page, `glass.${id}`);
    for (const p of pieces(id, 'private')) await clickThing(page, p, 7);
    await clickThing(page, g.send);
    await spoken(page, `glass.ok.${id}`);
  }
  await spoken(page, 'glass.switch');
  await shot(page, 'glass', 'glass-settings');
  await clickThing(page, 'switch', 7);
  await spoken(page, 'glass.off');
  await quiz(page, 'glass');
  await shot(page, 'glass', 'glass-done');
  expect(await doneRooms(page)).toEqual(['glass']);
  await spoken(page, 'town.pip.files');
  await expect(goal(page)).toContainText(t().way.follow(t().files.name));
});

test('the job office: a tiny AI learns what was unfair, and how to get rid of it', async ({ page }) => {
  await open(page, 5);
  await enter(page, 'files');
  const f = t().files;
  await clickThing(page, f.learn);
  await spoken(page, 'files.learned');
  const first = await knobs(page, 'files');
  expect(first.years).toBeGreaterThan(0.2);
  expect(first.far).toBeLessThan(-0.2);
  await shot(page, 'files', 'files-learned');
  await clickThing(page, f.test);
  await spoken(page, 'files.twins');
  const before = await chances(page);
  expect(before[0]).toBeGreaterThan(70);
  expect(before[1]).toBeLessThan(40);
  await clickThing(page, 'hate');
  await spoken(page, 'files.hate');
  await clickThing(page, 'chance');
  await spoken(page, 'files.chance');
  await clickThing(page, 'old');
  await spoken(page, 'files.why');
  await clickThing(page, f.cover);
  await spoken(page, 'files.still');
  // Without the address, the club gives it away.
  const covered = await chances(page);
  expect(covered[0] - covered[1]).toBeGreaterThan(20);
  await shot(page, 'files', 'files-covered');
  await clickThing(page, 'years', 6);
  await spoken(page, 'files.notYears');
  await clickThing(page, 'club', 6);
  await spoken(page, 'files.club');
  await clickThing(page, 'more');
  await spoken(page, 'files.more');
  const more = await chances(page);
  expect(more[0] - more[1]).toBeGreaterThan(20);
  await clickThing(page, 'before');
  await spoken(page, 'files.before');
  await shot(page, 'files', 'files-before');
  await clickThing(page, 'correct');
  await spoken(page, 'files.correct');
  const [wrong, fine] = await page.evaluate(() => {
    const all = window.room('files').shown as { far: boolean; yes: boolean; years: number }[];
    const unfair = (p: (typeof all)[0]) => p.far && !p.yes && p.years >= 4;
    return [all.flatMap((p, i) => (unfair(p) ? [i] : [])), all.flatMap((p, i) => (unfair(p) ? [] : [i]))];
  });
  expect(wrong!.length).toBeGreaterThanOrEqual(3);
  await clickThing(page, `file ${fine![0]}`, 6);
  await spoken(page, 'files.notUnfair');
  for (const i of wrong!.slice(0, 3)) await clickThing(page, `file ${i}`, 6);
  await spoken(page, 'files.corrected');
  await clickThing(page, f.test);
  await spoken(page, 'files.fair');
  const after = await chances(page);
  expect(Math.min(...after)).toBeGreaterThan(70);
  expect(Math.abs(after[0] - after[1])).toBeLessThan(12);
  await shot(page, 'files', 'files-fair');
  await quiz(page, 'files');
});

test('the mirror shop: it learns to flatter, and better rules make it a friend', async ({ page }) => {
  await open(page, 5);
  await enter(page, 'mirror');
  const m = t().mirror;
  for (const side of ['left', 'right', 'right', 'right']) await clickThing(page, side);
  await spoken(page, 'mirror.yours');
  await shot(page, 'mirror', 'mirror-yours');
  await clickThing(page, m.crowd);
  await page.waitForTimeout(250);
  await shot(page, 'mirror', 'mirror-crowd');
  await spoken(page, 'mirror.learned');
  const hurried = await knobs(page, 'mirror');
  expect(hurried.kind).toBeGreaterThan(0.3);
  expect(Math.abs(hurried.honest!)).toBeLessThan(0.25);
  await clickThing(page, m.next);
  await spoken(page, 'mirror.yes.flatter');
  await shot(page, 'mirror', 'mirror-flatter');
  for (const [rules, line] of [[['happy', 'honest'], 'mirror.stillFlatters'], [['long', 'happy'], 'mirror.tooLong']] as const) {
    for (const r of rules) await clickThing(page, r);
    await page.waitForFunction((n) => window.lines.filter((l) => l === 'mirror.stillFlatters' || l === 'mirror.tooLong').length >= n, line === 'mirror.tooLong' ? 2 : 1);
  }
  await clickThing(page, 'honest');
  await shot(page, 'mirror', 'mirror-rules');
  await clickThing(page, 'kind');
  await spoken(page, 'mirror.yes.friend');
  await spoken(page, 'mirror.good');
  expect((await knobs(page, 'mirror')).honest).toBeGreaterThan(0.3);
  await shot(page, 'mirror', 'mirror-friend');
  await clickThing(page, 'right');
  await spoken(page, 'mirror.fishing');
  await clickThing(page, 'against');
  await spoken(page, 'mirror.against');
  await quiz(page, 'mirror');
});

test('the power station: the large engine turns the lights off, and choosing well keeps them on', async ({ page }) => {
  await open(page, 5);
  await enter(page, 'power');
  const p = t().power;
  const lamps = () => page.evaluate(() => window.room('power').lamps as number);
  await clickThing(page, t().start);
  await page.waitForFunction(() => window.room('power').lamps === 0);
  await spoken(page, 'power.dark');
  await shot(page, 'power', 'power-dark');
  await spoken(page, 'power.choose');
  // Too large and too small, and then out of power.
  const choose = (e: 'none' | 'small' | 'large') => clickThing(page, p.engines[e]);
  await choose('large');
  await spoken(page, 'power.tooLarge');
  await choose('large');
  await page.waitForFunction(() => window.room('power').lamps === 8);
  await choose('small');
  await spoken(page, 'power.tooSmall');
  await choose('large');
  await spoken(page, 'power.out');
  for (const id of JOB_IDS) {
    await page.waitForFunction((words) => window.room('power').head.text === words, p.job(JOB_IDS.indexOf(id) + 1, JOB_IDS.length));
    await choose(({ sum: 'none', thanks: 'small', contract: 'large', mails: 'small', bus: 'none', plan: 'large' } as const)[id]);
  }
  await spoken(page, 'power.done');
  expect(await lamps()).toBe(24 - 8 - 8 - 1 - 1);
  await shot(page, 'power', 'power-done');
  for (const s of ['one', 'town', 'world'] as const) {
    await clickThing(page, p.sizes[s]);
    await spoken(page, `power.${s}`);
  }
  await shot(page, 'power', 'power-sizes');
  await quiz(page, 'power');
});

test('the bakery: seven tasks, three columns, and a decision without a right answer', async ({ page }) => {
  await open(page, 5);
  await enter(page, 'tasks');
  const s = t().tasks;
  await clickThing(page, t().start);
  for (const [i, task] of s.list.entries()) {
    await page.waitForFunction((words) => window.room('tasks').job.text.includes(words), task.does);
    if (i === 1) {
      await clickThing(page, s.who.ai);
      await page.waitForFunction((words) => window.room('tasks').job.text.includes(words), task.says.ai.slice(0, 20));
      await shot(page, 'tasks', 'tasks-wrong');
    }
    await clickThing(page, s.who[task.good.at(-1)!]);
    await page.waitForFunction((n) => window.room('tasks').given.length === n, i + 1);
  }
  await spoken(page, 'tasks.time');
  await shot(page, 'tasks', 'tasks-apart');
  await clickThing(page, 'dismiss');
  await spoken(page, 'tasks.dismiss');
  await shot(page, 'tasks', 'tasks-dismiss');
  await clickThing(page, 'home');
  await spoken(page, 'tasks.home');
  await shot(page, 'tasks', 'tasks-home');
  await clickThing(page, s.sure);
  await spoken(page, 'tasks.fact');
  expect(await page.evaluate(() => window.room('tasks').plan)).toBe('home');
  await quiz(page, 'tasks');
});

test('the library: a counter that changes overnight, and a shelf that nobody can call back', async ({ page }) => {
  await open(page, 5);
  await enter(page, 'open');
  const o = t().open;
  for (const [i, v] of o.visitors.entries()) {
    await page.waitForFunction((words) => window.room('open').speech.visible && window.room('open').speech.text.includes(words), v.says);
    if (i === 0) await shot(page, 'open', 'open-visitor');
    await clickThing(page, o.send[v.right === 'shelf' ? 'counter' : 'shelf']);
    await spoken(page, v.wrong);
    await clickThing(page, o.send[v.right]);
  }
  await spoken(page, 'open.both');
  expect(await page.evaluate(() => window.room('open').went)).toEqual(['shelf', 'counter', 'shelf', 'counter']);
  await clickThing(page, o.morning);
  await page.waitForTimeout(250);
  await shot(page, 'open', 'open-night');
  await spoken(page, 'open.changed');
  await shot(page, 'open', 'open-changed');
  await clickThing(page, o.call);
  await spoken(page, 'open.gone');
  await shot(page, 'open', 'open-gone');
  for (const d of ['recipe', 'weights', 'texts'] as const) {
    await clickThing(page, `drawer ${d}`, 5);
    await spoken(page, `open.${d}`);
  }
  await spoken(page, 'open.done');
  await shot(page, 'open', 'open-drawers');
  await quiz(page, 'open');
});

test('the court: three cases, four rules and a fence', async ({ page }) => {
  await open(page, 5);
  await enter(page, 'court');
  const c = t().court;
  await clickThing(page, c.call);
  await spoken(page, 'court.airline');
  await clickThing(page, 'bot');
  await spoken(page, 'court.botPays');
  await clickThing(page, 'victim');
  await spoken(page, 'court.passenger');
  await shot(page, 'court', 'court-airline');
  await clickThing(page, 'maker');
  await spoken(page, 'court.airlineRight');
  await spoken(page, 'court.lawyer');
  await clickThing(page, 'maker');
  await spoken(page, 'court.flat');
  await clickThing(page, 'bot');
  await spoken(page, 'court.tooHard');
  await clickThing(page, 'maker');
  await spoken(page, 'court.rules');
  for (const u of c.uses) {
    await page.waitForFunction((words) => window.room('court').sheet.text.includes(words), u.text);
    if (u.level === 'label') {
      await clickThing(page, 'free');
      await spoken(page, 'court.looser');
      await clickThing(page, 'never');
      await spoken(page, 'court.stricter');
    }
    await clickThing(page, u.level);
  }
  await spoken(page, 'court.sorted');
  await shot(page, 'court', 'court-sorted');
  await spoken(page, 'court.fence');
  await clickThing(page, 'small');
  await spoken(page, 'court.small');
  await clickThing(page, 'off');
  await spoken(page, 'court.off');
  await clickThing(page, 'rules');
  await spoken(page, 'court.fenceRight');
  await shot(page, 'court', 'court-fence');
  await quiz(page, 'court');
});

const SEVEN = ['glass', 'files', 'mirror', 'power', 'tasks', 'open', 'court'];
/** Every choice of ideas that can be paid. */
const sets = Array.from({ length: 2 ** MEASURES.length }, (_, n) => new Set(MEASURES.filter((_, i) => n & (1 << i)))).filter((s) => spent(s) <= COINS);
const WINS = sets.filter((s) => vote(s).passed);

test('the town meeting: two thirds, and nobody left out', async ({ page }) => {
  test.setTimeout(150_000);
  await open(page, 5, SEVEN);
  await enter(page, 'meeting');
  const m = t().meeting;
  await spoken(page, 'meeting.intro');
  await shot(page, 'meeting', 'meeting-hello');
  for (const g of Object.keys(m.groups)) await clickThing(page, `group ${g}`, 9);
  await spoken(page, 'meeting.cards');
  const hands = () => page.evaluate(() => window.room('meeting').people.filter((p: { who: { up: boolean } }) => p.who.up).length as number);
  const put = (x: Measure) => clickThing(page, x, 3.4);
  await put('label');
  const some = await hands();
  expect(some).toBeGreaterThan(0);
  await put('alone');
  await spoken(page, 'meeting.alone');
  expect(await hands()).toBe(0);
  await shot(page, 'meeting', 'meeting-alone');
  await put('alone');
  expect(await hands()).toBe(some);
  await clickThing(page, m.bell);
  await spoken(page, 'meeting.mayor.few');
  // More than there are coins for.
  const dear = MEASURES.filter((x) => x !== 'label' && COST[x] === 3);
  for (const x of dear) await put(x);
  await spoken(page, 'meeting.poor');
  const now = await page.evaluate(() => [...window.room('meeting').chosen] as Measure[]);
  expect(spent(new Set(now))).toBeLessThanOrEqual(COINS);
  const win = WINS[0]!;
  for (const x of now) if (!win.has(x)) await put(x);
  for (const x of win) if (!now.includes(x)) await put(x);
  expect(await hands()).toBeGreaterThanOrEqual(16);
  await shot(page, 'meeting', 'meeting-hands');
  await clickThing(page, m.bell);
  await spoken(page, 'meeting.mayor.passed');
  await isDone(page, 'meeting');
  await shot(page, 'meeting', 'meeting-done');
  await expect(goal(page)).toContainText(t().way.square);
  const train = () => page.evaluate(() => [...window.learnai.things].find((x) => x.name === 'train').hint());
  expect(await train()).toBeNull();
  await page.evaluate(() => window.learnai.player.put(28, 15, 58, Math.PI, 0.12));
  await spoken(page, 'meeting.mayor.thanks');
  await page.waitForTimeout(500);
  await page.screenshot({ path: 'test-results/five-finale.png' });
  await spoken(page, 'meeting.pip.compass');
  await spoken(page, 'meeting.rosa.cocoa');
  await page.waitForTimeout(300);
  await page.screenshot({ path: 'test-results/five-finale-rosa.png' });
  await spoken(page, 'meeting.next');
  await expect.poll(train, { timeout: 20_000 }).not.toBeNull();
  await expect(goal(page)).toContainText(t().way.train);
});

test('whoever holds the meeting first is thanked only after everything else, and the year goes by', async ({ page }) => {
  await open(page, 5, [...SEVEN.slice(0, 6), 'meeting']);
  const season = () => page.evaluate(() => window.room('court').life.land.season as number);
  expect(await season()).toBe(3);
  await enter(page, 'court');
  await page.evaluate(() => window.learnai.finish(window.room('court')));
  await spoken(page, 'town.solved');
  await expect(goal(page)).toContainText(t().way.square);
  await open(page, 5, []);
  await page.evaluate(() => localStorage.setItem('learnai', JSON.stringify({ version: 2, chapter: 5, done: [] })));
  await page.reload();
  await page.waitForFunction(() => window.learnai?.ready);
  expect(await page.evaluate(() => window.learnai.rooms.find((r: { id: string }) => r.id === 'court').life.land.season)).toBe(0);
});
