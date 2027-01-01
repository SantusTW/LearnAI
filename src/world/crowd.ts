/** Many little robots that watch something and cheer. */
import { type BufferGeometry, MeshLambertMaterial } from 'three';
import { Swarm } from './boxes.ts';
import type { Decor } from './decor.ts';
import { armShape, fullShape, SIZE } from './workers.ts';

export interface Seat {
  x: number;
  /** Height above the floor of the room. */
  up: number;
  z: number;
  /** What it looks at. */
  at: readonly [number, number];
}

const COLORS = ['#4a9c95', '#d0714f', '#edc35a', '#6c86b8', '#8aa95c', '#a583b5'];

export class Crowd {
  private joy = 0;
  private gloom = 0;

  constructor(d: Decor, seats: readonly Seat[], sits: boolean) {
    const material = new MeshLambertMaterial({ vertexColors: true });
    const groups = COLORS.map((color, k) => {
      const mine = seats.filter((_, i) => (i * 7) % COLORS.length === k);
      const body = new Swarm(mine.map(() => '#ffffff'), material, fullShape(color, sits) as BufferGeometry);
      const arms = new Swarm(mine.flatMap(() => ['#ffffff', '#ffffff']), material, armShape());
      d.add(body.mesh, arms.mesh);
      return { mine, body, arms };
    });
    d.moves((dt, time) => {
      this.joy = Math.max(0, this.joy - dt);
      this.gloom = Math.max(0, this.gloom - dt);
      const joy = Math.min(1, this.joy);
      const gloom = Math.min(1, this.gloom);
      for (const { mine, body, arms } of groups) mine.forEach((s, i) => {
        // Everybody has an own rhythm.
        const own = (s.x * 12.9 + s.z * 7.3) % 6.28;
        const hop = joy * Math.abs(Math.sin(time * 6.5 + own)) * (sits ? 0.12 : 0.34);
        const y = d.floor + s.up + hop;
        const yaw = Math.atan2(s.at[0] - s.x, s.at[1] - s.z) + Math.sin(time * 0.6 + own) * 0.12 * (1 - joy);
        body.put(i, s.x, y, s.z, SIZE, SIZE, SIZE, gloom * 0.16, yaw);
        const [sin, cos] = [Math.sin(yaw), Math.cos(yaw)];
        for (const side of [-1, 1]) {
          const lift = joy * (2.5 + Math.sin(time * 10 + own + side) * 0.35);
          arms.put(i * 2 + (side + 1) / 2, s.x + cos * side * 0.33 * SIZE, y + 0.64 * SIZE, s.z - sin * side * 0.33 * SIZE, SIZE, SIZE * (1 + joy * 0.4), SIZE, 0, yaw, side * lift);
        }
      });
    });
  }

  cheer(seconds = 2.6): void {
    this.joy = seconds;
    this.gloom = 0;
  }
  sigh(seconds = 1.8): void {
    this.gloom = seconds;
  }
}
