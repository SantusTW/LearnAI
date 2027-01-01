/** The people of the town: who they are can be seen from their hair and hats. The crowd is drawn with few pieces. */
import { BoxGeometry, type BufferGeometry, Group, Mesh, MeshLambertMaterial } from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { painted } from '../world/hall.ts';
import { box } from './parts.ts';

type Piece = readonly [x: number, y: number, z: number, w: number, h: number, d: number, color: string];
/** What everybody has on: the colour of the clothes, and everything above and in front of the face. */
export interface Dress {
  coat: string;
  skin: string;
  more: readonly Piece[];
}
const hair = (c: string, long = false): Piece[] => [[0, 1.27, -0.02, 0.98, 0.26, 1.06, c], [0, 1.02, -0.5, 0.98, long ? 0.9 : 0.5, 0.12, c], ...(long ? [-1, 1].map((s): Piece => [s * 0.48, 0.92, -0.12, 0.12, 0.72, 0.8, c]) : [])];
const cap = (c: string): Piece[] => [[0, 1.32, 0, 0.94, 0.24, 0.98, c], [0, 1.24, 0.6, 0.8, 0.07, 0.36, c]];
const SKINS = ['#f0c9a4', '#c98d62', '#8d5b3f', '#e8b48c'];

/** The six groups of the town meeting, and a few more. */
export const DRESSES = {
  nurses: { coat: '#e9f3f4', skin: SKINS[1]!, more: [...hair('#3b2a24'), [0, 1.44, 0.1, 0.6, 0.2, 0.5, '#ffffff'], [0, 1.45, 0.36, 0.2, 0.06, 0.03, '#d0453a'], [0, 1.45, 0.36, 0.06, 0.2, 0.03, '#d0453a']] },
  old: { coat: '#a583b5', skin: SKINS[0]!, more: [...hair('#eef0f2'), [-0.22, 0.9, 0.56, 0.3, 0.3, 0.03, '#edc35a'], [0.22, 0.9, 0.56, 0.3, 0.3, 0.03, '#edc35a']] },
  far: { coat: '#4a9c95', skin: SKINS[2]!, more: [...hair('#1f1a1c'), [0, 0.58, 0.46, 0.96, 0.16, 0.16, '#edc35a']] },
  shops: { coat: '#d0714f', skin: SKINS[3]!, more: [...hair('#8a5f34'), [0, 0.5, 0.515, 0.66, 0.6, 0.05, '#fbf4e6']] },
  parents: { coat: '#6c86b8', skin: SKINS[0]!, more: [...hair('#c98d3a', true)] },
  young: { coat: '#8aa95c', skin: SKINS[1]!, more: cap('#d0453a') },
  olga: { coat: '#fbf4e6', skin: SKINS[0]!, more: [...hair('#b9653a'), [0, 1.52, 0, 0.84, 0.36, 0.84, '#ffffff'], [0, 1.36, 0, 0.92, 0.12, 0.92, '#e9e4d8'], [0, 0.5, 0.515, 0.7, 0.6, 0.05, '#d9a08a']] },
  mayor: { coat: '#3d4f78', skin: SKINS[3]!, more: [...hair('#6b6f78'), [0, 1.5, 0, 1.16, 0.08, 1.16, '#26303a'], [0, 1.76, 0, 0.78, 0.5, 0.78, '#26303a'], [0, 1.58, 0, 0.8, 0.12, 0.8, '#9a3038'], [0, 0.69, 0.55, 0.46, 0.1, 0.06, '#6b6f78'], [0, 0.4, 0.53, 0.6, 0.08, 0.06, '#edc35a'], [0, 0.28, 0.54, 0.22, 0.22, 0.07, '#edc35a']] },
  doctor: { coat: '#ffffff', skin: SKINS[2]!, more: [...hair('#2a2224', true), [0, 0.42, 0.53, 0.1, 0.36, 0.05, '#55616f'], [0, 0.26, 0.55, 0.18, 0.18, 0.05, '#9aa4b0']] },
  sailor: { coat: '#3d6f86', skin: SKINS[0]!, more: [...cap('#fbf4e6'), [0, 0.5, 0.52, 0.96, 0.1, 0.04, '#fbf4e6'], [0, 0.3, 0.52, 0.96, 0.1, 0.04, '#fbf4e6']] },
  student: { coat: '#edc35a', skin: SKINS[3]!, more: [...hair('#26303a'), [-0.22, 0.9, 0.56, 0.3, 0.3, 0.03, '#47525f'], [0.22, 0.9, 0.56, 0.3, 0.3, 0.03, '#47525f']] },
  couple: { coat: '#c98da4', skin: SKINS[0]!, more: hair('#eef0f2', true) },
  judge: { coat: '#26303a', skin: SKINS[3]!, more: [[0, 1.3, -0.02, 1.02, 0.34, 1.1, '#f3efe8'], [-0.5, 0.86, -0.1, 0.16, 0.9, 0.8, '#f3efe8'], [0.5, 0.86, -0.1, 0.16, 0.9, 0.8, '#f3efe8'], [0, 0.44, 0.53, 0.34, 0.4, 0.05, '#fbf4e6']] },
  // The two experts from the radio. Both still wear their headphones.
  ada: { coat: '#d9566b', skin: SKINS[1]!, more: [...hair('#2a1f22', true), [-0.22, 0.9, 0.56, 0.32, 0.3, 0.03, '#fbf4e6'], [0.22, 0.9, 0.56, 0.32, 0.3, 0.03, '#fbf4e6'], [0, 1.44, 0, 1.14, 0.1, 0.24, '#26303a'], [-0.56, 1, 0, 0.14, 0.42, 0.42, '#edc35a'], [0.56, 1, 0, 0.14, 0.42, 0.42, '#edc35a']] },
  theo: { coat: '#3d8a84', skin: SKINS[2]!, more: [...hair('#8b8f96'), [0, 0.64, 0.5, 0.7, 0.24, 0.12, '#8b8f96'], [0, 1.44, 0, 1.14, 0.1, 0.24, '#26303a'], [-0.56, 1, 0, 0.14, 0.42, 0.42, '#6c86b8'], [0.56, 1, 0, 0.14, 0.42, 0.42, '#6c86b8']] },
} as const satisfies Record<string, Dress>;
export type Who = keyof typeof DRESSES;

/** Clothes and hair for somebody who walks and speaks: a `Figure` in the colour of the coat. */
export function dressOf(who: Who): Mesh[] {
  const { skin, more } = DRESSES[who];
  return [[0, 0.88, 0.02, 0.94, 0.62, 1.01, skin] as Piece, ...more].map(([x, y, z, w, h, d, c]) => {
    const m = box(w, h, d, c);
    m.position.set(x, y, z);
    return m;
  });
}
/** What the Copycat wears: ears, a mask and whiskers. */
export function catLook(): Mesh[] {
  const part = (w: number, h: number, d: number, c: string, x: number, y: number, z: number) => {
    const m = box(w, h, d, c);
    m.position.set(x, y, z);
    return m;
  };
  return [
    ...[-1, 1].flatMap((s) => [
      part(0.3, 0.34, 0.16, '#5d4a80', s * 0.3, 1.34, 0), part(0.14, 0.16, 0.18, '#ffb3d0', s * 0.3, 1.32, 0.01),
      ...[-0.05, 0.05].map((y) => part(0.3, 0.025, 0.025, '#fbf4e6', s * 0.5, 0.68 + y, 0.54)),
    ]),
    part(0.94, 0.34, 0.06, '#26203a', 0, 0.9, 0.49), part(0.12, 0.1, 0.08, '#ffb3d0', 0, 0.7, 0.53),
    part(0.14, 0.14, 0.7, '#5d4a80', 0.2, 0.5, -0.8), part(0.14, 0.5, 0.14, '#5d4a80', 0.2, 0.75, -1.1),
  ];
}

const shape = (pieces: readonly Piece[]): BufferGeometry => mergeGeometries(pieces.map(([x, y, z, w, h, d, c]) => painted(new BoxGeometry(w, h, d).translate(x, y, z), c)));
const face: Piece[] = [-0.22, 0.22].flatMap((x): Piece[] => [[x, 0.92, 0.535, 0.18, 0.2, 0.03, '#fbf8f0'], [x, 0.91, 0.55, 0.08, 0.1, 0.03, '#26303a']]);
const material = new MeshLambertMaterial({ vertexColors: true });
const shapes = new Map<Who, { body: BufferGeometry; arm: BufferGeometry }>();

/** Somebody in a crowd. One arm can go up. Looks along +z. */
export class Townsperson {
  readonly group = new Group();
  private readonly arm = new Group();
  /** 0 is down, 1 is up. */
  private now = 0;
  up = false;
  private readonly seed = Math.random() * 7;

  readonly who: Who;

  constructor(who: Who, size = 0.95) {
    this.who = who;
    let s = shapes.get(who);
    if (!s) {
      const { coat, skin, more } = DRESSES[who];
      s = {
        body: shape([[0, 0.5, 0, 0.9, 0.5, 1, coat], [0, 0.9, 0.01, 0.9, 0.56, 1, skin], ...face, [0, 0.7, 0.53, 0.26, 0.05, 0.03, '#8a4a3a'], [-0.26, 0.13, 0, 0.28, 0.26, 0.4, '#47525f'], [0.26, 0.13, 0, 0.28, 0.26, 0.4, '#47525f'], ...more]),
        arm: shape([[0, -0.2, 0, 0.17, 0.5, 0.2, coat], [0, -0.5, 0, 0.18, 0.16, 0.2, skin]]),
      };
      shapes.set(who, s);
    }
    const body = new Mesh(s.body, material);
    const other = new Mesh(s.arm, material);
    other.position.set(-0.54, 0.68, 0);
    this.arm.position.set(0.54, 0.68, 0);
    this.arm.add(new Mesh(s.arm, material));
    this.group.add(body, other, this.arm);
    this.group.traverse((m) => (m.castShadow = true));
    this.group.scale.setScalar(size);
  }
  put(x: number, y: number, z: number, yaw: number): this {
    this.group.position.set(x, y, z);
    this.group.rotation.y = yaw;
    return this;
  }
  /** Runs with every frame. `calm` for people who want less movement. */
  update(dt: number, time: number, calm: boolean): void {
    const to = Number(this.up);
    if (this.now !== to) this.now = Math.abs(to - this.now) < dt * 3.4 ? to : this.now + Math.sign(to - this.now) * dt * 3.4;
    this.arm.rotation.z = this.now * (Math.PI - 0.16) + (this.up && !calm ? Math.sin(time * 5 + this.seed) * 0.1 : 0);
  }
}
