/** Floating islands and the bridges between them. */
import { makeRng } from '../ai/rng.ts';
import type { BlockName } from './blocks.ts';
import type { Game } from './game.ts';
import type { Grid } from './grid.ts';

/** Bridges are three blocks wide and all run along this line. */
export const MID = 48;
/** Feet height on the first islands. */
export const FLOOR = 26;
/** Feet height in the word city and in the arena behind it. */
export const LOW = 15;

export interface Island {
  x0: number;
  x1: number;
  z0: number;
  z1: number;
  /** Height the player stands on. */
  floor: number;
  ground: BlockName;
  /** 2 is an ellipse, larger is closer to a rectangle. */
  corner: number;
  depth: number;
  seed: number;
  /** Height of the unseen wall around the island, higher where the player can climb. */
  wall?: number;
  /** What the low edge is made of, and what is below the floor: first two layers, then the rest. */
  rim?: BlockName;
  under?: readonly [BlockName, BlockName];
}

export function makeIsland(grid: Grid, i: Island): (x: number, z: number) => boolean {
  const cx = (i.x0 + i.x1 + 1) / 2;
  const cz = (i.z0 + i.z1 + 1) / 2;
  const rx = (i.x1 - i.x0 + 1) / 2;
  const rz = (i.z1 - i.z0 + 1) / 2;
  const rng = makeRng(i.seed);
  const bumps = Array.from({ length: 5 }, () => [rng() * 0.5 + 0.2, rng() * 0.5 + 0.2, rng() * 6] as const);
  const far = (x: number, z: number) => Math.abs((x + 0.5 - cx) / rx) ** i.corner + Math.abs((z + 0.5 - cz) / rz) ** i.corner;
  const inside = (x: number, z: number) => far(x, z) <= 1;
  for (let x = i.x0; x <= i.x1; x++) for (let z = i.z0; z <= i.z1; z++) {
    if (!inside(x, z)) continue;
    const bump = bumps.reduce((s, [a, b, c]) => s + Math.sin(x * a + z * b + c), 0) / 5;
    const deep = Math.max(1, Math.round((1 - far(x, z)) * i.depth + bump * 2.4 + 1.5));
    const top = i.floor - 1;
    grid.set(x, top, z, i.ground);
    for (let d = 1; d <= deep; d++) grid.set(x, top - d, z, (i.under ?? ['soil', 'rock'])[d <= 2 ? 0 : 1]);
    const edge = !inside(x + 1, z) || !inside(x - 1, z) || !inside(x, z + 1) || !inside(x, z - 1);
    if (edge) {
      // A low hedge or railing to see, and an unseen wall above it so nobody falls off.
      grid.set(x, i.floor, z, i.rim ?? 'hedge');
      for (let h = 1; h <= (i.wall ?? 4); h++) grid.set(x, i.floor + h, z, 'barrier');
    }
  }
  return inside;
}

/** Lays the bridge from x0 to x1 (both included), plank by plank or at once. */
export async function layBridge(game: Game, x0: number, x1: number, floor: number, instantly: boolean): Promise<void> {
  const { grid } = game;
  for (let x = x0; x <= x1; x++) {
    grid.fill(x, floor - 1, MID - 1, x, floor - 1, MID + 1, 'plank');
    grid.fill(x, floor, MID - 1, x, floor + 4, MID + 1, null);
    for (const z of [MID - 2, MID + 2]) {
      grid.set(x, floor - 1, z, 'plank');
      if (!grid.visible(x, floor, z)) grid.set(x, floor, z, (x - x0) % 3 === 0 ? 'copper' : 'barrier');
      for (let h = 1; h <= 4; h++) grid.set(x, floor + h, z, 'barrier');
    }
    if (!instantly) {
      game.sound.plank(x - x0);
      await game.wait(0.11);
    }
  }
}

/** A small round tree. */
export function tree(grid: Grid, x: number, y: number, z: number, leaves: BlockName, tall = 3): void {
  grid.fill(x, y, z, x, y + tall - 1, z, 'plank');
  for (let dx = -2; dx <= 2; dx++) for (let dz = -2; dz <= 2; dz++) for (let dy = 0; dy <= 2; dy++) {
    if (Math.hypot(dx, dz, (dy - 0.8) * 1.3) <= 2.15) grid.set(x + dx, y + tall - 1 + dy, z + dz, leaves);
  }
}
