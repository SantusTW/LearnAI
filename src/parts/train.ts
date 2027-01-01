/** The little train that connects the chapters: an engine and a wagon, as it stands at a station. */
import { BoxGeometry, type BufferGeometry, CylinderGeometry, Group, Mesh, MeshLambertMaterial } from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { painted } from '../world/hall.ts';

const RED = '#b9532f';
const GREEN = '#3d8a84';
const GOLD = '#edc35a';
const DARK = '#26303a';
const CREAM = '#fbf4e6';
/** Middle of the door of the wagon, counted from the middle of the train along its length. */
export const DOOR = -2.4;
export const LONG = 13;

/** Lies along x, the engine at +x. Its wheels stand on y = 0. The door looks to -z. */
export function makeTrain(): Group {
  const parts: BufferGeometry[] = [];
  const add = (w: number, h: number, d: number, c: string, x: number, y: number, z = 0) => parts.push(painted(new BoxGeometry(w, h, d).translate(x, y, z), c));
  const wheel = (x: number, r: number) => {
    for (const z of [-1.15, 1.15]) {
      parts.push(painted(new CylinderGeometry(r, r, 0.24, 14).rotateX(Math.PI / 2).translate(x, r, z), DARK));
      parts.push(painted(new CylinderGeometry(r * 0.45, r * 0.45, 0.3, 10).rotateX(Math.PI / 2).translate(x, r, z), GOLD));
    }
  };
  // The wagon.
  add(7.6, 0.3, 2.8, DARK, -2.6, 0.95);
  add(7.4, 1.3, 2.7, GREEN, -2.6, 1.75);
  add(7.4, 0.14, 2.8, GOLD, -2.6, 2.42);
  add(7.4, 1.4, 2.5, CREAM, -2.6, 3.15);
  add(7.9, 0.3, 3.1, RED, -2.6, 4);
  add(7, 0.24, 2.2, RED, -2.6, 4.24);
  for (const x of [-5.5, -4.2, -0.8, 0.5]) for (const z of [-1.28, 1.28]) add(0.9, 0.9, 0.08, '#9fd0d6', x, 3.2, z);
  for (const x of [-5.2, -3.9, -1.3, 0]) wheel(x, 0.42);
  // The door, and a step below it.
  add(1.3, 2.5, 0.1, '#8d6247', DOOR, 2.3, -1.38);
  add(0.8, 0.8, 0.12, '#9fd0d6', DOOR, 3, -1.4);
  add(0.12, 0.3, 0.16, GOLD, DOOR + 0.45, 2.2, -1.44);
  add(1.5, 0.16, 0.7, DARK, DOOR, 0.7, -1.7);
  // The engine.
  add(0.6, 0.2, 0.3, DARK, 1.4, 0.9);
  add(4.6, 0.35, 2.3, DARK, 4, 0.95);
  parts.push(painted(new CylinderGeometry(0.95, 0.95, 2.9, 16).rotateZ(Math.PI / 2).translate(4.8, 2.1, 0), RED));
  for (const x of [3.9, 5.1, 6.1]) parts.push(painted(new CylinderGeometry(0.99, 0.99, 0.14, 16).rotateZ(Math.PI / 2).translate(x, 2.1, 0), GOLD));
  add(1.7, 2.3, 2.4, RED, 2.6, 2.3);
  add(0.9, 0.8, 2.46, '#9fd0d6', 2.6, 2.95);
  add(2.2, 0.24, 2.8, GREEN, 2.6, 3.6);
  parts.push(painted(new CylinderGeometry(0.3, 0.22, 1.1, 12).translate(5.6, 3.5, 0), DARK));
  parts.push(painted(new CylinderGeometry(0.42, 0.34, 0.3, 12).translate(5.6, 4.1, 0), GOLD));
  parts.push(painted(new CylinderGeometry(0.3, 0.34, 0.5, 12).translate(4.5, 3.2, 0), GOLD));
  add(0.3, 0.4, 0.4, CREAM, 6.35, 2.7);
  add(0.5, 0.5, 2.5, GOLD, 6.5, 0.8);
  for (const x of [3, 4.3]) wheel(x, 0.62);
  wheel(5.6, 0.42);
  const mesh = new Mesh(mergeGeometries(parts), new MeshLambertMaterial({ vertexColors: true }));
  mesh.castShadow = mesh.receiveShadow = true;
  const g = new Group();
  g.add(mesh);
  return g;
}
