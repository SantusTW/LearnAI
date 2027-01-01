/** Many short words in the world, drawn all at once. Each can have its own place, size and direction. */
import { CanvasTexture, InstancedBufferAttribute, InstancedMesh, Matrix4, MeshBasicMaterial, PlaneGeometry, Quaternion, RepeatWrapping, SRGBColorSpace, Vector3 } from 'three';

const FONT = "'Lexend Variable', system-ui, sans-serif";
const LINE = 85;
const SIDE = 1024;

const facing = (right: Vector3, up: Vector3) => new Quaternion().setFromRotationMatrix(new Matrix4().makeBasis(right, up, right.clone().cross(up)));
/** Directions of writing. All rooms are entered looking along +x. */
export const TURN = {
  /** Lies on the ground, to be read by somebody who walks along +x. */
  ground: facing(new Vector3(0, 0, 1), new Vector3(1, 0, 0)),
  /** Stands and faces the way the player comes from. */
  toEntrance: facing(new Vector3(0, 0, 1), new Vector3(0, 1, 0)),
  /** On the left side of a room, and on the right side. */
  left: new Quaternion(),
  right: facing(new Vector3(-1, 0, 0), new Vector3(0, 1, 0)),
} as const;

export class Letters {
  readonly mesh: InstancedMesh<PlaneGeometry, MeshBasicMaterial>;
  /** Width of every word, if it is one meter high. */
  readonly widths: readonly number[];
  private readonly m = new Matrix4();
  private readonly at = new Vector3();
  private readonly size = new Vector3();

  constructor(words: readonly string[], color = '#26303a') {
    const { texture, where } = write([...new Set(words)]);
    this.widths = words.map((w) => (where.get(w)![2]! * SIDE) / LINE);
    const plane = new PlaneGeometry(1, 1);
    plane.setAttribute('where', new InstancedBufferAttribute(new Float32Array(words.flatMap((w) => where.get(w)!)), 4));
    const ink = new MeshBasicMaterial({ map: texture, transparent: true, color, depthWrite: false });
    ink.onBeforeCompile = (s) => {
      s.vertexShader = 'attribute vec4 where;\n' + s.vertexShader.replace('#include <uv_vertex>', '#include <uv_vertex>\nvMapUv = where.xy + uv * where.zw;');
    };
    this.mesh = new InstancedMesh(plane, ink, words.length);
    this.mesh.frustumCulled = false;
  }

  /** Middle, height of the line, direction, and how wide it may get at most. */
  put(i: number, x: number, y: number, z: number, high: number, turn: Quaternion = TURN.left, widest = Infinity): void {
    const w = this.widths[i]! * high;
    const k = Math.min(1, widest / w);
    this.mesh.setMatrixAt(i, this.m.compose(this.at.set(x, y, z), turn, this.size.set(w * k, high * k, 1)));
    this.mesh.instanceMatrix.needsUpdate = true;
  }
}

/** Writes all words on one picture, and returns where each of them is. */
function write(words: readonly string[]): { texture: CanvasTexture; where: Map<string, number[]> } {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = SIDE;
  const c = canvas.getContext('2d')!;
  c.font = `700 56px ${FONT}`;
  c.textBaseline = 'middle';
  c.fillStyle = '#ffffff';
  const where = new Map<string, number[]>();
  let x = 4;
  let y = 0;
  for (const word of words) {
    const w = c.measureText(word).width;
    if (x + w + 4 > SIDE) {
      x = 4;
      y += LINE;
    }
    if (y + LINE > SIDE) throw new Error('Too many words for one picture.');
    c.fillText(word, x, y + LINE / 2);
    where.set(word, [x / SIDE, 1 - (y + LINE) / SIDE, w / SIDE, LINE / SIDE]);
    x += w + 12;
  }
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.anisotropy = 4;
  return { texture, where };
}

/** A strip of paper with words that go on and on. Returns the picture and its length, if it is one meter high. */
export function paperStrip(words: string, back = '#fbf4e6', color = '#26303a'): { texture: CanvasTexture; long: number } {
  const canvas = document.createElement('canvas');
  const c = canvas.getContext('2d')!;
  const font = `700 62px ${FONT}`;
  c.font = font;
  canvas.width = Math.ceil(c.measureText(words + '  ').width);
  canvas.height = 128;
  c.fillStyle = back;
  c.fillRect(0, 0, canvas.width, 128);
  c.font = font;
  c.textBaseline = 'middle';
  c.fillStyle = color;
  c.fillText(words, 0, 66);
  // Holes along both edges, as in the paper of old printers.
  c.fillStyle = '#cfc4ad';
  for (let x = 12; x < canvas.width; x += 32) for (const y of [11, 117]) c.fillRect(x, y - 4, 9, 9);
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.wrapS = RepeatWrapping;
  texture.anisotropy = 4;
  return { texture, long: canvas.width / 128 };
}
