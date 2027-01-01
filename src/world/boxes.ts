/** Collects many plain boxes and draws them all at once, which keeps big scenery fast. */
import { BoxGeometry, type BufferGeometry, Color, Euler, InstancedMesh, type Material, Matrix4, MeshLambertMaterial, Quaternion, Vector3 } from 'three';

interface Entry {
  m: Matrix4;
  color: Color;
}

export class Boxes {
  private readonly list: Entry[] = [];

  /** Middle, size, colour, and a turn around x, y and z. */
  add(x: number, y: number, z: number, w: number, h: number, d: number, color: string, turn?: readonly [number, number, number]): void {
    const q = new Quaternion();
    if (turn) q.setFromEuler(new Euler(...turn));
    this.list.push({ m: new Matrix4().compose(new Vector3(x, y, z), q, new Vector3(w, h, d)), color: new Color(color) });
  }

  /** Scenery throws no shadow: only what is close to the player does. */
  build(material: Material = new MeshLambertMaterial(), geometry: BufferGeometry = new BoxGeometry(1, 1, 1)): InstancedMesh {
    const mesh = new InstancedMesh(geometry, material, this.list.length);
    this.list.forEach(({ m, color }, i) => {
      mesh.setMatrixAt(i, m);
      mesh.setColorAt(i, color);
    });
    mesh.computeBoundingSphere();
    return mesh;
  }
}
