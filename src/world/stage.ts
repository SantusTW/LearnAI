/** Camera, light, sky and drawing. */
import {
  AmbientLight, BackSide, BoxGeometry, Color, DirectionalLight, Fog, HemisphereLight, InstancedMesh, Matrix4, Mesh,
  type Material, MeshBasicMaterial, type Object3D, PCFShadowMap, PerspectiveCamera, Scene, ShaderMaterial, SphereGeometry, Texture, Vector3, WebGLRenderer,
} from 'three';
import { makeRng } from '../ai/rng.ts';
import type { Look } from './looks.ts';

const MIST = '#e6e2d8';
const HAZY = new Color(MIST);
const NIGHT = new Color('#2a2233');
const SUN = new Vector3(-0.45, 0.8, 0.42).normalize();
/** In the evening the sun is low, and everything throws long shadows. */
const LOW_SUN = new Vector3(-0.8, 0.36, 0.3).normalize();
const mix = (from: string, to: string, k: number) => new Color(from).lerp(new Color(to), k);
const SUNNY: NonNullable<Look['light']> = { sun: '#fff0d6', bright: 2.3, above: '#dcefff', below: '#c9a983', soft: 1.5 };
const SHADOW_REACH = 34;

/** How far the camera sees, normally and in thick fog. */
const CLEAR = 400;
const BLIND = 14;

export class Stage {
  readonly scene = new Scene();
  readonly camera = new PerspectiveCamera(72, 1, 0.05, CLEAR);
  readonly renderer: WebGLRenderer;
  private readonly light: NonNullable<Look['light']>;
  private readonly sun: DirectionalLight;
  private readonly sky: Mesh;
  private readonly clouds: InstancedMesh | null;
  private readonly look: Look;
  private readonly soft: HemisphereLight;
  private readonly even = new AmbientLight('#fff', 0.25);
  private readonly fog: Fog;
  /** The sky at the horizon right now. */
  private readonly low: Color;
  /** How the current room wants it: thick fog, darkness, and the time of day, all from 0 to 1. */
  private wanted = { mist: 0, dusk: 0, evening: 0 };
  private mist = 0;
  private dusk = 0;
  private evening = 0;
  /** The evening the colours and shadows were last made for. */
  private painted = 0;
  private readonly toSun = SUN.clone();
  private quality: number;
  private readonly over = new AbortController();
  private slow = 0;
  private fast = 0;

  /** `before` draws already: the train brings it along from the world before, and the captured mouse with it. */
  constructor(canvas: HTMLCanvasElement, look: Look, before?: WebGLRenderer) {
    this.look = look;
    this.light = look.light ?? SUNNY;
    this.sun = new DirectionalLight(this.light.sun);
    this.soft = new HemisphereLight(this.light.above, this.light.below);
    this.fog = new Fog(look.horizon, ...look.fog);
    this.low = new Color(look.horizon);
    this.renderer = before ?? new WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    this.quality = before?.getPixelRatio() ?? Math.min(window.devicePixelRatio, 2);
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = PCFShadowMap;
    this.renderer.shadowMap.autoUpdate = false;
    this.scene.fog = this.fog;

    this.scene.add(this.soft, this.even, this.sun, this.sun.target);
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(2048, 2048);
    this.sun.shadow.normalBias = 0.04;
    this.sun.shadow.bias = -0.0004;
    const cam = this.sun.shadow.camera;
    cam.left = cam.bottom = -SHADOW_REACH;
    cam.right = cam.top = SHADOW_REACH;
    cam.near = 1;
    cam.far = 140;

    this.sky = new Mesh(
      new SphereGeometry(300, 24, 16),
      new ShaderMaterial({
        side: BackSide,
        depthWrite: false,
        uniforms: { low: { value: this.low }, middle: { value: new Color(look.haze) }, high: { value: new Color(look.zenith) }, haze: { value: new Color(MIST) }, mist: { value: 0 }, dusk: { value: 0 }, evening: { value: 0 }, sun: { value: this.toSun } },
        vertexShader: 'varying vec3 at; void main() { at = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
        fragmentShader: 'uniform vec3 low; uniform vec3 middle; uniform vec3 high; uniform vec3 haze; uniform float mist; uniform float dusk; uniform float evening; uniform vec3 sun; varying vec3 at; void main() { vec3 way = normalize(at); float h = way.y; vec3 day = mix(mix(low, middle, smoothstep(-0.02, 0.24, h)), high, smoothstep(0.12, 0.8, h)); day += evening * vec3(0.42, 0.2, 0.04) * pow(max(dot(way, sun), 0.0), 7.0); vec3 night = mix(vec3(0.16, 0.12, 0.19), vec3(0.035, 0.05, 0.11), smoothstep(-0.02, 0.4, h)); gl_FragColor = vec4(mix(mix(day, night, dusk), haze, mist), 1.0); \n#include <colorspace_fragment>\n }',
      }),
    );
    this.clouds = look.clouds ? makeClouds() : null;
    this.scene.add(this.sky);
    if (this.clouds) this.scene.add(this.clouds);
    this.resize();
    window.addEventListener('resize', () => this.resize(), { signal: this.over.signal });
  }

  /** Frees everything of this world that the graphics card holds. The renderer stays, for the next one. */
  end(): void {
    this.over.abort();
    this.scene.traverse(free);
    this.scene.clear();
    this.renderer.renderLists.dispose();
  }

  private resize(): void {
    const w = window.innerWidth;
    const h = window.innerHeight;
    this.renderer.setPixelRatio(this.quality);
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
  }

  setViewAngle(degrees: number): void {
    this.camera.fov = degrees;
    this.camera.updateProjectionMatrix();
  }

  /** Set anew with every frame, so it fades away in every other room. */
  mood(mist: number, dusk: number, evening = 0): void {
    this.wanted = { mist, dusk, evening };
  }
  /** How thick the mist is right now, 0 to 1. */
  get misty(): number {
    return this.mist;
  }
  /** How dark the lights around are turned right now, 0 to 1. */
  get dim(): number {
    return Math.min(1, this.dusk + this.evening * 0.45);
  }
  private fade(dt: number): void {
    const near = Math.min(1, dt * 1.6);
    this.mist += (this.wanted.mist - this.mist) * near;
    this.dusk += (this.wanted.dusk - this.dusk) * near;
    this.evening += (this.wanted.evening - this.evening) * near;
    if (Math.abs(this.evening - this.painted) > 0.01) this.paint(this.evening);
    const m = this.mist < 0.004 ? 0 : this.mist;
    const d = this.dusk < 0.004 ? 0 : this.dusk;
    const [from, to] = this.look.fog;
    this.fog.near = from + (0.5 - from) * m;
    this.fog.far = to * (10 / to) ** m;
    this.fog.color.copy(this.low).lerp(NIGHT, d).lerp(HAZY, m);
    // Behind thick fog there is nothing to see, so nothing is drawn there.
    const see = m > 0.97 ? BLIND : CLEAR;
    this.renderer.setClearColor(this.fog.color);
    if (see !== this.camera.far) {
      this.camera.far = see;
      this.camera.updateProjectionMatrix();
    }
    const e = this.evening;
    this.sun.intensity = this.light.bright * (1 - 0.93 * d) * (1 - 0.6 * m) * (1 - 0.3 * e);
    this.soft.intensity = this.light.soft * (1 - 0.62 * d) * (1 - 0.35 * e);
    this.even.intensity = 0.25 + 0.3 * m;
    const { uniforms } = this.sky.material as ShaderMaterial;
    uniforms.mist!.value = m;
    uniforms.dusk!.value = d;
    if (this.clouds) (this.clouds.material as MeshBasicMaterial).opacity = 0.8 * (1 - m) * (1 - 0.85 * d);
  }

  /** Sky, sun and clouds for this time of day. */
  private paint(e: number): void {
    const { look } = this;
    const { evening = look } = look;
    this.painted = e;
    const { uniforms } = this.sky.material as ShaderMaterial;
    uniforms.evening!.value = look.evening && !look.light ? e : 0;
    this.low.copy(mix(look.horizon, evening.horizon, e));
    (uniforms.middle!.value as Color).copy(mix(look.haze, evening.haze, e));
    (uniforms.high!.value as Color).copy(mix(look.zenith, evening.zenith, e));
    // At night, no sunset changes the colour of the light.
    if (!look.light) {
      this.sun.color.copy(mix(this.light.sun, '#ffa467', e));
      this.soft.color.copy(mix(this.light.above, '#c3b2e0', e));
      this.soft.groundColor.copy(mix(this.light.below, '#b9846c', e));
    }
    if (this.clouds) (this.clouds.material as MeshBasicMaterial).color.copy(mix('#fffaf0', '#ffc8ac', e));
    this.toSun.copy(SUN).lerp(look.lowSun ? new Vector3(...look.lowSun).normalize() : LOW_SUN, e).normalize();
    this.sun.position.copy(this.sun.target.position).addScaledVector(this.toSun, 70);
    this.shadowsChanged();
  }

  /** Something moved that throws a shadow. */
  shadowsChanged(): void {
    this.renderer.shadowMap.needsUpdate = true;
  }

  draw(dt: number): void {
    this.fade(dt);
    const eye = this.camera.position;
    this.sky.position.copy(eye);
    if (this.clouds) this.clouds.position.x = ((this.clouds.position.x + dt * 0.5 + 60) % 120) - 60;
    // The shadow area follows the player in steps, so edges do not flicker.
    const grid = 8;
    const tx = Math.round(eye.x / grid) * grid;
    const tz = Math.round(eye.z / grid) * grid;
    if (this.sun.target.position.x !== tx || this.sun.target.position.z !== tz) {
      this.sun.target.position.set(tx, 22, tz);
      this.sun.position.copy(this.sun.target.position).addScaledVector(this.toSun, 70);
      this.shadowsChanged();
    }
    this.renderer.render(this.scene, this.camera);
    this.adapt(dt);
  }

  /** Draw fewer pixels on slow computers, more again when there is room. */
  private adapt(dt: number): void {
    if (dt > 0.25) return;
    this.slow = dt > 1 / 45 ? this.slow + 1 : Math.max(0, this.slow - 1);
    this.fast = dt < 1 / 57 ? this.fast + 1 : 0;
    const best = Math.min(window.devicePixelRatio, 2);
    if (this.slow > 40 && this.quality > 0.6) {
      this.quality = Math.max(0.6, this.quality * 0.8);
      this.slow = 0;
      this.resize();
    } else if (this.fast > 900 && this.quality < best) {
      this.quality = Math.min(best, this.quality * 1.15);
      this.fast = 0;
      this.resize();
    }
  }
}

/** Shapes, pictures and shadows. Whatever is used again later is simply sent to the graphics card once more. */
export function free(o: Object3D): void {
  const { geometry, material, dispose } = o as Partial<Mesh> & { dispose?: () => void };
  geometry?.dispose();
  for (const m of ([] as Material[]).concat(material ?? [])) {
    for (const v of Object.values(m)) if (v instanceof Texture) v.dispose();
    m.dispose();
  }
  // Lights with their shadows, and shapes that are drawn many times at once.
  dispose?.call(o);
}

function makeClouds(): InstancedMesh {
  const rng = makeRng(12);
  const mesh = new InstancedMesh(new BoxGeometry(1, 1, 1), new MeshBasicMaterial({ color: '#fffaf0', fog: false, transparent: true, opacity: 0.8 }), 90);
  const m = new Matrix4();
  for (let i = 0; i < 30; i++) {
    const x = rng() * 360 - 80;
    const z = rng() * 340 - 120;
    const y = 58 + rng() * 16;
    for (let j = 0; j < 3; j++) {
      m.makeScale(7 + rng() * 9, 2.4 + rng() * 1.6, 5 + rng() * 6);
      m.setPosition(x + j * 5 + rng() * 4, y + rng() * 1.8, z + rng() * 5);
      mesh.setMatrixAt(i * 3 + j, m);
    }
  }
  mesh.frustumCulled = false;
  return mesh;
}
