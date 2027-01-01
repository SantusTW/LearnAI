/** Pictures made of square dots, on a flat board: what the small picture AI paints, and what cameras have seen. */
import { DataTexture, Mesh, MeshBasicMaterial, NearestFilter, PlaneGeometry, RGBAFormat, SRGBColorSpace } from 'three';
import type { Dots } from '../data/drawings.ts';

export class Photo extends Mesh<PlaneGeometry, MeshBasicMaterial> {
  private readonly pixels: Uint8Array<ArrayBuffer>;
  private readonly side: number;
  /** What it shows, also for the browser tests. */
  dots: Dots | null = null;

  /** `side`: how many dots in every row. */
  constructor(size: number, side: number) {
    const pixels = new Uint8Array(side * side * 4).fill(255);
    const map = new DataTexture(pixels, side, side, RGBAFormat);
    map.colorSpace = SRGBColorSpace;
    map.magFilter = map.minFilter = NearestFilter;
    super(new PlaneGeometry(size, size), new MeshBasicMaterial({ map }));
    this.pixels = pixels;
    this.side = side;
    this.wipe();
  }
  show(dots: Dots): void {
    const { side, pixels } = this;
    this.dots = dots;
    // The first row of a texture is the lowest one.
    for (let y = 0; y < side; y++) for (let x = 0; x < side; x++) {
      const from = (y * side + x) * 3;
      const to = ((side - 1 - y) * side + x) * 4;
      for (let c = 0; c < 3; c++) pixels[to + c] = dots[from + c]!;
    }
    this.material.map!.needsUpdate = true;
  }
  /** Nothing on it yet. */
  wipe(gray = 46): void {
    this.dots = null;
    for (let i = 0; i < this.pixels.length; i++) if (i % 4 < 3) this.pixels[i] = gray;
    this.material.map!.needsUpdate = true;
  }
}
