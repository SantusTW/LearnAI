/** The scenery around the lessons: it must never be in the way. */
import { enter, expect, open, test, text } from './helpers.ts';

type Spot = [number, number, number];
/** What the player has to read or to watch in every room, next to everything that can be clicked. */
const SCREENS: Record<string, Spot[]> = {
  welcome: [[14.9, 30.2, 43], [14.9, 27.9, 43], [18, 26.2, 48.5]],
  nextWord: [[54.9, 33.8, 42], [54.9, 33.8, 48.5], [54.9, 33.8, 55], [54.9, 36, 48.5]],
  feed: [[89.8, 32, 48.5], [89.8, 29.8, 48.5], [89.8, 33, 55.8]],
  hill: [[127, 24, 48.5], [134, 24, 40], [134, 24, 57]],
  chopper: [[184.9, 35.5, 48.5], [184.9, 31, 41], [184.9, 31, 48.5], [184.9, 31, 56]],
  city: [[206, 27.9, 55.5]],
  spots: [[337.8, 20, 42], [337.8, 20, 48.5], [337.8, 20, 55], [327.5, 17, 42], [327.5, 17, 55]],
  shelf: [[380.9, 20.3, 48.5], [378, 17.5, 41], [378, 17.5, 48.5], [378, 17.5, 56], [371, 16, 36], [371, 16, 61], [368, 16, 33.5], [368, 16, 63.5]],
  trust: [[420.6, 18.3, 40.9], [420.6, 18.3, 48.5], [420.6, 18.3, 56.1]],
  build: [[470.8, 27.5, 48.5], [470.8, 19.5, 39.5], [470.8, 19.5, 48.5], [470.8, 19.5, 57.5], [459, 16.5, 38], [459, 16.5, 56.7], [465, 16.5, 42], [465, 16.5, 55]],
  boss: [[533.5, 30.4, 48.5], [533.5, 19.5, 41], [533.5, 19.5, 48.5], [533.5, 19.5, 56], [518.5, 16.5, 43.5], [518.5, 16.5, 53.5], [527.8, 19.5, 43], [527.8, 19.5, 54], [521.3, 17, 38.5]],
};
const ROOMS = Object.keys(SCREENS);

test('no furniture and no robot hides a task', async ({ page }) => {
  await open(page);
  await page.locator('button.main').click();
  const hidden = await page.evaluate((screens) => {
    const g = window.learnai;
    const at = (x: number, y: number, z: number) => g.player.at.clone().set(x, y, z);
    const ray = new g.tools.Raycaster();
    const scenery = [...g.stage.scene.children, ...g.land.children].filter((o: { isInstancedMesh?: boolean; name: string }) => o.isInstancedMesh || o.name === 'decor');
    g.stage.scene.updateMatrixWorld(true);
    const found: string[] = [];
    const looked: Record<string, number> = {};
    type Box = { min: { x: number; y: number; z: number }; max: { x: number; y: number; z: number } };
    type Aim = { name: string; to: [number, number, number]; from: [number, number][]; any?: boolean };
    for (const [id, more] of Object.entries(screens)) {
      const room = window.room(id);
      const s = room.spawn;
      looked[id] = 0;
      const before = (x: number, z: number): [number, number][] => [[x - 3.5, z], [x - 4, z - 1.5], [x - 4, z + 1.5], [x - 6, z]];
      const aims: Aim[] = more.map((to, i) => ({ name: `screen ${i + 1}`, to, from: [[s.x, s.z], ...before(to[0], to[2])] }));
      // Everything that can be clicked, and the buttons that only come later.
      const buttons = Object.values(room).flatMap((v) => (v && typeof v === 'object' ? [v, ...Object.values(v)] : [])).map((v) => (v as { thing?: unknown } | null)?.thing).filter((v) => (v as { box?: unknown } | undefined)?.box);
      for (const { name, box: { min, max } } of new Set([...buttons, ...g.things]) as Set<{ name: string; box: Box }>) {
        if (max.x < room.from || min.x > room.to) continue;
        const [x, y, z] = [(min.x + max.x) / 2, (min.y + max.y) / 2, (min.z + max.z) / 2];
        // A house may stand with its back to the street: then it has to be seen from one side at least.
        const house = id === 'city' && max.y < 20;
        aims.push({ name, to: [x, y, z], from: house ? [[x - 2, z], [x + 2, z], [x, z - 2], [x, z + 2]] : before(min.x, z), any: house });
      }
      // Everywhere a robot can be on its way, as a pillar.
      const robots = room.crew.jobs.flatMap((j: { way: { x: number; z: number }[] }) => j.way.flatMap((a, i) => {
        const b = j.way[(i + 1) % j.way.length]!;
        const n = Math.ceil(Math.hypot(b.x - a.x, b.z - a.z) / 0.4) || 1;
        return Array.from({ length: n }, (_, k) => [a.x + ((b.x - a.x) * k) / n, a.z + ((b.z - a.z) * k) / n]);
      })) as [number, number][];
      for (const { name, to: [tx, ty, tz], from, any } of aims) {
        const problems: string[] = [];
        let places = 0;
        for (const [x, z] of from) {
          // Only places where somebody can stand.
          const [bx, bz] = [Math.floor(x), Math.floor(z)];
          let y = Math.min(s.y, Math.floor(ty) + 2);
          while (y > 5 && !g.grid.solid(bx, y - 1, bz)) y--;
          if (y <= 5 || g.grid.solid(bx, y, bz) || g.grid.solid(bx, y + 1, bz)) continue;
          places++;
          looked[id]!++;
          const eye = at(x, y + 1.6, z);
          const dir = at(tx, ty, tz).sub(eye);
          const far = dir.length();
          ray.set(eye, dir.normalize());
          ray.near = 0.1;
          ray.far = far - 0.9;
          const hit = ray.intersectObjects(scenery, true)[0];
          if (hit) problems.push(`${id} ${name} from ${x.toFixed(1)},${z.toFixed(1)}: furniture at ${hit.point.x.toFixed(1)},${hit.point.y.toFixed(1)},${hit.point.z.toFixed(1)}`);
          for (const [rx, rz] of robots) {
            const k = Math.min(1, Math.max(0, ((rx - x) * (tx - x) + (rz - z) * (tz - z)) / ((tx - x) ** 2 + (tz - z) ** 2 || 1)));
            if (Math.hypot(x + (tx - x) * k - rx, z + (tz - z) * k - rz) < 0.7) problems.push(`${id} ${name} from ${x.toFixed(1)},${z.toFixed(1)}: robot at ${rx.toFixed(1)},${rz.toFixed(1)}`);
          }
        }
        if (places === 0) found.push(`${id} ${name}: nobody can stand in front of it`);
        else if (!any) found.push(...problems);
        else if (new Set(problems.map((p) => p.split(':')[0])).size === places) found.push(`${id} ${name}: hidden from all sides`);
      }
    }
    return { found, looked };
  }, SCREENS);
  expect(hidden.found).toEqual([]);
  for (const id of ROOMS) expect(hidden.looked[id], id).toBeGreaterThan(8);
});

test('robots stay on the floor, out of walls and out of the furniture', async ({ page }) => {
  await open(page);
  const wrong = await page.evaluate((ids) => {
    const g = window.learnai;
    const ray = new g.tools.Raycaster();
    g.stage.scene.updateMatrixWorld(true);
    const decor = [...g.stage.scene.children, ...g.land.children].filter((o: { isInstancedMesh?: boolean; name: string }) => o.isInstancedMesh || o.name === 'decor');
    return ids.flatMap((id) => {
      const { crew } = window.room(id);
      return crew.jobs.flatMap((j: { sits?: boolean; way: { x: number; y?: number; z: number }[] }, n: number) => j.sits ? [] : j.way.flatMap((a, i) => {
        const b = j.way[(i + 1) % j.way.length]!;
        // Not on the ladder.
        if ((a.y ?? 0) > 0 || (b.y ?? 0) > 0) return [];
        const y = crew.floor + (a.y ?? 0);
        const bad = Array.from({ length: 20 }, (_, k) => [a.x + ((b.x - a.x) * k) / 20, a.z + ((b.z - a.z) * k) / 20] as const)
          .filter(([x, z]) => g.grid.solid(Math.floor(x), Math.floor(y + 0.01), Math.floor(z)) || !g.grid.solid(Math.floor(x), Math.ceil(y) - 1, Math.floor(z)))
          .map(([x, z]) => `${id} robot ${n}: ${x.toFixed(1)},${z.toFixed(1)}`);
        for (const up of [0.35, 1.1]) {
          const eye = g.player.at.clone().set(a.x, y + up, a.z);
          const dir = eye.clone().set(b.x - a.x, 0, b.z - a.z);
          const far = dir.length();
          if (far < 0.1) continue;
          ray.set(eye, dir.normalize());
          ray.near = 0;
          ray.far = far;
          const hit = ray.intersectObjects(decor, true)[0];
          if (hit) bad.push(`${id} robot ${n} walks through something at ${hit.point.x.toFixed(1)},${hit.point.y.toFixed(1)},${hit.point.z.toFixed(1)}`);
        }
        return bad;
      }));
    });
  }, ROOMS);
  expect(wrong).toEqual([]);
});

test('every place is alive', async ({ page }) => {
  await open(page);
  await page.locator('button.main').click();
  const still = await page.evaluate(async (ids) => {
    const g = window.learnai;
    const found: string[] = [];
    for (const id of ids) {
      const room = window.room(id);
      g.goTo(room);
      g.guide.hush();
      await new Promise((ok) => setTimeout(ok, 120));
      const all = () => room.crew.workers.map((w: { at: { x: number; y: number; z: number } }) => [w.at.x, w.at.y, w.at.z]);
      const before = all();
      // Twelve seconds, without waiting for them.
      for (let i = 0; i < 240; i++) for (const f of g.everyFrame) f(0.05);
      const after = all();
      const moved = before.filter((p: number[], i: number) => Math.hypot(...p.map((v, k) => v - after[i][k])) > 0.3).length;
      const walk = room.crew.jobs.filter((j: { way: unknown[] }) => j.way.length > 1).length;
      // The arena belongs to the player and the machine.
      if ((before.length === 0) !== (id === 'boss') || (walk > 0 && moved === 0)) found.push(`${id}: ${before.length} robots, ${moved} of ${walk} moved`);
      if (id !== 'boss' && room.crew.facts.length < 3) found.push(`${id}: the robots have only ${room.crew.facts.length} facts`);
      if (!g.sound.small[room.around]?.length) found.push(`${id}: no sounds`);
    }
    return found;
  }, ROOMS);
  expect(still).toEqual([]);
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
      // The wagon of the train is small.
      if (!room.id.startsWith('ride')) sizes.push(seen.size);
    }
    return { found: found.slice(0, 10), least: Math.min(...sizes) };
  });
  expect(out.found).toEqual([]);
  expect(out.least).toBeGreaterThan(2000);
});

test('robots go about their work and wave when somebody comes close', async ({ page }) => {
  await open(page);
  await enter(page, 'feed');
  const places = () => page.evaluate(() => window.room('feed').crew.workers.map((w: { at: { x: number; y: number; z: number } }) => ({ ...w.at })));
  const before = await places();
  await page.waitForTimeout(6000);
  const after = await places();
  const moved = before.map((p: { x: number; y: number; z: number }, i: number) => Math.hypot(p.x - after[i].x, p.y - after[i].y, p.z - after[i].z) > 0.3);
  // Two of them sit or stand at a desk.
  expect(moved.filter(Boolean)).toHaveLength(3);
  // Whoever has nothing to tell still waves.
  await page.evaluate(() => { window.room('feed').crew.hushed = () => true; });
  await page.evaluate(() => window.learnai.player.put(73.5, 26, 42, 0.35, -0.1));
  await expect.poll(() => page.evaluate(() => window.room('feed').crew.workers[3].greeting), { timeout: 20_000 }).toBeGreaterThan(1);
  await page.waitForTimeout(600);
  await page.screenshot({ path: 'test-results/wave.png' });
});

test('gears, words and robots stand still for people who want less movement', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await open(page);
  await enter(page, 'feed');
  const all = () => page.evaluate(() => {
    const g = window.learnai;
    const moving = [...g.stage.scene.children, ...g.land.children].filter((o: { isInstancedMesh?: boolean }) => o.isInstancedMesh).map((o: { instanceMatrix: { array: Float32Array } }) => [...o.instanceMatrix.array].reduce((a, b) => a + b, 0));
    return [...moving, ...window.room('feed').crew.workers.map((w: { at: { x: number; z: number } }) => w.at.x + w.at.z)];
  });
  const before = await all();
  await page.waitForTimeout(1500);
  expect(await all()).toEqual(before);
});

test('a robot tells a fact when somebody stops next to it, and makes room for the lesson', async ({ page }) => {
  await open(page);
  // Only one robot lives here.
  await enter(page, 'hill');
  const state = () => page.evaluate(() => {
    const { crew } = window.room('hill');
    const { guide } = window.learnai;
    return { left: crew.facts.length, telling: crew.workers.filter((w: { telling: number | null }) => w.telling !== null).length, said: (guide.said.get('hill') ?? []).filter((id: string) => id.includes('.bot.')), who: guide.speaker };
  });
  /** Right in front of a robot, looking at it, or with the back to it. */
  const stand = (back = false) => page.evaluate((back) => {
    const g = window.learnai;
    const { x, z } = window.room('hill').crew.workers[0].at;
    const ground = (a: number, b: number) => { let y = 30; while (!g.grid.solid(Math.floor(a), y - 1, Math.floor(b))) y--; return y; };
    const level = ground(x, z);
    const [a, b] = [[2.5, 0], [-2.5, 0], [0, 2.5], [0, -2.5]].map(([a, b]) => [x + a!, z + b!] as const).find(([a, b]) => Math.abs(ground(a, b) - level) < 2)!;
    g.player.put(a, ground(a, b), b, Math.atan2(x - a, z - b) + (back ? 0 : Math.PI), -0.2);
  }, back);
  await page.evaluate(() => window.learnai.guide.settled());
  // Nobody talks to a back.
  await stand(true);
  await page.waitForTimeout(3500);
  expect(await state()).toMatchObject({ left: 3, telling: 0, said: [] });
  // At normal speed there is time to look at it.
  await page.evaluate(() => { window.learnai.guide.speed = 1.001; });
  await stand();
  await expect.poll(async () => (await state()).telling, { timeout: 15_000 }).toBe(1);
  expect(await state()).toMatchObject({ left: 3, said: ['hill.bot.1'], who: 'bot' });
  await page.waitForTimeout(2600);
  await expect(page.locator('.caption')).toContainText(text.speakers.bot);
  await page.screenshot({ path: 'test-results/bot-tells.png' });
  // The lesson goes on: it is quiet at once, and keeps the fact for later.
  const first = await page.evaluate(() => {
    const { guide } = window.learnai;
    void guide.say('hill.end');
    return guide.speaker;
  });
  expect(first).not.toBe('bot');
  await expect.poll(async () => (await state()).telling).toBe(0);
  expect((await state()).left).toBe(3);
  // After a pause it begins again, and now it can finish.
  await page.evaluate(() => { window.learnai.guide.speed = 30; });
  await expect.poll(async () => { await stand(); return (await state()).left; }, { timeout: 30_000, intervals: [1500] }).toBe(2);
});
