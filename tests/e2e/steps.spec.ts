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
    return { bridge: on(63, 26, 48.5), stage: on(211.5, 26, 48.5), street: on(302, 15, 48.5), arena: on(515, 15, 48.5), meadow: on(525, 15, 34.5), lastBridge: on(498, 15, 48.5) };
  });
  expect(grounds).toEqual({ bridge: 'wood', stage: 'stone', street: 'path', arena: 'stone', meadow: 'grass', lastBridge: 'wood' });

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
