/** The city around the film studio of chapter 4, at night: houses with lit windows, stars, a hill with big letters, searchlights. Nothing here can be touched. */
import { BoxGeometry, ConeGeometry, DoubleSide, Group, Mesh, MeshBasicMaterial, MeshLambertMaterial, type Object3D } from 'three';
import { makeRng } from '../ai/rng.ts';
import { text } from '../text/lang.ts';
import { Boxes } from './boxes.ts';
import { TRACK } from './countryside.ts';
import { LOW } from './land.ts';
import { Outdoors } from './outdoors.ts';
import { Sign } from './signs.ts';

const GROUND = LOW - 0.08;
/** The part in the middle belongs to the studio. */
const LOT = { x0: 2, x1: 162, z0: 10, z1: 88 } as const;
const WINDOWS = ['#ffd98a', '#ffe7b0', '#ffc07a', '#9fd6ff', '#ffb3d0'];

export class Skyline extends Outdoors {
  constructor(scene: Object3D, still: boolean) {
    super(scene, still);
    this.stars();
    this.city();
    this.hill();
    this.searchlights();
    this.railway();
  }

  /** It is night all the time, so lamps are always warm. */
  override update(dt: number, dusk: number): void {
    super.update(dt, 0.45 + dusk * 0.3);
  }

  private stars(): void {
    const rng = makeRng(4);
    const b = new Boxes();
    for (let i = 0; i < 420; i++) {
      const a = rng() * Math.PI * 2;
      const up = 0.14 + rng() ** 1.4 * 1.3;
      const s = 0.45 + rng() ** 4 * 1.1;
      b.add(80 + Math.cos(a) * Math.cos(up) * 270, LOW + Math.sin(up) * 270, 48 + Math.sin(a) * Math.cos(up) * 270, s, s, s, ['#ffffff', '#d6ddff', '#ffe9c9'][i % 3]!);
    }
    // The moon, as everything here, is made of boxes.
    b.add(150, LOW + 128, -165, 17, 9, 9, '#fff3cf');
    b.add(150, LOW + 128, -165, 9, 17, 9, '#fff3cf');
    b.add(150, LOW + 128, -165, 13.6, 13.6, 9, '#fff3cf');
    this.scene.add(b.build(new MeshBasicMaterial({ fog: false })));
  }

  private city(): void {
    const rng = makeRng(19);
    const walls = new Boxes();
    const lights = new Boxes();
    walls.add(80, GROUND - 0.5, 48, 900, 1, 800, '#2f3152');
    // Streets with lamps, seen from above as dots of light.
    for (let i = 0; i < 150; i++) {
      const [x, z] = [rng() * 420 - 130, rng() * 400 - 150];
      if (x > LOT.x0 - 8 && x < LOT.x1 + 8 && z > LOT.z0 - 8 && z < LOT.z1 + 8) continue;
      lights.add(x, GROUND + 3.4, z, 0.5, 0.5, 0.5, '#ffd28a');
    }
    const colors = ['#3c3f6b', '#46406f', '#37486f', '#4d4470', '#33385f'];
    for (let i = 0; i < 190; i++) {
      const a = rng() * Math.PI * 2;
      const far = 1 + rng() * 1.25;
      const [x, z] = [80 + Math.cos(a) * 118 * far, 48 + Math.sin(a) * 82 * far];
      if (Math.abs(x - TRACK) < 12) continue;
      const near = Math.max(0, 1.5 - far);
      const [w, d, h] = [8 + rng() * 9, 8 + rng() * 9, 9 + rng() ** 2 * 44 - near * 10];
      const high = Math.max(7, h);
      walls.add(x, GROUND + high / 2, z, w, high, d, colors[i % 5]!);
      if (rng() > 0.6) walls.add(x, GROUND + high + 1.4, z, w * 0.5, 2.8, d * 0.5, colors[(i + 2) % 5]!);
      // Windows on the two sides that look to the studio.
      for (let up = 3; up < high - 1.5; up += 3) for (let k = 0; k < 4; k++) {
        if (rng() > 0.45) continue;
        const c = WINDOWS[Math.floor(rng() ** 2 * 5)]!;
        const s = z < 48 ? 1 : -1;
        if (k < 3) lights.add(x + (k - 1) * w * 0.29, GROUND + up, z + s * (d / 2 + 0.05), w * 0.15, 1.3, 0.1, c);
        else lights.add(x + (x < 80 ? 1 : -1) * (w / 2 + 0.05), GROUND + up, z + (rng() - 0.5) * d * 0.6, 0.1, 1.3, d * 0.16, c);
      }
    }
    this.scene.add(walls.build(), lights.build(new MeshBasicMaterial()));
  }

  /** As in the old film cities: a hill, and the name of the place on it in letters as big as houses. */
  private hill(): void {
    const b = new Boxes();
    const rng = makeRng(6);
    for (let i = 0; i < 26; i++) {
      const x = -70 + i * 13 + rng() * 8;
      const steps = 4 + Math.round(Math.sin((i / 25) * Math.PI) * 4);
      for (let s = 0; s < steps; s++) b.add(x, GROUND + 4 + s * 7, -150 - s * 9 + rng() * 6, 46 - s * 3, 8, 46, ['#2b2e57', '#30325d', '#272a50'][(i + s) % 3]!);
    }
    this.scene.add(b.build());
    const name = new Sign(112, 15, text.four.way.hill, { color: '#fff6e0', max: 0.86, weight: 700 }, 9);
    name.position.set(74, GROUND + 52, -122);
    name.material.fog = false;
    this.scene.add(name);
  }

  private searchlights(): void {
    const places = [[-34, -46, 0.16], [66, -70, -0.13], [186, -36, 0.11], [214, 100, -0.17], [-30, 128, 0.14]] as const;
    const material = new MeshBasicMaterial({ color: '#dfe6ff', transparent: true, opacity: 0.1, side: DoubleSide, depthWrite: false, fog: false });
    for (const [i, [x, z, speed]] of places.entries()) {
      const g = new Group();
      const beam = new Mesh(new ConeGeometry(9, 170, 20, 1, true).rotateX(Math.PI).translate(0, 85, 0), material);
      g.add(beam, new Mesh(new BoxGeometry(3, 2, 3), new MeshLambertMaterial({ color: '#55616f' })));
      g.position.set(x, GROUND + 1, z);
      this.scene.add(g);
      this.moving.push((t) => g.rotation.set(Math.sin(t * speed + i) * 0.42 + (z < 48 ? 0.1 : -0.1), 0, Math.cos(t * speed * 1.3 + i * 2) * 0.5));
    }
  }

  /** It comes out of the city, and ends at the platform. */
  private railway(): void {
    const b = new Boxes();
    b.add(TRACK, LOW - 0.1, 158, 4, 0.14, 250, '#4a4a6a');
    for (const dx of [-0.8, 0.8]) b.add(TRACK + dx, LOW + 0.1, 158, 0.16, 0.16, 250, '#9aa4c8');
    for (let z = 34; z < 282; z += 1.5) b.add(TRACK, LOW - 0.02, z, 2.8, 0.1, 0.5, '#5d4a55');
    b.add(TRACK, LOW + 0.7, 32.6, 3, 0.5, 0.5, '#b9532f');
    for (const dx of [-1.1, 1.1]) b.add(TRACK + dx, LOW + 0.2, 32.4, 0.3, 1.2, 0.5, '#47525f');
    this.scene.add(b.build());
  }
}
