/** What a chapter brings along: how it looks, what surrounds it, and its rooms. */
import type { Color, MeshBasicMaterial, Object3D } from 'three';
import type { Game, RoomLike } from '../world/game.ts';
import type { Look } from '../world/looks.ts';

/** Everything around the rooms that nobody can touch. */
export interface Scenery {
  update(dt: number, dusk: number): void;
  /** A material for lamps. It follows the light of the room. */
  glowing(color?: string): MeshBasicMaterial;
}
/** Lamps that get dark, or bright, together with the light around. */
export interface Lamp {
  material: MeshBasicMaterial;
  day: Color;
}

export interface World {
  look: Look;
  /** Size of the block grid. */
  size: readonly [number, number, number];
  scenery: (scene: Object3D, still: boolean) => Scenery;
  /** Where the camera stands on the start screen, and what it looks at. */
  view: { at: readonly [number, number, number]; to: readonly [number, number, number] };
  /** The rooms in the order in which they are played. */
  rooms: (game: Game) => RoomLike[];
  /** After saved progress has been put in place. */
  ready?: (game: Game) => void | Promise<void>;
}
