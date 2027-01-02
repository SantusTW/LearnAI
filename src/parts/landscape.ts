/** The land that goes by outside the train. Far hills move slowly, trees faster, and poles at the track very fast. */
import { BackSide, BoxGeometry, Group, Mesh, MeshBasicMaterial, MeshLambertMaterial } from 'three';
import { makeRng } from '../ai/rng.ts';
import { Swarm } from '../world/boxes.ts';

export interface Land { sky: string; ground: string; hills: readonly string[]; crowns: readonly string[]; sea?: string }
const DAY: Land = { sky: '#bfe0e2', ground: '#9dbb78', hills: ['#a9c79a', '#9abf9a', '#b5cfa0'], crowns: ['#7ba067', '#6d9159', '#eab7ae', '#8aa95c'] };
const MORNING: Land = { sky: '#f8dcc0', ground: '#a8bd84', hills: ['#c9b9a6', '#bdb5a8', '#d3c3a8'], crowns: ['#8aa870', '#7c9a62', '#eab7ae', '#98b068'] };
/** On the way from this chapter to the next one: day, evening, early morning, winter. */
export const ON_THE_WAY: Record<1 | 2 | 3 | 4 | 5, Land> = {
  1: DAY,
  2: { ...DAY, sea: '#63b0c2' },
  3: { sky: '#eaa88f', ground: '#6f7c63', hills: ['#8a7f86', '#7d7685', '#96848a'], crowns: ['#56704f', '#4c6348', '#9a6f74', '#617650'], sea: '#7d8fa6' },
  4: MORNING,
  5: { sky: '#cfdfe8', ground: '#eef3f4', hills: ['#dde7ec', '#d0dde4', '#e6edf0'], crowns: ['#f4f8f9', '#dfe9ec', '#5f8a6a', '#e8eff1'] },
};
/** Around the station of each chapter. The first one lies inside the machine, so there is only the tunnel. */
export const AT_STATION: Record<number, Land | null> = {
  1: null,
  2: DAY,
  3: { ...DAY, sky: '#f3dcc4', sea: '#63b0c2' },
  4: { sky: '#33386b', ground: '#3d4a4f', hills: ['#2b2f5c', '#30356a', '#272b55'], crowns: ['#47605a', '#3f5650', '#5a5070', '#4a645a'] },
  5: { ...DAY, sky: '#cfe3ea' },
  6: { sky: '#cdeaf0', ground: '#a9d07e', hills: ['#a8cf96', '#98c492', '#bcd8a2'], crowns: ['#7fb064', '#8fbc6c', '#f2c3cf', '#f0dd8a'] },
};
const TREES = 46;

export class Landscape {
  readonly group = new Group();
  private readonly moving: ((way: number) => void)[] = [];

  /** `mid` is the middle of the wagon, and `z` its aisle. */
  constructor(look: Land, { mid, floor, z: Z }: { mid: number; floor: number; z: number }, seed: number) {
    const { group } = this;
    const flat = (color: string) => new MeshBasicMaterial({ color, fog: false });
    const sky = new Mesh(new BoxGeometry(220, 120, 200), new MeshBasicMaterial({ color: look.sky, side: BackSide, fog: false }));
    sky.position.set(mid, floor + 20, Z);
    const ground = new Mesh(new BoxGeometry(220, 1, 200), flat(look.ground));
    ground.position.set(mid, floor - 2.6, Z);
    group.add(sky, ground);
    const wrap = (at: number, way: number, long: number) => mid + long / 2 - ((((way - at) % long) + long) % long);
    // To the harbour and away from it, the sea lies on the left. The land stays on the right.
    const coast = look.sea !== undefined;
    if (look.sea) {
      const sea = new Mesh(new BoxGeometry(220, 1, 100), flat(look.sea));
      sea.position.set(mid, floor - 2.5, Z - 62);
      const sand = new Mesh(new BoxGeometry(220, 1, 3), flat('#e3d0ab'));
      sand.position.set(mid, floor - 2.45, Z - 13);
      group.add(sea, sand);
      const foam = Array.from({ length: 26 }, (_, i) => ({ at: i * 8.3, z: -17 - ((i * 37) % 70), w: 3 + (i % 4) * 2 }));
      const white = new Swarm(foam.map(() => '#eaf6f4'), new MeshBasicMaterial({ fog: false }));
      this.moving.push((way) => foam.forEach((f, i) => white.put(i, wrap(f.at, way * 3.4, 216), floor - 1.96, Z + f.z, f.w, 0.06, 0.3)));
      group.add(white.mesh);
    }
    const rng = makeRng(77 + seed);
    const side = (near: number) => (coast || rng() > 0.5 ? 1 : -1) * near;
    const hills = Array.from({ length: 22 }, () => ({ at: rng() * 220, z: side(60 + rng() * 25), w: 26 + rng() * 30, h: 10 + rng() * 16 }));
    const far = new Swarm(hills.map((_, i) => look.hills[i % 3]!), new MeshBasicMaterial({ fog: false }));
    const trees = Array.from({ length: TREES }, () => ({ at: rng() * 180, z: side(13 + rng() * 32), h: 2.5 + rng() * 2.5 }));
    const crowns = new Swarm(trees.map((_, i) => look.crowns[i % 4]!), new MeshLambertMaterial());
    const trunks = new Swarm(trees.map(() => '#a5784a'), new MeshLambertMaterial());
    const poles = new Swarm(Array.from({ length: 8 }, () => '#8d6247'), new MeshLambertMaterial());
    this.moving.push((way) => {
      hills.forEach((h, i) => far.put(i, wrap(h.at, way * 1.2, 220), floor - 3 + h.h / 2, Z + h.z, h.w, h.h, 20));
      trees.forEach((tree, i) => {
        const at = wrap(tree.at, way * 6, 180);
        trunks.put(i, at, floor - 2 + tree.h / 2, Z + tree.z, 0.9, tree.h, 0.9);
        crowns.put(i, at, floor - 2 + tree.h + 1.2, Z + tree.z, 4, 3.4, 4);
      });
      for (let i = 0; i < 8; i++) poles.put(i, wrap(i * 11, way * 9, 88), floor + 1.5, Z + 8.5, 0.3, 8, 0.3);
    });
    group.add(far.mesh, trunks.mesh, crowns.mesh, poles.mesh);
  }

  /** How far the train has come. */
  move(way: number): void {
    for (const m of this.moving) m(way);
  }
}
