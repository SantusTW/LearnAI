/** Walking, jumping and bumping into things. */
import { Box3, Vector3 } from 'three';
import type { Grid } from './grid.ts';

const HALF = 0.3;
const TALL = 1.75;
export const EYE = 1.6;
const GRAVITY = 24;
const JUMP = 7.6;
/** How far below the feet the ground still counts, in meters. */
const FEEL = 0.004;
const WALK = 5.2;
const RUN = 8.5;
const STEP = 1.02;

export interface Wish {
  forward: number;
  right: number;
  jump: boolean;
  run: boolean;
}

export class Player {
  /** Between the feet. */
  readonly at = new Vector3();
  readonly speed = new Vector3();
  yaw = 0;
  pitch = 0;
  onGround = false;
  /** Smooths the view when stepping up a block. */
  private lift = 0;
  private readonly grid: Grid;
  private readonly boxes: () => Iterable<Box3>;

  constructor(grid: Grid, solidBoxes: () => Iterable<Box3>) {
    this.grid = grid;
    this.boxes = solidBoxes;
  }

  put(x: number, y: number, z: number, yaw: number, pitch = 0): void {
    this.at.set(x, y, z);
    this.speed.set(0, 0, 0);
    this.yaw = yaw;
    this.pitch = pitch;
    this.lift = 0;
  }

  look(dx: number, dy: number): void {
    this.yaw -= dx;
    this.pitch = Math.max(-1.5, Math.min(1.5, this.pitch - dy));
  }

  eye(out: Vector3): Vector3 {
    return out.set(this.at.x, this.at.y + EYE - this.lift, this.at.z);
  }

  direction(out: Vector3): Vector3 {
    const c = Math.cos(this.pitch);
    return out.set(-Math.sin(this.yaw) * c, Math.sin(this.pitch), -Math.cos(this.yaw) * c);
  }

  update(dt: number, wish: Wish): void {
    // Equal parts: a tiny rest would be too short to feel the ground.
    const parts = Math.max(1, Math.ceil(dt * 60 - 0.05));
    for (let i = 0; i < parts; i++) this.step(dt / parts, wish);
  }

  private step(dt: number, wish: Wish): void {
    let { forward, right } = wish;
    const len = Math.hypot(forward, right);
    if (len > 1) {
      forward /= len;
      right /= len;
    }
    const max = wish.run ? RUN : WALK;
    const sin = Math.sin(this.yaw);
    const cos = Math.cos(this.yaw);
    const wantX = (-sin * forward + cos * right) * max;
    const wantZ = (-cos * forward - sin * right) * max;
    const grip = 1 - Math.exp(-dt * (this.onGround ? 14 : 4));
    this.speed.x += (wantX - this.speed.x) * grip;
    this.speed.z += (wantZ - this.speed.z) * grip;
    if (wish.jump && this.onGround) this.speed.y = JUMP;
    this.speed.y = Math.max(-30, this.speed.y - GRAVITY * dt);

    const grounded = this.onGround;
    this.slide('x', this.speed.x * dt, grounded);
    this.slide('z', this.speed.z * dt, grounded);
    const fall = this.speed.y * dt;
    this.onGround = false;
    this.at.y += fall;
    let floor = this.blocked();
    if (floor === null && fall <= 0 && grounded) {
      // Very fast screens move less than a hair per frame: feel a little below the feet.
      this.at.y -= FEEL;
      floor = this.blocked();
      this.at.y += FEEL;
    }
    if (floor !== null) {
      if (fall <= 0) {
        this.at.y = floor;
        this.onGround = true;
      } else {
        this.at.y -= fall;
      }
      this.speed.y = 0;
    }
    this.lift *= Math.exp(-dt * 14);
    if (this.lift < 0.001) this.lift = 0;
  }

  private slide(axis: 'x' | 'z', move: number, grounded: boolean): void {
    if (move === 0) return;
    const was = this.at[axis];
    this.at[axis] += move;
    if (this.blocked() === null) return;
    if (grounded) {
      // Walk up single blocks without having to jump.
      const y = this.at.y;
      this.at.y += STEP;
      if (this.blocked() === null) {
        let down = 0;
        while (down < STEP && this.blocked() === null) {
          this.at.y -= 0.05;
          down += 0.05;
        }
        const floor = this.blocked();
        this.at.y = floor !== null && floor <= y + STEP ? floor : y;
        if (this.blocked() === null) {
          this.lift += this.at.y - y;
          return;
        }
      }
      this.at.y = y;
    }
    this.at[axis] = was;
    this.speed[axis] = 0;
  }

  /** Top of whatever the player is stuck in, or null when free. */
  private blocked(): number | null {
    const { x, y, z } = this.at;
    const e = 1e-4;
    let top: number | null = null;
    for (let by = Math.floor(y + e); by <= Math.floor(y + TALL - e); by++) {
      for (let bz = Math.floor(z - HALF); bz <= Math.floor(z + HALF); bz++) {
        for (let bx = Math.floor(x - HALF); bx <= Math.floor(x + HALF); bx++) {
          if (this.grid.solid(bx, by, bz)) top = Math.max(top ?? -Infinity, by + 1);
        }
      }
    }
    for (const b of this.boxes()) {
      if (x + HALF > b.min.x && x - HALF < b.max.x && z + HALF > b.min.z && z - HALF < b.max.z && y + e < b.max.y && y + TALL - e > b.min.y) {
        top = Math.max(top ?? -Infinity, b.max.y);
      }
    }
    return top;
  }
}
