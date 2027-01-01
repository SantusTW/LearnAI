/** Every place of chapter 4, played from beginning to end, with wrong turns on the way. */
import type { Page } from '@playwright/test';
import { strength } from '../../src/ai/seal.ts';
import { answer, clickThing, doneRooms, enter, expect, goal, isDone, open, spoken, test, text } from './helpers.ts';

const t = () => text.four;
/** From where the player stands at the beginning. */
async function shot(page: Page, room: string, name: string, pitch = 0.1): Promise<void> {
  await page.evaluate(([id, pitch]) => {
    const s = window.room(id as string).spawn;
    window.learnai.player.put(s.x, s.y, s.z, s.yaw, pitch);
  }, [room, pitch]);
  await page.waitForTimeout(350);
  await page.screenshot({ path: `test-results/four-${name}.png` });
}
/** The dots of a picture in a room, as plain numbers. Empty while nothing is on it. */
const dots = (page: Page, room: string, path: string) => page.evaluate(([room, path]) => {
  const p = path!.split('.').reduce((o, k) => o[k], window.room(room!));
  return p.dots ? [...p.dots] as number[] : [];
}, [room, path]);
/** How much two pictures differ, per color of a dot. */
const apart = (a: number[], b: number[]) => a.reduce((sum, v, i) => sum + Math.abs(v - b[i]!), 0) / a.length;
const ready = (page: Page) => page.evaluate(() => [...window.room('darkroom').life.party.there]);

test('the darkroom: noise becomes a picture, and then one of something that never happened', async ({ page }) => {
  await open(page, 4);
  await enter(page, 'darkroom');
  await expect.poll(async () => (await dots(page, 'darkroom', 'screen')).length).toBe(32 * 32 * 3);
  const noise = await dots(page, 'darkroom', 'screen');
  await shot(page, 'darkroom', 'darkroom-noise');
  for (let i = 1; i <= 6; i++) {
    await clickThing(page, t().darkroom.turn);
    await page.waitForFunction(([words]) => window.room('darkroom').counter.text === words, [t().darkroom.steps(i * 4, 24)]);
    if (i === 3) await shot(page, 'darkroom', 'darkroom-half');
  }
  await spoken(page, 'darkroom.made');
  const lighthouse = await dots(page, 'darkroom', 'gallery.0');
  expect(apart(noise, lighthouse)).toBeGreaterThan(30);
  await clickThing(page, 'rosa');
  await spoken(page, 'darkroom.same');
  await clickThing(page, t().darkroom.newNoise);
  await spoken(page, 'darkroom.fresh');
  await shot(page, 'darkroom', 'darkroom-rosa');
  expect(apart(await dots(page, 'darkroom', 'gallery.1'), await dots(page, 'darkroom', 'gallery.2'))).toBeGreaterThan(5);
  await spoken(page, 'darkroom.rosa');
  await shot(page, 'darkroom', 'darkroom-learned');
  await clickThing(page, t().darkroom.order);
  await spoken(page, 'darkroom.theft');
  await shot(page, 'darkroom', 'darkroom-theft');
  await answer(page, 1);
  await answer(page, 2, 'four-quiz');
  await isDone(page, 'darkroom');
  expect(await doneRooms(page)).toEqual(['darkroom']);
  expect(await ready(page)).toEqual(['darkroom']);
  await spoken(page, 'studio.pip.propstore');
  await expect(goal(page)).toContainText(t().way.follow(t().propstore.name));
});

test('the prop store: always ten past ten, until it learns from other clocks', async ({ page }) => {
  await open(page, 4);
  await enter(page, 'propstore');
  const p = t().propstore;
  await clickThing(page, p.order);
  await spoken(page, 'propstore.ten');
  await shot(page, 'propstore', 'propstore-six');
  await clickThing(page, p.order);
  await spoken(page, 'propstore.find');
  await clickThing(page, 'clock 3', 7);
  await spoken(page, 'propstore.notThat');
  await clickThing(page, 'clock 15', 7);
  await spoken(page, 'propstore.why');
  await clickThing(page, p.feedButton);
  await spoken(page, 'propstore.fed');
  await clickThing(page, p.order);
  await spoken(page, 'propstore.six');
  await shot(page, 'propstore', 'propstore-right');
  await clickThing(page, p.signButton);
  await spoken(page, 'propstore.signs');
  await shot(page, 'propstore', 'propstore-signs');
  await answer(page, 3);
  await answer(page, 1);
  await isDone(page, 'propstore');
});

test('Pip gets eyes: a large picture shrinks, and a small part of it does not', async ({ page }) => {
  await open(page, 4);
  await enter(page, 'camera');
  await clickThing(page, t().camera.button);
  await spoken(page, 'camera.pip.blurry');
  await shot(page, 'camera', 'camera-small');
  const all = await dots(page, 'camera', 'sees');
  expect(all).toHaveLength(24 * 24 * 3);
  await spoken(page, 'camera.cut');
  await clickThing(page, 'part 5', 8);
  await spoken(page, 'camera.pip.other');
  await clickThing(page, 'part 7', 8);
  await spoken(page, 'camera.clue');
  await shot(page, 'camera', 'camera-clock');
  expect(apart(all, await dots(page, 'camera', 'sees'))).toBeGreaterThan(20);
  await clickThing(page, 'part 12', 8);
  await spoken(page, 'camera.pip.sign');
  await shot(page, 'camera', 'camera-sign');
  await answer(page, 1);
  await answer(page, 3);
  await isDone(page, 'camera');
});

for (const which of [0, 1] as const) {
  test(`the sound booth: tape ${which + 1} sounds like Rosa, and is not`, async ({ page }) => {
    await open(page, 4);
    await enter(page, 'booth');
    const b = t().booth;
    await clickThing(page, b.tapes[which]!);
    await spoken(page, which ? 'booth.tape.two' : 'booth.tape.one');
    await clickThing(page, b.tapes[1 - which]!);
    await spoken(page, 'booth.which');
    await clickThing(page, b.tapes[which]!);
    await spoken(page, which ? 'booth.notTwo' : 'booth.notOne');
    await spoken(page, 'booth.mixer');
    for (const who of which ? ['twister', 'theo', 'rosa'] as const : ['pip', 'rosa', 'theo'] as const) await clickThing(page, b.voices[who]);
    await spoken(page, 'booth.me');
    await spoken(page, 'booth.judge');
    await shot(page, 'booth', `booth-judge-${which}`);
    for (const [i, { fine }] of b.cases.entries()) {
      if (i === which) {
        await clickThing(page, fine ? b.wrong : b.fine);
        await spoken(page, fine ? 'booth.isFine' : 'booth.isWrong');
      }
      await page.waitForFunction((s) => window.room('booth').sheet.text.includes(s), b.cases[i]!.says);
      await clickThing(page, fine ? b.fine : b.wrong);
    }
    await spoken(page, 'booth.done');
    await answer(page, 3);
    await answer(page, 2);
    await isDone(page, 'booth');
  });
}

for (const sharp of [true, false]) {
  test(`the evidence room: ${sharp ? 'everything' : 'nothing'} is seen by looking, and then three questions help`, async ({ page }) => {
    await open(page, 4);
    await enter(page, 'evidence');
    const e = t().evidence;
    await clickThing(page, t().start);
    for (const [i, photo] of [false, true, true, false, true, false].entries()) {
      await page.waitForFunction((w) => window.room('evidence').head.text === w, e.of(i + 1, 6));
      if (i === 3 && sharp) await shot(page, 'evidence', 'evidence-look');
      await clickThing(page, photo === sharp ? e.photo : e.painted);
    }
    await spoken(page, sharp ? 'evidence.many' : 'evidence.few');
    expect(await page.evaluate(() => window.room('evidence').right)).toBe(sharp ? 6 : 0);
    await spoken(page, 'evidence.ask');
    for (const ask of ['place', 'who', 'other']) await clickThing(page, ask);
    await clickThing(page, e.real);
    await spoken(page, 'evidence.think');
    await shot(page, 'evidence', 'evidence-rosa');
    await clickThing(page, e.fake);
    await spoken(page, 'evidence.cat');
    for (const ask of ['who', 'place', 'other']) await clickThing(page, ask);
    await clickThing(page, e.real);
    await spoken(page, 'evidence.catTrue');
    await shot(page, 'evidence', 'evidence-cat');
    await answer(page, 2);
    await answer(page, 1);
    await isDone(page, 'evidence');
  });
}

test('the customs office: the seal survives a lot, but not everything', async ({ page }) => {
  await open(page, 4);
  await enter(page, 'seal');
  const s = t().seal;
  const measured = () => page.evaluate(() => window.room('seal').measured as number[]);
  await clickThing(page, s.on);
  await spoken(page, 'seal.changes');
  await shot(page, 'seal', 'seal-found');
  for (const how of ['shot', 'dark', 'cut', 'again'] as const) {
    await clickThing(page, how);
    await spoken(page, `seal.${how}`);
    await shot(page, 'seal', `seal-${how}`);
  }
  const first = await measured();
  for (const v of first.slice(0, 4)) expect(v).toBeGreaterThan(5);
  expect(first[4]).toBeLessThan(5);
  await spoken(page, 'seal.belt');
  await clickThing(page, s.unknown);
  await spoken(page, 'seal.isMade');
  await clickThing(page, s.made);
  await spoken(page, 'seal.cake');
  await clickThing(page, s.made);
  await spoken(page, 'seal.isOpen');
  await clickThing(page, s.unknown);
  await spoken(page, 'seal.tower');
  await clickThing(page, s.unknown);
  await spoken(page, 'seal.cat');
  await spoken(page, 'seal.paper');
  await clickThing(page, s.on);
  await spoken(page, 'seal.solved');
  await shot(page, 'seal', 'seal-paper');
  const all = await measured();
  expect(all[5]).toBeGreaterThan(5);
  expect(all[6]).toBeLessThan(5);
  expect(all[7]).toBeLessThan(5);
  expect(all[8]).toBeGreaterThan(5);
  // The same sum outside of the page.
  expect(strength(Uint8ClampedArray.from(await dots(page, 'seal', 'large')))).toBeGreaterThan(5);
  await answer(page, 1);
  await answer(page, 3);
  await isDone(page, 'seal');
});

for (const [did, word] of [['pay', 'soup'], ['ask', 'socks'], ['back', 'soup']] as const) {
  test(`the phone box: ${did}, and the secret word is ${word}`, async ({ page }) => {
    await open(page, 4);
    await enter(page, 'call');
    const c = t().call;
    await clickThing(page, 'phone');
    await spoken(page, 'call.caller.help');
    if (did === 'pay') await shot(page, 'call', 'call-first');
    await clickThing(page, did);
    await spoken(page, 'call.pip.here');
    await spoken(page, { pay: 'call.paid', ask: 'call.asked', back: 'call.back' }[did]);
    await spoken(page, 'call.signs');
    await clickThing(page, 'you');
    await spoken(page, 'call.noSign');
    if (did === 'ask') await shot(page, 'call', 'call-signs');
    for (const w of ['money', 'secret', 'hurry']) await clickThing(page, w);
    await spoken(page, 'call.pip.secret');
    await clickThing(page, 'birthday');
    await spoken(page, 'call.guessable');
    await clickThing(page, word);
    await spoken(page, 'call.agreed');
    await clickThing(page, 'phone');
    await spoken(page, 'call.caller.again');
    if (did === 'pay') {
      await clickThing(page, c.believe);
      await spoken(page, 'call.askFirst');
    }
    await clickThing(page, c.askWord);
    await spoken(page, 'call.caller.wrong');
    await clickThing(page, c.hang);
    await spoken(page, 'call.hungUp');
    await clickThing(page, 'phone');
    await spoken(page, 'call.caller.late');
    await clickThing(page, c.askWord);
    await spoken(page, `call.caller.${word}`);
    if (did === 'ask') await shot(page, 'call', 'call-real');
    await clickThing(page, c.believe);
    await spoken(page, 'call.done');
    await answer(page, 1);
    await answer(page, 2);
    await isDone(page, 'call');
    expect(await page.evaluate(() => window.room('call').life.secret)).toBe(word);
  });
}

const SEVEN = ['darkroom', 'propstore', 'camera', 'booth', 'evidence', 'seal', 'call'];
const TRICKS = [['lantern', 'copycat.seal'], ['source', 'copycat.source'], ['back', 'copycat.back'], ['word', 'copycat.word']] as const;
/** Waits until nothing moves any more, and clicks the one that is wanted, or another one. */
async function catchIt(page: Page, right: boolean): Promise<void> {
  await page.waitForFunction(() => window.room('copycat').click !== null, null, { timeout: 40_000 });
  const name = await page.evaluate((right) => window.room('copycat').suspects.find((s: { wanted: boolean }) => s.wanted === right).thing.name as string, right);
  await clickThing(page, name, 6);
}

test('the Copycat: four tricks and four tools, and then Rosa shows real pictures', async ({ page }) => {
  test.setTimeout(150_000);
  await open(page, 4, SEVEN);
  await enter(page, 'copycat');
  await shot(page, 'copycat', 'copycat-hello');
  await clickThing(page, t().start);
  for (const [n, [tool, line]] of TRICKS.entries()) {
    await spoken(page, (['copycat.copycat.pictures', 'copycat.copycat.news', 'copycat.copycat.call', 'copycat.copycat.pip'] as const)[n]!);
    if (n === 0) {
      await clickThing(page, 'word');
      await spoken(page, 'copycat.hint.picture');
    }
    await clickThing(page, tool);
    await spoken(page, line);
    await page.waitForTimeout(250);
    await shot(page, 'copycat', `copycat-tool-${n}`);
    if (n === 1) {
      await catchIt(page, false);
      await spoken(page, 'copycat.miss');
    }
    await catchIt(page, true);
  }
  await spoken(page, 'copycat.copycat.why');
  await isDone(page, 'copycat');
  expect(await page.evaluate(() => window.room('copycat').fooled)).toBe(1);
  await shot(page, 'copycat', 'copycat-done');
  await expect(goal(page)).toContainText(t().way.premiere);
  const train = () => page.evaluate(() => [...window.learnai.things].find((x) => x.name === 'train').hint());
  expect(await train()).toBeNull();
  await page.evaluate(() => window.learnai.player.put(30, 15, 56, Math.PI, 0.15));
  await spoken(page, 'copycat.rosa.hello');
  await page.waitForTimeout(500);
  await page.screenshot({ path: 'test-results/four-finale-rosa.png' });
  await spoken(page, 'copycat.copycat.job');
  await page.waitForTimeout(300);
  await page.screenshot({ path: 'test-results/four-finale-job.png' });
  await spoken(page, 'copycat.next');
  await expect.poll(train, { timeout: 20_000 }).not.toBeNull();
  await expect(goal(page)).toContainText(t().way.train);
});

test('whoever plays the Copycat first sees the film only after everything else', async ({ page }) => {
  await open(page, 4, [...SEVEN.slice(0, 6), 'copycat']);
  await enter(page, 'call');
  await page.evaluate(() => window.learnai.finish(window.room('call')));
  await spoken(page, 'studio.solved');
  await expect(goal(page)).toContainText(t().way.premiere);
  expect(await ready(page)).toHaveLength(8);
});
