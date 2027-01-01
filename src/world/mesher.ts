/** Turns blocks into triangles: only outside faces, with soft shading in the corners. */
import { BufferAttribute, BufferGeometry, Color, Group, Mesh, MeshLambertMaterial } from 'three';
import { BLOCK_LIST } from './blocks.ts';
import { CHUNK, type Grid } from './grid.ts';

/** For each side: outward direction, and the two directions that span the face. */
const SIDES = [
  { n: [1, 0, 0], u: [0, 0, -1], v: [0, 1, 0], o: [1, 0, 1] },
  { n: [-1, 0, 0], u: [0, 0, 1], v: [0, 1, 0], o: [0, 0, 0] },
  { n: [0, 1, 0], u: [1, 0, 0], v: [0, 0, -1], o: [0, 1, 1] },
  { n: [0, -1, 0], u: [1, 0, 0], v: [0, 0, 1], o: [0, 0, 0] },
  { n: [0, 0, 1], u: [1, 0, 0], v: [0, 1, 0], o: [0, 0, 1] },
  { n: [0, 0, -1], u: [-1, 0, 0], v: [0, 1, 0], o: [1, 0, 0] },
] as const;
const CORNERS = [[0, 0], [1, 0], [1, 1], [0, 1]] as const;
const CORNER_LIGHT = [0.62, 0.76, 0.88, 1];

const colors = BLOCK_LIST.map((b) => b && { top: new Color(b.top), side: new Color(b.side) });

function buildChunk(grid: Grid, cx: number, cz: number): BufferGeometry | null {
  const pos: number[] = [];
  const nor: number[] = [];
  const col: number[] = [];
  const idx: number[] = [];
  const x1 = Math.min((cx + 1) * CHUNK, grid.sx);
  const z1 = Math.min((cz + 1) * CHUNK, grid.sz);
  for (let y = 0; y < grid.sy; y++) for (let z = cz * CHUNK; z < z1; z++) for (let x = cx * CHUNK; x < x1; x++) {
    if (!grid.visible(x, y, z)) continue;
    const paint = colors[grid.get(x, y, z)]!;
    for (const { n, u, v, o } of SIDES) {
      const nx = x + n[0];
      const ny = y + n[1];
      const nz = z + n[2];
      if (grid.visible(nx, ny, nz)) continue;
      const c = n[1] === 1 ? paint.top : paint.side;
      const base = pos.length / 3;
      const light: number[] = [];
      for (const [cu, cv] of CORNERS) {
        pos.push(x + o[0] + u[0] * cu + v[0] * cv, y + o[1] + u[1] * cu + v[1] * cv, z + o[2] + u[2] * cu + v[2] * cv);
        nor.push(...n);
        const su = cu * 2 - 1;
        const sv = cv * 2 - 1;
        const a = grid.visible(nx + u[0] * su, ny + u[1] * su, nz + u[2] * su);
        const b = grid.visible(nx + v[0] * sv, ny + v[1] * sv, nz + v[2] * sv);
        const d = grid.visible(nx + u[0] * su + v[0] * sv, ny + u[1] * su + v[1] * sv, nz + u[2] * su + v[2] * sv);
        const l = CORNER_LIGHT[a && b ? 0 : 3 - (Number(a) + Number(b) + Number(d))]!;
        light.push(l);
        col.push(c.r * l, c.g * l, c.b * l);
      }
      // Split along the brighter diagonal, otherwise corner shading looks torn.
      if (light[0]! + light[2]! >= light[1]! + light[3]!) idx.push(base, base + 1, base + 2, base, base + 2, base + 3);
      else idx.push(base + 1, base + 2, base + 3, base + 1, base + 3, base);
    }
  }
  if (idx.length === 0) return null;
  const g = new BufferGeometry();
  g.setAttribute('position', new BufferAttribute(new Float32Array(pos), 3));
  g.setAttribute('normal', new BufferAttribute(new Float32Array(nor), 3));
  g.setAttribute('color', new BufferAttribute(new Float32Array(col), 3));
  g.setIndex(idx);
  g.computeBoundingSphere();
  return g;
}

/** Plain colours get a little grain and a faint edge, so single blocks can be told apart. */
function blockMaterial(): MeshLambertMaterial {
  const m = new MeshLambertMaterial({ vertexColors: true });
  m.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vAt; varying vec3 vSide;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvAt = position; vSide = normal;');
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', `#include <common>
        varying vec3 vAt; varying vec3 vSide;
        float grain(vec3 p) { p = fract(p * vec3(0.1031, 0.1030, 0.0973)); p += dot(p, p.yxz + 33.33); return fract((p.x + p.y) * p.z); }`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        float far = length(vViewPosition);
        vec3 inPos = vAt - vSide * 0.01;
        float speck = grain(floor(inPos * 8.0) + 7.0) - 0.5;
        float whole = grain(floor(inPos) + 3.0) - 0.5;
        vec3 f = abs(fract(vAt) - 0.5) * (1.0 - abs(vSide));
        float edge = smoothstep(0.465, 0.5, max(f.x, max(f.y, f.z)));
        diffuseColor.rgb *= 1.0 + speck * 0.09 * smoothstep(26.0, 4.0, far) + whole * 0.055 - edge * 0.10 * smoothstep(34.0, 6.0, far);`);
  };
  return m;
}

export class BlockMeshes {
  readonly group = new Group();
  private readonly grid: Grid;
  private readonly chunks = new Map<string, Mesh>();
  private readonly material = blockMaterial();

  constructor(grid: Grid) {
    this.grid = grid;
  }

  /** Redraw what changed. Returns true if anything did. */
  update(): boolean {
    if (this.grid.dirty.size === 0) return false;
    for (const key of this.grid.dirty) {
      const [cx, cz] = key.split(',').map(Number) as [number, number];
      if (cx < 0 || cz < 0) continue;
      const old = this.chunks.get(key);
      const geometry = buildChunk(this.grid, cx, cz);
      if (old) {
        old.geometry.dispose();
        this.group.remove(old);
        this.chunks.delete(key);
      }
      if (geometry) {
        const mesh = new Mesh(geometry, this.material);
        mesh.castShadow = true;
        mesh.receiveShadow = true;
        this.group.add(mesh);
        this.chunks.set(key, mesh);
      }
    }
    this.grid.dirty.clear();
    return true;
  }
}
