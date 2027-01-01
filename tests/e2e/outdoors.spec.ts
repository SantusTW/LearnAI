/** The worlds outdoors themselves: everything can be reached and seen, and nobody gets lost. */
import { expect, open, test } from './helpers.ts';

type P3 = { x: number; y: number; z: number };
const WORLDS = [
  // The edges, and how far down the ground may go.
  { name: 'village', chapter: 2, passage: 'way', places: ['gaps', 'background', 'show', 'letter', 'steps', 'magic', 'desk', 'twister'], edge: [9, 154, 9, 87], down: 0 },
  { name: 'harbour', chapter: 3, passage: 'quay', places: ['lookout', 'crane', 'cargo', 'plug', 'archive', 'bottle', 'stamp', 'nonstop'], edge: [9, 152, 23, 84], down: 2 },
  { name: 'studio', chapter: 4, passage: 'lot', places: ['darkroom', 'propstore', 'camera', 'booth', 'evidence', 'seal', 'call', 'copycat'], edge: [9, 151, 17, 81], down: 0 },
  { name: 'town', chapter: 5, passage: 'town', places: ['glass', 'files', 'mirror', 'power', 'tasks', 'open', 'court', 'meeting'], edge: [9, 158, 14, 83], down: 0 },
  { name: 'field', chapter: 6, passage: 'field', places: ['idea', 'shed', 'base', 'track', 'repair', 'market', 'plan', 'table'], edge: [9, 158, 14, 83], down: 0 },
] as const;

for (const { name, chapter, passage, places: PLACES, edge, down } of WORLDS) test.describe(`the ${name}`, () => {

test('from where a player starts, nothing hides a board, a card or a button', async ({ page }) => {
  await open(page, chapter);
  await page.locator('button.main').click();
  const { hidden, looked } = await page.evaluate((ids) => {
    const g = window.learnai;
    const V = g.player.at.constructor;
    const ray = new g.tools.Raycaster();
    g.stage.scene.updateMatrixWorld(true);
    const furniture: object[] = [];
    g.stage.scene.traverse((o: { name: string }) => o.name === 'decor' && furniture.push(o));
    // The edge of the platform is an unseen wall.
    const unseen = g.grid.get(9, 16, 48);
    if (!unseen) throw new Error('no edge');
    const hidden: string[] = [];
    const looked: Record<string, number> = {};
    for (const id of ids) {
      const room = window.room(id);
      const aims: [string, P3][] = [];
      // Everything of this place that can ever be clicked, also what only comes later.
      const seen = new Set<unknown>([g, room.life, room.frame]);
      const dig = (v: any, deep: number): void => { // eslint-disable-line @typescript-eslint/no-explicit-any
        if (!v || typeof v !== 'object' || seen.has(v) || deep > 4 || v.isObject3D) return;
        seen.add(v);
        if (v.thing?.box) aims.push([v.thing.name, v.thing.box.getCenter(new V())]);
        for (const w of Object.values(v)) dig(w, deep + 1);
      };
      dig(room, 0);
      const sheets = Object.entries({ ...room.board, ...room.slate, ...room }).filter(([, v]) => (v as { isMesh?: boolean } | null)?.isMesh) as [string, any][]; // eslint-disable-line @typescript-eslint/no-explicit-any
      for (const [sheet, mesh] of sheets) {
        mesh.geometry.computeBoundingBox();
        const { min, max } = mesh.geometry.boundingBox;
        for (const [x, y] of [[0.5, 0.5], [0.06, 0.06], [0.94, 0.06], [0.06, 0.94], [0.94, 0.94]] as const)
          aims.push([`${sheet} ${x},${y}`, mesh.localToWorld(new V(min.x + (max.x - min.x) * x, min.y + (max.y - min.y) * y, 0))]);
      }
      if (id === 'twister') {
        // The signs of all stones, which come up one row after the other.
        for (let row = 0; row < 6; row++) for (const x of [-3, 0, 3]) aims.push([`sign ${x} in row ${row + 1}`, room.frame.point(x, 0.8, -5.1 - row * 3)]);
        for (const [x, up] of [[0, 8], [-4, 5], [4, 5]] as const) aims.push(['the Wish-Twister', room.frame.point(x, up, -16)]);
      }
      // The pits of the foundation. Its blocks are only there once the lesson has begun.
      if (id === 'base') for (const t of g.things) if (t.name.startsWith('slot')) aims.push([t.name, t.box.getCenter(new V())]);
      looked[id] = aims.length;
      for (const [x, z] of [[0, 0], [-2, -1], [2, -1]] as const) {
        const eye = room.frame.point(x, 1.6, z);
        for (const [name, to] of aims) {
          const dir = new V(to.x, to.y, to.z).sub(eye);
          const far = dir.length() - 0.9;
          ray.set(eye, dir.normalize());
          ray.near = 0.1;
          ray.far = far;
          const hit = ray.intersectObjects(furniture, true)[0];
          if (hit) hidden.push(`${id}: ${name} from ${x},${z} behind furniture at ${hit.point.x.toFixed(1)},${hit.point.y.toFixed(1)},${hit.point.z.toFixed(1)}`);
          for (let k = 0.3; k < far; k += 0.15) {
            const p = eye.clone().addScaledVector(dir, k).floor();
            if (g.grid.solid(p.x, p.y, p.z) && g.grid.get(p.x, p.y, p.z) !== unseen) {
              hidden.push(`${id}: ${name} from ${x},${z} behind a block at ${p.x},${p.y},${p.z}`);
              break;
            }
          }
        }
      }
    }
    return { hidden, looked };
  }, PLACES as readonly string[]);
  expect(hidden).toEqual([]);
  // The tool shed has one board and nothing to click: walking is the answer there.
  for (const id of PLACES) expect(looked[id], id).toBeGreaterThan(id === 'shed' ? 4 : id === 'twister' ? 5 : 8);
});

test('every place can be reached on foot, before and after the party is ready, and nobody can leave', async ({ page }) => {
  await open(page, chapter);
  const walk = () => page.evaluate(({ passage, edge, down }) => {
    const g = window.learnai;
    const { grid } = g;
    const s = window.room(passage).spawn;
    const key = (x: number, y: number, z: number) => `${x},${y},${z}`;
    const queue: [number, number, number][] = [[Math.floor(s.x), s.y, Math.floor(s.z)]];
    const seen = new Set([key(...queue[0]!)]);
    let high = 0;
    const out: string[] = [];
    for (const [x, y, z] of queue) for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) for (const up of [0, 1]) {
      const [i, k] = [x + a, z + b];
      if (grid.solid(i, y + up, k) || grid.solid(i, y + up + 1, k) || (up && grid.solid(x, y + 2, z))) continue;
      let j = y + up;
      while (j > 0 && !grid.solid(i, j - 1, k)) j--;
      if (j < s.y - down || i < edge[0] || i > edge[1] || k < edge[2] || k > edge[3]) out.push(key(i, j, k));
      else if (!seen.has(key(i, j, k))) {
        seen.add(key(i, j, k));
        high = Math.max(high, j - s.y);
        queue.push([i, j, k]);
      }
    }
    return {
      out: out.slice(0, 5), high,
      places: g.rooms.filter((r: { spawn: P3 }) => seen.has(key(Math.floor(r.spawn.x), r.spawn.y, Math.floor(r.spawn.z)))).map((r: { id: string }) => r.id),
    };
  }, { passage, edge, down });
  const all = { out: [], places: [passage, ...PLACES] };
  const before = await walk();
  expect(before).toMatchObject(all);
  await page.evaluate((ids) => {
    const { life } = window.room(ids[0]!);
    for (const id of ids) (life.party ?? life.steamer ?? life.house).show(id, true);
  }, PLACES as readonly string[]);
  const after = await walk();
  expect(after).toMatchObject(all);
  // A bench is fine. A roof is not.
  expect(Math.max(before.high, after.high)).toBeLessThanOrEqual(2);
});

test('villagers, Pip and Rosa never walk through a wall', async ({ page }) => {
  await open(page, chapter);
  const { bad, ways } = await page.evaluate(({ ids, passage }) => {
    const g = window.learnai;
    const { life } = window.room(ids[0]!);
    for (const id of ids) (life.party ?? life.steamer ?? life.house).show(id, true);
    const ways: [string, { x: number; z: number }[]][] = window.room(passage).crew.jobs.map((j: { way: { x: number; z: number }[] }, i: number) => [`villager ${i}`, [...j.way, j.way[0]!]]);
    // Every way Pip can be sent, and the ways of the end. The figures only note where they should go.
    const note = (who: string, f: { at: P3; walk: unknown }) => (f.walk = (way: [number, number][]) => {
      ways.push([who, [{ x: f.at.x, z: f.at.z }, ...way.map(([x, z]) => ({ x, z }))]]);
      f.at.x = way.at(-1)![0];
      f.at.z = way.at(-1)![1];
      return Promise.resolve();
    });
    note('Pip', life.pip);
    return (async () => {
      for (const to of life.places) for (const from of life.places) if (from !== to) {
        const [x, , z] = life.spot(from);
        life.pip.at.x = x;
        life.pip.at.z = z;
        life.target = null;
        await life.go(to);
      }
      const solid: string[] = [];
      for (const [who, way] of ways) for (let i = 1; i < way.length; i++) for (let k = 0; k <= 1; k += 0.02) {
        const [x, z] = [way[i - 1]!.x + (way[i]!.x - way[i - 1]!.x) * k, way[i - 1]!.z + (way[i]!.z - way[i - 1]!.z) * k];
        if (g.grid.solid(Math.floor(x), 15, Math.floor(z))) solid.push(`${who} at ${x.toFixed(0)},${z.toFixed(0)}`);
      }
      return { bad: [...new Set(solid)], ways: ways.length };
    })();
  }, { ids: PLACES as readonly string[], passage });
  expect(ways).toBeGreaterThan(100);
  expect(bad).toEqual([]);
});

test('it is alive, and stands still for people who want less movement', async ({ page }) => {
  const places = () => page.evaluate((passage) => {
    const g = window.learnai;
    const all: number[] = window.room(passage).crew.workers.flatMap((w: { at: P3 }) => [w.at.x, w.at.z]);
    g.stage.scene.updateMatrixWorld(true);
    g.land.traverse((o: { matrixWorld: { elements: number[] }; instanceMatrix?: { array: Float32Array } }) => all.push(...o.matrixWorld.elements, ...(o.instanceMatrix?.array ?? [])));
    return all;
  }, passage);
  const moved = async () => {
    const before = await places();
    await page.evaluate(() => { for (let i = 0; i < 100; i++) for (const f of window.learnai.everyFrame) f(0.05); });
    await page.waitForTimeout(700);
    const after = await places();
    return before.filter((v, i) => Math.abs(v - after[i]!) > 0.001).length;
  };
  await open(page, chapter);
  await page.locator('button.main').click();
  expect(await moved()).toBeGreaterThan(5);
  expect(await page.evaluate((n) => window.learnai.sound.small[n].length, name)).toBeGreaterThan(2);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await open(page, chapter);
  await page.locator('button.main').click();
  expect(await moved()).toBe(0);
});
});
