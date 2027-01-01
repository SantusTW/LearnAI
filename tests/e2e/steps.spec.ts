import { enter, expect, open, test } from './helpers.ts';

test('footsteps fit the ground, and really play', async ({ page }) => {
  await open(page);
  await enter(page, 'Next word');
  await page.waitForFunction(() => window.learnai.sound.steps !== null);
  const grounds = await page.evaluate(async () => {
    const g = window.learnai;
    for (const r of g.rooms) if (r.openWay) r.openWay(true);
    const on = (x: number, y: number, z: number) => {
      g.player.put(x, y, z, 0);
      return g.ground();
    };
    const soft = (x: number, y: number, z: number) => on(x, y, z) + (g.soft ? ', soft' : '');
    return { bridge: on(63, 26, 48.5), stage: on(211.5, 26, 48.5), street: on(302, 15, 48.5), arena: on(515, 15, 48.5), lastBridge: on(498, 15, 48.5),
      meadow: on(116.5, window.room('hill').ground(116.5, 56.5), 56.5), keyboard: on(8, 26, 41), printShop: on(36, 26, 40), library: on(72, 26, 55), factory: on(168, 26, 38), theatre: on(318, 15, 38), redCarpet: soft(317, 15, 48.5), store: on(362, 15, 36), laboratory: on(404, 15, 36), workshop: on(450, 15, 36), seats: on(507, 15, 38) };
  });
  expect(grounds).toEqual({ bridge: 'wood', stage: 'stone', street: 'path', arena: 'stone', lastBridge: 'wood',
    meadow: 'grass', keyboard: 'stone', printShop: 'stone', library: 'wood', factory: 'stone', theatre: 'wood', redCarpet: 'wood, soft', store: 'stone', laboratory: 'stone', workshop: 'wood', seats: 'wood' });

  // Walk 14 meters over the last bridge and count. A step is about two meters long.
  const heard = await page.evaluate(async () => {
    const g = window.learnai;
    const list: string[] = [];
    const step = g.sound.step.bind(g.sound);
    g.sound.step = (ground: string, ...rest: number[]) => {
      list.push(ground);
      step(ground, ...rest);
    };
    g.player.put(490, 15, 48.5, -Math.PI / 2);
    g.keys.add('KeyW');
    while (g.player.at.x < 504) await new Promise((r) => requestAnimationFrame(r));
    g.keys.delete('KeyW');
    return list;
  });
  expect(heard.length).toBeGreaterThanOrEqual(6);
  expect(heard.length).toBeLessThanOrEqual(7);
  expect(heard[0]).toBe('path');
  expect(heard.slice(2, 5)).toEqual(['wood', 'wood', 'wood']);
});
