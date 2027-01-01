import { describe, expect, it } from 'vitest';
import { E, heightAt, mistakesAt, type Size, SIZES, START, stepDown, VALLEY, W, WRONG, Z0, Z1 } from '../../src/data/valley.ts';

type At = readonly [number, number];
const away = ([x, z]: At, to: { x: number; z: number }) => Math.hypot(x - to.x, z - to.z);
function walk(size: Size, steps: number = SIZES[size].steps, from: At = [START.x, START.z]): At[] {
  const { rate, fade } = SIZES[size];
  const path: At[] = [from];
  for (let i = 0; i < steps; i++) path.push(stepDown(...path[i]!, rate * fade ** i));
  return path;
}
const lengths = (path: At[]) => path.slice(1).map(([x, z], i) => Math.hypot(x - path[i]![0], z - path[i]![1]));
const block = (x: number, z: number) => Math.round(heightAt(x + 0.5, z + 0.5));

describe('the ground with three holes', () => {
  it('has one best hole and two that are clearly worse', () => {
    const [a, b] = WRONG.map(({ x, z }) => mistakesAt(x, z)) as [number, number];
    expect(mistakesAt(VALLEY.x, VALLEY.z)).toBe(5);
    expect(Math.min(a, b)).toBeGreaterThan(25);
    expect(Math.abs(a - b)).toBeGreaterThan(8);
  });
  it('leads up in every direction from the bottom of every hole', () => {
    for (const { x, z } of [VALLEY, ...WRONG]) for (let a = 0; a < 16; a++) for (const d of [1, 2, 3]) {
      expect(heightAt(x + d * Math.cos((a * Math.PI) / 8), z + d * Math.sin((a * Math.PI) / 8))).toBeGreaterThan(heightAt(x, z));
    }
  });
  it('can be climbed everywhere: never more than one block up', () => {
    for (let x = W + 2; x < E - 3; x++) for (let z = Z0 + 2; z < Z1 - 3; z++) {
      expect(Math.abs(block(x, z) - block(x + 1, z))).toBeLessThanOrEqual(1);
      expect(Math.abs(block(x, z) - block(x, z + 1))).toBeLessThanOrEqual(1);
    }
  });
});

describe('the machine on the hill', () => {
  it('lands in a wrong hole with steady steps, and never goes up on the way', () => {
    const path = walk('good');
    for (const [i, at] of path.slice(1).entries()) expect(heightAt(...at)).toBeLessThanOrEqual(heightAt(...path[i]!) + 1e-6);
    expect(Math.min(...WRONG.map((w) => away(path.at(-1)!, w)))).toBeLessThan(0.3);
  });
  it('stays in the wrong hole, however long it goes on', () => {
    expect(Math.min(...WRONG.map((w) => away(walk('good', 500).at(-1)!, w)))).toBeLessThan(0.1);
  });
  it('gets hardly anywhere with tiny steps', () => {
    const path = walk('tiny');
    const goal = WRONG.find((w) => away(walk('good').at(-1)!, w) < 1)!;
    expect(away(path.at(-1)!, goal)).toBeLessThan(away(path[0]!, goal) - 1);
    expect(away(path.at(-1)!, goal)).toBeGreaterThan(away(path[0]!, goal) * 0.5);
  });
  it('jumps around with giant steps, and never comes to rest', () => {
    expect(Math.min(...lengths(walk('giant', 60)))).toBeGreaterThan(2);
    for (const at of walk('giant').slice(1)) expect(away(at, VALLEY)).toBeGreaterThan(3);
  });
  it('reaches the best hole when it starts far and turns less and less', () => {
    const path = walk('fading');
    expect(away(path.at(-1)!, VALLEY)).toBeLessThan(0.3);
    const steps = lengths(path);
    expect(steps[0]!).toBeGreaterThan(8);
    expect(Math.max(...steps.slice(-2))).toBeLessThan(0.5);
  });
  it('does better with that from most places, but not from all: it helps, it is no magic', () => {
    const starts: At[] = [];
    for (let x = W + 4; x < E - 8; x += 2) for (let z = Z0 + 4; z < Z1 - 3; z += 2) starts.push([x, z]);
    const share = (size: Size) => starts.filter((s) => away(walk(size, 60, s).at(-1)!, VALLEY) < 2).length / starts.length;
    expect(share('fading')).toBeGreaterThan(share('good') + 0.08);
    expect(share('fading')).toBeLessThan(0.95);
  });
});
