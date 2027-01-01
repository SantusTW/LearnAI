/** The block world: which block is where. Knows nothing about drawing. */
import { BLOCK_LIST, blockId, type BlockName } from './blocks.ts';

export const CHUNK = 16;

export interface Hit {
  distance: number;
}

export class Grid {
  readonly sx: number;
  readonly sy: number;
  readonly sz: number;
  private readonly cells: Uint8Array;
  /** Chunks that changed and need drawing again, as "cx,cz". */
  readonly dirty = new Set<string>();

  constructor(sx: number, sy: number, sz: number) {
    this.sx = sx;
    this.sy = sy;
    this.sz = sz;
    this.cells = new Uint8Array(sx * sy * sz);
  }

  private inside(x: number, y: number, z: number): boolean {
    return x >= 0 && y >= 0 && z >= 0 && x < this.sx && y < this.sy && z < this.sz;
  }

  get(x: number, y: number, z: number): number {
    return this.inside(x, y, z) ? this.cells[(y * this.sz + z) * this.sx + x]! : 0;
  }

  set(x: number, y: number, z: number, block: BlockName | null): void {
    if (!this.inside(x, y, z)) return;
    this.cells[(y * this.sz + z) * this.sx + x] = block === null ? 0 : blockId(block);
    const cx = Math.floor(x / CHUNK);
    const cz = Math.floor(z / CHUNK);
    // Neighbours too: their faces and corner shading may change.
    for (let dx = -1; dx <= 1; dx++) {
      for (let dz = -1; dz <= 1; dz++) {
        const nx = Math.floor((x + dx) / CHUNK);
        const nz = Math.floor((z + dz) / CHUNK);
        if (nx !== cx || nz !== cz || (dx === 0 && dz === 0)) this.dirty.add(`${nx},${nz}`);
      }
    }
  }

  /** Fill a box. Both corners are included. */
  fill(x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, block: BlockName | null): void {
    for (let y = y0; y <= y1; y++) for (let z = z0; z <= z1; z++) for (let x = x0; x <= x1; x++) this.set(x, y, z, block);
  }

  is(x: number, y: number, z: number, block: BlockName): boolean {
    return this.get(x, y, z) === blockId(block);
  }

  solid(x: number, y: number, z: number): boolean {
    return this.get(x, y, z) !== 0;
  }

  visible(x: number, y: number, z: number): boolean {
    return BLOCK_LIST[this.get(x, y, z)]?.visible ?? false;
  }

  /** Distance to the first visible block along a line, or Infinity. */
  raycast(ox: number, oy: number, oz: number, dx: number, dy: number, dz: number, max: number): number {
    let x = Math.floor(ox);
    let y = Math.floor(oy);
    let z = Math.floor(oz);
    const step = (d: number) => (d > 0 ? 1 : -1);
    const first = (o: number, d: number) => (d === 0 ? Infinity : ((d > 0 ? Math.floor(o) + 1 : Math.floor(o)) - o) / d);
    let tx = first(ox, dx);
    let ty = first(oy, dy);
    let tz = first(oz, dz);
    let t = 0;
    while (t <= max) {
      if (this.visible(x, y, z)) return t;
      if (tx <= ty && tx <= tz) {
        t = tx;
        x += step(dx);
        tx += Math.abs(1 / dx);
      } else if (ty <= tz) {
        t = ty;
        y += step(dy);
        ty += Math.abs(1 / dy);
      } else {
        t = tz;
        z += step(dz);
        tz += Math.abs(1 / dz);
      }
    }
    return Infinity;
  }
}
