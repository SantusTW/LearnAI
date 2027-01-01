import { Box3, Vector3 } from 'three';
import { describe, expect, it } from 'vitest';
import { Grid } from '../../src/world/grid.ts';
import { Player } from '../../src/world/player.ts';
import { DEFAULTS, readSave } from '../../src/save.ts';

const still = { forward: 0, right: 0, jump: false, run: false };
const ahead = { ...still, forward: 1 };
/** A flat floor at height 5, looking along +x. */
function world(boxes: Box3[] = []): { grid: Grid; p: Player } {
  const grid = new Grid(40, 20, 20);
  grid.fill(0, 4, 0, 39, 4, 19, 'grass');
  const p = new Player(grid, () => boxes);
  p.put(5, 5, 10, -Math.PI / 2);
  return { grid, p };
}
const run = (p: Player, seconds: number, wish = ahead) => { for (let i = 0; i < seconds * 60; i++) p.update(1 / 60, wish); };

describe('player', () => {
  it('walks forward and stays on the ground', () => {
    const { p } = world();
    run(p, 2);
    expect(p.at.x).toBeGreaterThan(13);
    expect(p.at.y).toBeCloseTo(5, 3);
    expect(p.at.z).toBeCloseTo(10, 3);
  });

  it('is stopped by a wall and by an unseen wall', () => {
    for (const block of ['cream', 'barrier'] as const) {
      const { grid, p } = world();
      grid.fill(9, 5, 0, 9, 8, 19, block);
      run(p, 3);
      expect(p.at.x).toBeLessThan(9 - 0.29);
      expect(p.at.x).toBeGreaterThan(8.5);
    }
  });

  it('walks up stairs without jumping, but not up two blocks', () => {
    const { grid, p } = world();
    for (let i = 0; i < 4; i++) grid.fill(9 + i, 5, 0, 39, 5 + i, 19, 'path');
    run(p, 3);
    expect(p.at.y).toBeCloseTo(9, 2);
    const two = world();
    two.grid.fill(9, 5, 0, 39, 6, 19, 'path');
    run(two.p, 3);
    expect(two.p.at.y).toBeCloseTo(5, 2);
    expect(two.p.at.x).toBeLessThan(9);
  });

  it('is stopped by things that are not blocks', () => {
    const { p } = world([new Box3(new Vector3(9, 5, 8), new Vector3(10, 7, 12))]);
    run(p, 3);
    expect(p.at.x).toBeLessThan(9 - 0.29);
  });

  it('feels the ground in every single frame, at any frame rate', () => {
    // Uneven frame times, as browsers really deliver them, up to 1000 per second.
    for (const rate of [12, 30, 59.94, 60, 75, 144, 240, 1000]) {
      const { p } = world();
      run(p, 0.2, still);
      let air = 0;
      for (let i = 0; i < 300 && p.at.x < 35; i++) {
        p.update((1 / rate) * (1 + 0.02 * Math.sin(i * 1.7)) + 1e-5, ahead);
        if (!p.onGround) air++;
      }
      expect([rate, air]).toEqual([rate, 0]);
    }
  });

  it('jumps and lands again, also at a low frame rate', () => {
    const { p } = world();
    run(p, 0.1, still);
    p.update(1 / 60, { ...still, jump: true });
    let top = 0;
    for (let i = 0; i < 15; i++) {
      p.update(0.1, still);
      top = Math.max(top, p.at.y);
    }
    expect(top).toBeGreaterThan(5.9);
    expect(p.at.y).toBeCloseTo(5, 3);
  });
});

describe('grid', () => {
  it('finds the first visible block along a line', () => {
    const { grid } = world();
    grid.set(12, 6, 10, 'clay');
    grid.set(8, 6, 10, 'barrier');
    expect(grid.raycast(5.5, 6.5, 10.5, 1, 0, 0, 30)).toBeCloseTo(6.5, 5);
    expect(grid.raycast(5.5, 6.5, 10.5, 0, -1, 0, 30)).toBeCloseTo(1.5, 5);
    expect(grid.raycast(5.5, 6.5, 10.5, 0, 1, 0, 30)).toBe(Infinity);
  });
});

describe('saved progress', () => {
  it('survives broken or strange data', () => {
    for (const raw of [null, '', 'oops', '[]', 'null', '{"version":1,"done":["feed"]}', '{"version":9,"done":["a"]}', '{"version":2,"done":"x","settings":7}']) {
      expect(readSave(raw)).toEqual({ version: 2, done: [], settings: DEFAULTS });
    }
  });
  it('keeps good data and limits settings', () => {
    const s = readSave('{"version":2,"done":["feed",3],"settings":{"mouse":99,"angle":80,"volume":0}}');
    expect(s).toEqual({ version: 2, done: ['feed'], settings: { mouse: 3, angle: 80, volume: 0, voice: 1, captions: true } });
  });
});
