/** The scenery around the lessons: it must never be in the way. */
import { enter, expect, open, test } from './helpers.ts';

/** Rooms that have been furnished so far, with what the player has to read there. */
const SCREENS: Record<string, [number, number, number][]> = { feed: [[89.8, 32, 48.5], [89.8, 29.8, 48.5], [89.8, 33, 55.8]] };

test('no furniture and no robot hides a task', async ({ page }) => {
  await open(page);
  await page.locator('button.main').click();
  const hidden = await page.evaluate((screens) => {
    const g = window.learnai;
    const at = (x: number, y: number, z: number) => g.player.at.clone().set(x, y, z);
    const ray = new g.tools.Raycaster();
    const scenery = g.stage.scene.children.filter((o: { isInstancedMesh?: boolean }) => o.isInstancedMesh);
    g.stage.scene.updateMatrixWorld(true);
    const found: string[] = [];
    let looked = 0;
    for (const [id, more] of Object.entries(screens)) {
      const room = window.room(id);
      const s = room.spawn;
      const aims = more.map(([x, y, z], i) => ({ name: `screen ${i + 1}`, to: at(x, y, z), from: [[s.x, s.z], [82, 44], [82, 53], [86, 48.5]] }));
      for (const t of Object.values({ ...room.buttons, ...[...g.things] }).map((b) => (b as { thing?: unknown }).thing ?? b) as { name: string; box: { min: { x: number }; max: { x: number }; getCenter: (v: unknown) => { x: number; y: number; z: number } } }[]) {
        if (t.box.max.x < room.from || t.box.min.x > room.to) continue;
        const c = t.box.getCenter(at(0, 0, 0));
        aims.push({ name: t.name, to: at(c.x, c.y, c.z), from: [[c.x - 4, c.z], [c.x - 4, c.z - 2], [c.x - 4, c.z + 2], [c.x - 6, c.z]] });
      }
      // Everywhere a robot can be on its way, as a pillar.
      const robots = room.robots.jobs.flatMap((j: { way: { x: number; z: number }[] }) => j.way.flatMap((a, i) => {
        const b = j.way[(i + 1) % j.way.length]!;
        const n = Math.ceil(Math.hypot(b.x - a.x, b.z - a.z) / 0.4) || 1;
        return Array.from({ length: n }, (_, k) => [a.x + ((b.x - a.x) * k) / n, a.z + ((b.z - a.z) * k) / n]);
      })) as [number, number][];
      for (const { name, to, from } of aims) for (const [x, z] of from as [number, number][]) {
        looked++;
        const eye = at(x, s.y + 1.6, z);
        const dir = to.clone().sub(eye);
        const far = dir.length();
        ray.set(eye, dir.normalize());
        ray.near = 0.1;
        ray.far = far - 0.9;
        const hit = ray.intersectObjects(scenery, false)[0];
        if (hit) found.push(`${name} from ${x},${z}: furniture at ${hit.point.x.toFixed(1)},${hit.point.y.toFixed(1)},${hit.point.z.toFixed(1)}`);
        for (const [rx, rz] of robots) {
          const k = Math.min(1, Math.max(0, ((rx - x) * (to.x - x) + (rz - z) * (to.z - z)) / ((to.x - x) ** 2 + (to.z - z) ** 2 || 1)));
          if (Math.hypot(x + (to.x - x) * k - rx, z + (to.z - z) * k - rz) < 0.7) found.push(`${name} from ${x},${z}: robot at ${rx.toFixed(1)},${rz.toFixed(1)}`);
        }
      }
    }
    return { found, looked };
  }, SCREENS);
  expect(hidden.found).toEqual([]);
  expect(hidden.looked).toBeGreaterThan(40);
});

test('robots stay on the floor and out of walls', async ({ page }) => {
  await open(page);
  const wrong = await page.evaluate((ids) => ids.flatMap((id) => {
    const room = window.room(id);
    const { grid } = window.learnai;
    const y = room.spawn.y;
    return room.robots.jobs.flatMap((j: { sits?: boolean; way: { x: number; y?: number; z: number }[] }, n: number) => j.sits ? [] : j.way.flatMap((a, i) => {
      const b = j.way[(i + 1) % j.way.length]!;
      return Array.from({ length: 20 }, (_, k) => [a.x + ((b.x - a.x) * k) / 20, a.z + ((b.z - a.z) * k) / 20] as const)
        .filter(([x, z]) => grid.solid(Math.floor(x), y, Math.floor(z)) || !grid.solid(Math.floor(x), y - 1, Math.floor(z)))
        .map(([x, z]) => `${id} robot ${n}: ${x.toFixed(1)},${z.toFixed(1)}`);
    }));
  }), Object.keys(SCREENS));
  expect(wrong).toEqual([]);
});

test('nobody can climb out over the furniture', async ({ page }) => {
  await open(page);
  const out = await page.evaluate(() => {
    const g = window.learnai;
    const { grid } = g;
    const free = (x: number, y: number, z: number) => !grid.solid(x, y, z) && !grid.solid(x, y + 1, z);
    const found: string[] = [];
    const sizes: number[] = [];
    // All bridges open, as at the end of the game.
    for (const r of g.rooms) r.openWay(true);
    for (const room of g.rooms) {
      const start = [Math.floor(room.spawn.x), room.spawn.y, Math.floor(room.spawn.z)];
      const seen = new Set([start.join()]);
      const queue = [start] as [number, number, number][];
      for (const [x, y, z] of queue) for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) for (const up of [0, 1]) {
        // Walk, or jump onto something one block high, then fall down as far as it goes.
        const [i, k] = [x + a, z + b];
        if (!free(i, y + up, k) || (up && grid.solid(x, y + 2, z))) continue;
        let j = y + up;
        while (j > 0 && !grid.solid(i, j - 1, k)) j--;
        if (j < 13) found.push(`${room.id}: falls at ${i},${k} from ${y}`);
        const key = [i, j, k].join();
        if (j >= 13 && !seen.has(key)) {
          seen.add(key);
          queue.push([i, j, k]);
        }
      }
      sizes.push(seen.size);
    }
    return { found: found.slice(0, 10), least: Math.min(...sizes) };
  });
  expect(out.found).toEqual([]);
  expect(out.least).toBeGreaterThan(2000);
});

test('robots go about their work and wave when somebody comes close', async ({ page }) => {
  await open(page);
  await enter(page, 'Feed it');
  const places = () => page.evaluate(() => window.room('feed').robots.workers.map((w: { at: { x: number; y: number; z: number } }) => ({ ...w.at })));
  const before = await places();
  await page.waitForTimeout(6000);
  const after = await places();
  const moved = before.map((p: { x: number; y: number; z: number }, i: number) => Math.hypot(p.x - after[i].x, p.y - after[i].y, p.z - after[i].z) > 0.3);
  // Two of them sit or stand at a desk.
  expect(moved.filter(Boolean)).toHaveLength(3);
  await page.evaluate(() => window.learnai.player.put(73.5, 26, 42, 0.35, -0.1));
  await expect.poll(() => page.evaluate(() => window.room('feed').robots.workers[3].greeting), { timeout: 20_000 }).toBeGreaterThan(1);
  await page.waitForTimeout(600);
  await page.screenshot({ path: 'test-results/wave.png' });
});

test('gears, words and robots stand still for people who want less movement', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await open(page);
  await enter(page, 'Feed it');
  const all = () => page.evaluate(() => {
    const g = window.learnai;
    const moving = g.stage.scene.children.filter((o: { isInstancedMesh?: boolean }) => o.isInstancedMesh).map((o: { instanceMatrix: { array: Float32Array } }) => [...o.instanceMatrix.array].reduce((a, b) => a + b, 0));
    return [...moving, ...window.room('feed').robots.workers.map((w: { at: { x: number; z: number } }) => w.at.x + w.at.z)];
  });
  const before = await all();
  await page.waitForTimeout(1500);
  expect(await all()).toEqual(before);
});
