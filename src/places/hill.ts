/** The foggy hill stays a hill, but old gears and dials stick out of its ground. The fog hides them until it lifts. */
import { CylinderGeometry, Group, Mesh, MeshLambertMaterial } from 'three';
import type { Decor } from '../world/decor.ts';
import { gear } from '../world/hall.ts';
import type { Crew } from '../world/workers.ts';

/** Places at the edge, far from the three holes and the ways between them. Size, turn, and how deep it is sunk. */
const GEARS = [[126, 29.5, 12, 0.2, 0.3, '#c98a4b'], [131.5, 31, 20, -0.15, 0.45, '#4a9c95'], [111.5, 56.5, 12, 1.35, 0.3, '#edc35a'], [127.5, 78.5, 20, 0.1, 0.4, '#d0714f'], [150.5, 73, 20, 1.2, 0.35, '#c98a4b'], [152.5, 62, 12, 1.5, 0.3, '#4a9c95']] as const;
const DIALS = [[113, 76, 0.7], [142.5, 77.5, -0.5], [113.5, 30.5, 0.9]] as const;

export function hillSide(d: Decor, ground: (x: number, z: number) => number): Crew {
  const metal = new MeshLambertMaterial({ vertexColors: true });
  const tooth = 0.42;
  const shapes = { 12: gear(12, tooth).scale(1, 1, 0.16), 20: gear(20, tooth).scale(1, 1, 0.16) };
  for (const [x, z, teeth, turn, deep, color] of GEARS) {
    const r = (teeth * tooth) / 2;
    const m = new Mesh(shapes[teeth], metal.clone());
    m.material.color.set(color);
    m.castShadow = true;
    m.position.set(x, ground(x, z) + r * (1 - deep * 2), z);
    m.rotation.set(0.1, turn, 0.3);
    d.add(m);
    // Only as high as a person, so that nobody can climb up on it.
    for (let k = -r + 0.5; k < r; k += 0.5) {
      const [a, b] = [Math.floor(x + Math.cos(turn) * k), Math.floor(z - Math.sin(turn) * k)];
      const g = ground(a + 0.5, b + 0.5);
      for (let h = 0; h < 5; h++) if (!d.game.grid.solid(a, g + h, b)) d.game.grid.set(a, g + h, b, 'barrier');
    }
  }
  DIALS.forEach(([x, z, turn], n) => {
    const g = new Group();
    const part = (o: Mesh, px: number, py: number, pz: number) => {
      o.position.set(px, py, pz);
      o.castShadow = true;
      g.add(o);
      return o;
    };
    const lambert = (color: string) => new MeshLambertMaterial({ color });
    const disc = (r: number, thick: number) => new CylinderGeometry(r, r, thick, 24).rotateX(Math.PI / 2);
    part(new Mesh(new CylinderGeometry(0.22, 0.28, 2.2, 8), lambert('#55616f')), 0, 0.9, 0);
    part(new Mesh(disc(1.25, 0.34), lambert('#bd8345')), 0, 2.9, 0);
    part(new Mesh(disc(1.05, 0.36), lambert('#fbf4e6')), 0, 2.9, 0.02);
    for (let i = 0; i < 7; i++) {
      const a = -2.2 + (i / 6) * 4.4;
      part(new Mesh(new CylinderGeometry(0.06, 0.06, 0.05, 6).rotateX(Math.PI / 2), lambert(i > 4 ? '#b9532f' : '#26303a')), Math.sin(a) * 0.84, 2.9 + Math.cos(a) * 0.84, 0.21);
    }
    const hand = part(new Mesh(new CylinderGeometry(0.02, 0.07, 0.8, 5).translate(0, 0.34, 0), lambert('#b9532f')), 0, 2.9, 0.24);
    d.moves((_, time) => (hand.rotation.z = Math.sin(time * 0.35 + n * 2) * 1.1 + Math.sin(time * 1.9 + n) * 0.07));
    g.position.set(x, ground(x, z) - 0.2, z);
    g.rotation.set(-0.12, turn, 0.1);
    d.add(g);
    const y = ground(x, z);
    for (let h = 0; h < 4; h++) d.game.grid.set(Math.floor(x), y + h, Math.floor(z), 'barrier');
  });
  // One robot with a lantern at the entrance, as a friendly light in the fog.
  return d.finish([{ color: '#6c86b8', way: [{ x: 111.6, z: 44.4, y: ground(111.6, 44.4) - d.floor, face: [116, 48.5], wait: Infinity, load: 'lantern' }] }]);
}
