/** What every world under the open sky has: lamps that follow the time of day, and things that move. */
import { Color, MeshBasicMaterial, type Object3D } from 'three';
import type { Lamp, Scenery } from '../worlds/world.ts';

export abstract class Outdoors implements Scenery {
  /** Lamps and windows: pale by day, warm when it is dark. */
  private readonly lights: Lamp[] = [];
  protected readonly moving: ((time: number) => void)[] = [];
  protected readonly scene: Object3D;
  private readonly still: boolean;
  private time = 0;

  constructor(scene: Object3D, still: boolean) {
    this.scene = scene;
    this.still = still;
  }
  update(dt: number, dusk: number): void {
    const warm = new Color('#ffcf6b');
    for (const { material, day } of this.lights) material.color.copy(day).lerp(warm, Math.min(1, dusk * 2.2)).multiplyScalar(0.94 + dusk * 0.35);
    if (!this.still) this.time += dt;
    for (const m of this.moving) m(this.time);
  }
  glowing(color = '#ffffff'): MeshBasicMaterial {
    const material = new MeshBasicMaterial({ color });
    this.lights.push({ material, day: new Color(color) });
    return material;
  }
}
