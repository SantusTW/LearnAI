/** Small helpers that several rooms share: groups of buttons, throwing, word tiles. */
import { type BoxGeometry, CylinderGeometry, DoubleSide, Group, Mesh, MeshBasicMaterial, type MeshLambertMaterial, type Object3D, Sprite, Vector3 } from 'three';
import type { Game, Item } from '../world/game.ts';
import { Sign, type Style } from '../world/signs.ts';
import { box, PushButton } from './parts.ts';

/** Buttons of one room. Only those that can be used right now are visible. */
export class Buttons<N extends string> {
  private readonly all: Record<N, PushButton>;
  private pressed: ((name: N) => void) | null = null;

  constructor(game: Game, y: number, list: Record<N, { x: number; z: number; label: string; color: string; reach?: number }>) {
    this.all = Object.fromEntries((Object.keys(list) as N[]).map((name) => {
      const { x, z, label, color, reach } = list[name];
      const b = new PushButton(game, x, y, z, label, color, () => this.pressed?.(name));
      if (reach) b.thing.reach = reach;
      b.show(false);
      return [name, b];
    })) as Record<N, PushButton>;
  }
  /** Shows these buttons and waits until one is pressed. */
  press(...names: N[]): Promise<N> {
    this.hide();
    for (const n of names) this.all[n].show(true);
    return new Promise((ok) => {
      this.pressed = (name) => {
        this.hide();
        ok(name);
      };
    });
  }
  hide(): void {
    this.pressed = null;
    for (const b of Object.values<PushButton>(this.all)) b.show(false);
  }
}

/** What is in the hand flies through the air to a place. */
export async function throwFromHand(game: Game, to: Vector3): Promise<Item | null> {
  const { scene, camera } = game.stage;
  const from = camera.localToWorld(new Vector3(0.5, -0.3, -1));
  const item = game.release();
  if (!item) return null;
  const o = item.object;
  scene.add(o);
  o.scale.setScalar(0.6);
  game.sound.toss();
  const far = from.distanceTo(to);
  await game.tween(0.35 + far * 0.018, (k) => {
    o.position.lerpVectors(from, to, k);
    o.position.y += Math.sin(k * Math.PI) * far * 0.13;
    o.rotation.set(k * 9, k * 7, 0);
  }, (k) => k);
  scene.remove(o);
  o.scale.setScalar(1);
  o.rotation.set(0, 0, 0);
  return item;
}

/** Frees the memory of things that are gone for good. */
export function discard(o: Object3D): void {
  o.removeFromParent();
  o.traverse((m) => {
    if (m instanceof Sprite) {
      m.material.map?.dispose();
      m.material.dispose();
    } else if (m instanceof Mesh) {
      m.geometry.dispose();
      const { material } = m as Mesh<BoxGeometry, MeshLambertMaterial>;
      material.map?.dispose();
      material.dispose();
    }
  });
}

/** A cone of light from a lamp to something that is `wide`. Strength from 0 to 1. */
export function lightCone(from: Vector3, to: Vector3, wide: number, strong: number, color = '#ffd766'): Mesh<CylinderGeometry, MeshBasicMaterial> {
  const beam = new Mesh(
    new CylinderGeometry(wide, 0.12, from.distanceTo(to), 20, 1, true),
    new MeshBasicMaterial({ color, transparent: true, opacity: 0.12 + 0.4 * strong, side: DoubleSide, depthWrite: false }),
  );
  beam.position.copy(from).lerp(to, 0.5);
  beam.quaternion.setFromUnitVectors(new Vector3(0, 1, 0), to.clone().sub(from).normalize());
  return beam;
}

export const tileWidth = (words: string, h: number) => Math.max(h * 0.95, h * (0.4 * words.length + 0.45));

/** A flat block with words on its front. Faces -x, where the player comes from. */
export class Tile {
  readonly group = new Group();
  readonly body: Mesh<BoxGeometry, MeshLambertMaterial>;
  readonly face: Sign;
  readonly w: number;

  constructor(words: string, h: number, color: string, w = tileWidth(words, h), style: Style = {}) {
    this.w = w;
    this.body = box(0.4, h, w, color);
    this.face = new Sign(w, h, words, { max: 0.6, weight: 700, ...style }, 100);
    this.face.rotation.y = -Math.PI / 2;
    this.face.position.x = -0.21;
    this.group.add(this.body, this.face);
  }
  paint(color: string, glow = 0): void {
    this.body.material.color.set(color);
    this.body.material.emissive.set(color);
    this.body.material.emissiveIntensity = glow;
  }
}
