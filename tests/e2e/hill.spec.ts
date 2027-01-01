import type { Page } from '@playwright/test';
import { answer, clickThing, doneRooms, enter, expect, goal, isDone, look, open, spoken, test } from './helpers.ts';

const HOLES = { best: [138.4, 64.6], first: [121.6, 41.7], second: [119.3, 68.6] } as const;

/** Hold W and always turn to where the ground next to you is lowest, as a player in the fog does, until a hole is found. */
const downhill = (page: Page, from?: readonly [number, number]) => page.evaluate(async (from) => {
  const g = window.learnai;
  const room = window.room('hill');
  const height = (x: number, z: number) => {
    let y = 40;
    while (y > 0 && !g.grid.solid(Math.floor(x), y - 1, Math.floor(z))) y--;
    return y === 0 ? 99 : y;
  };
  if (from) g.player.put(from[0], height(...from), from[1], 0);
  else g.player.put(...(['x', 'y', 'z', 'yaw', 'pitch'].map((k) => room.spawn[k])));
  g.keys.add('KeyW');
  const trapped = room.traps.size;
  let seconds = 0;
  let last = performance.now();
  while (room.searching && room.traps.size === trapped && seconds < 25) {
    const { x, z } = g.player.at;
    let [best, low] = [g.player.yaw, Infinity];
    for (let a = 0; a < 16; a++) {
      const yaw = (a * Math.PI) / 8;
      let sum = 0;
      for (const d of [1.5, 3, 4.5]) sum += height(x - Math.sin(yaw) * d, z - Math.cos(yaw) * d);
      if (sum < low) [best, low] = [yaw, sum];
    }
    g.player.yaw = best;
    await new Promise((r) => requestAnimationFrame(r));
    seconds += (performance.now() - last) / 1000;
    last = performance.now();
  }
  g.keys.delete('KeyW');
  return { seconds, x: g.player.at.x, z: g.player.at.z };
}, from);

/** Straight towards a place, jumping all the time, as a player climbs. */
const climb = (page: Page, to: readonly [number, number], near = 2) => page.evaluate(async ([to, near]) => {
  const g = window.learnai;
  g.keys.add('KeyW').add('Space');
  const end = performance.now() + 20_000;
  let far = Infinity;
  while (far > near && performance.now() < end) {
    const [dx, dz] = [to[0] - g.player.at.x, to[1] - g.player.at.z];
    far = Math.hypot(dx, dz);
    g.player.yaw = Math.atan2(dx, dz) + Math.PI;
    await new Promise((r) => requestAnimationFrame(r));
  }
  g.keys.clear();
  return far;
}, [to, near] as const);
const robotFrom = (page: Page, [x, z]: readonly [number, number]) => page.evaluate(([x, z]) => {
  const { position } = window.room('hill').robot;
  return Math.hypot(position.x - x, position.z - z);
}, [x, z] as const);

test('the whole lesson: wrong holes in the fog, a robot that gets stuck, and how it gets out', async ({ page }) => {
  test.setTimeout(120_000);
  await open(page);
  // Seen from other rooms, nothing gives the holes away.
  expect(await page.evaluate(() => [window.room('hill').pointer, ...window.room('hill').labels.map(([, s]: [unknown, { visible: boolean }]) => s)].map((s) => s.visible))).toEqual([false, false, false, false]);
  await enter(page, 'Foggy hill');
  await expect(page.locator('.meter')).toBeVisible();
  // From the bridge there is only mist where the holes should be.
  await look(page, 'hill-bridge', [101, 26, 48.5], [130, 22, 55]);
  await look(page, 'hill-arrive', [113, 26, 48.5], [134, 20, 60]);
  await page.waitForTimeout(2500);
  await page.screenshot({ path: 'test-results/hill-fog.png' });
  // The knobs turn while the player walks, but nobody knows yet where the best place is.
  const knob = () => page.locator('.meter .knobs g').first().getAttribute('transform');
  await expect(page.locator('.meter .knobs svg')).toHaveCount(2);
  await expect(page.locator('.meter .knobs .best').first()).toHaveAttribute('d', '');
  const before = await knob();
  await page.evaluate(() => window.learnai.player.put(127, 25, 52.5, 0));
  await expect.poll(knob).not.toBe(before);

  // Whoever only follows the ground from the entrance lands in a wrong hole.
  const trap = await downhill(page);
  expect(trap.seconds).toBeLessThan(20);
  await spoken(page, 'hill.hole');
  await expect(goal(page)).toContainText('find a deeper hole');
  await page.screenshot({ path: 'test-results/hill-trapped.png' });
  const inFirst = Math.hypot(trap.x - HOLES.first[0], trap.z - HOLES.first[1]) < 4;
  // Climbing out works from both wrong holes, and the second one is a trap, too.
  const other = inFirst ? HOLES.second : HOLES.first;
  expect(await climb(page, other)).toBeLessThan(2.1);
  await spoken(page, 'hill.hole2');
  expect(await page.evaluate(() => [window.room('hill').searching, window.room('hill').traps.size])).toEqual([true, 2]);
  // Over the edge towards the best hole. From there, the ground leads down to it.
  await climb(page, HOLES.best, 11);
  const found = await downhill(page, [130.5, 58.5]);
  expect(found.seconds).toBeLessThan(20);
  await spoken(page, 'hill.found');
  await expect(goal(page)).toContainText('How far should it turn its knobs');
  // Out of the best hole, and up the stairs of the tower.
  for (const to of [[151.5, 54.5], [151.5, 46], [148.5, 42.5]] as const) expect(await climb(page, to, 1)).toBeLessThan(1.1);
  expect(await page.evaluate(() => window.learnai.player.at.y)).toBeGreaterThan(31.9);
  await look(page, 'hill-tower', [147.3, 32, 43], [128, 16, 55]);
  await look(page, 'hill-below', [141, 15, 62], [150, 27, 48]);

  // The new button only comes when the robot has been stuck.
  const fading = () => page.evaluate(() => [...window.learnai.things].some((t) => t.name === 'First far, then less'));
  for (const [button, line, rests] of [['Very far', 'hill.giant', null], ['A tiny bit', 'hill.tiny', null], ['A good bit', 'hill.good', HOLES.first], ['First far, then less', 'hill.fading', HOLES.best]] as const) {
    expect(await fading()).toBe(rests === HOLES.best);
    await clickThing(page, button, 3);
    await expect(goal(page)).toContainText('Watch the robot on the hill');
    await expect(page.locator('.meter .knobs .best').first()).toHaveAttribute('d', /^M/);
    await spoken(page, line);
    await look(page, `hill-${line.slice(5)}`, [147.3, 32, 43], [128, 16, 55]);
    for (const hole of Object.values(HOLES)) {
      const far = await robotFrom(page, hole);
      if (hole === rests) expect(far).toBeLessThan(1);
      else expect(far).toBeGreaterThan(2.5);
    }
  }
  await answer(page, 1);
  expect(await doneRooms(page)).toEqual([]);
  await answer(page, 2);
  await isDone(page, 'hill');

  // Over the edge to the next bridge, on foot.
  await page.waitForFunction(() => window.learnai.grid.solid(160, 25, 48));
  expect(await climb(page, [152, 48.5])).toBeLessThan(2.1);
  expect(await climb(page, [161.5, 48.5], 1)).toBeLessThan(1.1);
  expect(await page.evaluate(() => window.learnai.player.at.y)).toBeGreaterThan(24);
  await expect(page.locator('.goal h2')).toHaveText('The chopper');
});

test('nobody can jump off the tower and leave the island', async ({ page }) => {
  await open(page);
  await enter(page, 'Foggy hill');
  const places = await page.evaluate(async () => {
    const g = window.learnai;
    g.goTo(window.room('hill'));
    const out: [number, number, number][] = [];
    for (const [x, z] of [[153.5, 44.5], [152.5, 42.5], [147, 37], [144, 36.5], [151.5, 46.5]] as const) for (let a = 0; a < 8; a++) {
      g.player.put(x, 32, z, (a * Math.PI) / 4);
      // Running and jumping for four seconds of game time.
      for (let i = 0; i < 240; i++) g.player.update(1 / 60, { forward: 1, right: 0, jump: true, run: true });
      const { at } = g.player;
      out.push([at.x, at.y, at.z]);
    }
    return out;
  });
  for (const [x, y, z] of places) {
    expect(x).toBeGreaterThan(104);
    expect(x).toBeLessThan(156.5);
    expect(z).toBeGreaterThan(26);
    expect(z).toBeLessThan(83);
    expect(y).toBeGreaterThan(12);
  }
});

test('help comes for everybody who searches for long', async ({ page }) => {
  await open(page);
  await enter(page, 'Foggy hill');
  await page.waitForFunction(() => window.room('hill').searching && window.learnai.stage.misty > 0.97);
  await page.evaluate(() => (window.room('hill').searched = 31));
  await spoken(page, 'hill.hint');
  await page.evaluate(() => (window.room('hill').searched = 76));
  await spoken(page, 'hill.where');
  await page.evaluate(() => (window.room('hill').searched = 125));
  await page.waitForFunction(() => window.learnai.stage.misty < 0.72);
  await look(page, 'hill-thinner', [127, 25, 54], [138, 15, 64]);
});
