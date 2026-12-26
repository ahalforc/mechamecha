import * as THREE from 'three';
import { DEFAULT_LOOK, paintAt, parentPath, type Blueprint, type Livery, type Look, type ResolvedNode, type Slot } from '#engine';
import { LAYER } from '../engine/assembly/unit.ts';
import { MAX_ROWS, PaletteTexture } from '../engine/render/palette.ts';
import { PATTERNS, PixelPipeline, RenderShared, type FrameInput } from '../engine/render/pipeline.ts';
import { COMMON, FULLSCREEN_VERT } from '../engine/render/shaders.ts';
import { DecalAtlas, makePanelTexture } from '../engine/render/textures.ts';
import { hazeGlsl, sectors, type Sector } from '../content/sectors.ts';
import { wildlife } from '../content/wildlife.ts';
import type { Actor } from './actor.ts';
import { repaint, townMaterial } from './ground.ts';
import { isSoftware } from './pace.ts';
import { ROW } from './rows.ts';
import { Skins } from './skin.ts';
import { Sprites } from './sprites.ts';

export { ROW };

export interface Light { pos: THREE.Vector3; radius: number; color: THREE.Vector3 }

/**
 * The paint of one machine: its rows in the palette, its camouflage and its stencils. The engine expects a single unit on
 * screen, so these are handed to the shader part by part.
 */
export interface Coat {
  readonly livery: Livery;
  readonly decals: DecalAtlas;
  readonly rows: number[];
  rowOf(n: ResolvedNode): number;
  color(slot: Slot): THREE.Vector3;
}
export interface Coated { coat?: Coat }

const RAD = Math.PI / 180;
const sight = new THREE.Matrix4();

const plain = (hex: string): Livery => ({ colors: Object.fromEntries(['primary', 'secondary', 'tertiary', 'trim', 'frame', 'joint', 'steel', 'dark', 'gold', 'glass', 'glow', 'energy', 'heat', 'hazard', 'white', 'light'].map((s) => [s, hex])), pattern: 'none', patternAmount: 0, circuit: 0, wear: 0, grime: 0, shadow: hex });
const FLASH = plain('#ffffff'), HURT = plain('#ff4a3a');

/** The renderer for a world: one scene, one camera, and land that fades into the sky. */
export class View {
  readonly renderer: THREE.WebGLRenderer;
  readonly shared: RenderShared;
  readonly pipeline: PixelPipeline;
  /** For land, water and houses. */
  readonly town: THREE.RawShaderMaterial;
  /** Creatures, machines and trees closer to the camera than this are not drawn. */
  private readonly cut = { value: 0 };
  readonly palette = new PaletteTexture();
  readonly decals = new DecalAtlas();
  readonly scene = new THREE.Scene();
  readonly camera = new THREE.PerspectiveCamera(52, 1, 0.1, 3000);
  readonly sprites: Sprites;
  /** Draws all machines and monsters. */
  readonly skins: Skins;
  private cast = new Set<Actor>();
  private frustum = new THREE.Frustum();
  look: Look = { ...DEFAULT_LOOK, pixel: 2, lightFollow: false, floor: true, vignette: 0.35, grain: 0.3, bloom: 0.85, rim: 1.15 };
  sector: Sector = sectors[0]!;
  time = 0;
  /** Size of the canvas in CSS pixels. */
  readonly css = new THREE.Vector2(1, 1);
  private out = new THREE.Vector2(1, 1);
  private spare = Array.from({ length: MAX_ROWS - ROW.free }, (_, i) => ROW.free + i);
  /** Rows of machines that are gone. Their debris still wears them for a while. */
  private retired: { rows: number[]; at: number }[] = [];
  private fog: THREE.Mesh<THREE.BufferGeometry, THREE.RawShaderMaterial>;
  private temporary: (Light & { age: number; life: number })[] = [];
  private seen = new THREE.Vector3();

  constructor(readonly canvas: HTMLCanvasElement) {
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: false, powerPreference: 'high-performance' });
    if (!this.renderer.getContext().getExtension('EXT_color_buffer_float')) throw new Error('This GPU is missing EXT_color_buffer_float, which the pixel renderer needs.');
    this.software = this.driver();
    this.steady();
    this.shared = new RenderShared(this.renderer, makePanelTexture());
    this.pipeline = new PixelPipeline(this.shared);
    const { shared } = this, shadow = shared.renderShadow.bind(shared);
    shared.renderShadow = (scene, f) => { if (!this.late) shadow(scene, f); };
    this.dress();
    this.town = townMaterial(this.shared.hull, this.cut);
    this.skins = new Skins(this.scene, this.shared.hull, this.shared.shadowMat, this.cut);
    [FLASH, HURT, this.sector.ground, ...wildlife.map((w) => w.livery)].forEach((l, i) => this.palette.setRow(i, l));
    this.sprites = new Sprites(this.shared);
    this.fog = this.makeFog();
    this.scene.matrixWorldAutoUpdate = false;
    this.scene.add(this.sprites.object, this.fog);
    new ResizeObserver(() => this.resize()).observe(canvas);
    this.resize();
  }

  /** True if there is no graphics card at work, or the browser does not use it. Then all of this is done by the processor. */
  readonly software: boolean;
  private driver() {
    const gl = this.renderer.getContext(), info = gl.getExtension('WEBGL_debug_renderer_info');
    return isSoftware(String(gl.getParameter(info ? info.UNMASKED_RENDERER_WEBGL : gl.RENDERER)));
  }

  /**
   * What the shaders read as `flat` is the same on all corners of a triangle here. WebGL wants it from the last corner, but
   * Direct3D only knows the first, and has to send every triangle through an extra stage to make up for it.
   */
  private steady() {
    const ext = this.renderer.getContext().getExtension('WEBGL_provoking_vertex') as { provokingVertexWEBGL(mode: number): void; FIRST_VERTEX_CONVENTION_WEBGL: number } | null;
    ext?.provokingVertexWEBGL(ext.FIRST_VERTEX_CONVENTION_WEBGL);
  }

  /** Bigger pixels are fewer pixels, and shadows that come a frame or two late are hard to notice. */
  private plain = false;
  get simple() { return this.plain; }
  set simple(on: boolean) { if (on === this.plain) return; this.plain = on; this.look.pixel = !on ? 2 : this.software ? 4 : 3; this.resize(); }
  private turn = 0;
  /** The shadows of the last frame are good enough for this one. */
  private late = false;

  /** Every part brings its own camouflage, circuit traces and stencils. Land and small monsters go without. */
  private dress() {
    const { hull } = this.shared, before = hull.onBeforeRender as (...a: unknown[]) => void, u = hull.uniforms;
    hull.onBeforeRender = ((...a: unknown[]) => {
      before(...a);
      const coat = ((a[4] as THREE.Object3D).userData.inst as Coated | undefined)?.coat, l = coat?.livery;
      u.uPatternAmt!.value = l?.patternAmount ?? 0;
      u.uPattern!.value = l ? Math.max(0, PATTERNS.indexOf(l.pattern as (typeof PATTERNS)[number])) : 0;
      u.uCircuit!.value = l?.circuit ?? 0.8;
      u.uWear!.value = l?.wear ?? 0.35;
      u.uGrime!.value = l?.grime ?? 0.4;
      u.uDecal!.value = (coat?.decals ?? this.decals).texture;
    }) as typeof hull.onBeforeRender;
  }

  private makeFog() {
    const g = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3));
    const v = <T,>(value: T) => ({ value });
    const mesh = new THREE.Mesh(g, new THREE.RawShaderMaterial({
      name: 'fog', glslVersion: THREE.GLSL3, vertexShader: FULLSCREEN_VERT, transparent: true, depthTest: false, depthWrite: false,
      blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendEquation: THREE.AddEquation,
      uniforms: { uG0: this.shared.fx.uG0, uRes: this.shared.fx.uRes, uSky: v(0), uNear: v(60), uFar: v(220), uR: v(new THREE.Vector3()), uU: v(new THREE.Vector3()), uF: v(new THREE.Vector3()), uHalf: v(new THREE.Vector2()), uEye: v(0) },
      fragmentShader: /* glsl */ `
        ${COMMON}
        uniform sampler2D uG0; uniform vec2 uRes, uHalf; uniform float uNear, uFar, uEye; uniform int uSky; uniform vec3 uR, uU, uF; out vec4 o;
        ${sectors.map(hazeGlsl).join('\n')}
        void main(){
          float z = texelFetch(uG0, ivec2(gl_FragCoord.xy), 0).w; if (z <= 0.) discard;
          vec2 n = gl_FragCoord.xy / uRes * 2. - 1.; vec3 d = uF + uR * n.x * uHalf.x + uU * n.y * uHalf.y;
          float y = uEye + d.y * z, f = smoothstep(uNear, uFar, length(d) * z); f = f * f * .35 + f * .65;
          f = max(f, smoothstep(uNear * .3, uFar * .8, z) * smoothstep(9., -3., y) * .55); // thicker in the hollows
          f = min(1., floor(f * 14. + bayer4(gl_FragCoord.xy)) / 14.); if (f <= 0.) discard;
          vec3 c = ${sectors.map((s, i) => `uSky == ${i} ? haze_${s.id}(d) : `).join('')}vec3(0.);
          o = vec4(c * f, f);
        }`,
    }));
    Object.assign(mesh, { frustumCulled: false, matrixAutoUpdate: false, matrixWorldAutoUpdate: false, renderOrder: -100 });
    mesh.layers.set(LAYER.fx);
    return mesh;
  }

  /** Mixes the paint for a build. At most `most` rows, so that one very colourful machine leaves some for the others. */
  coat(bp: Blueprint, root: ResolvedNode, most = 24): Coat {
    const { palette } = this, used: number[] = [], byPath = new Map<string, number>(), decals = new DecalAtlas();
    const row = (paint: Partial<Record<string, string>>, or: number) => {
      const n = used.length < most ? this.takeRow() : undefined;
      if (n === undefined) return or;
      palette.setRow(n, bp.livery, paint);
      used.push(n);
      return n;
    };
    const base = row({}, ROW.ground);
    decals.draw(bp.number, bp.name, bp.emblem);
    return {
      livery: bp.livery, decals, rows: used, color: (slot) => palette.color(slot, base),
      // Paint flows down: a part wears its parent's colours, with its own on top.
      rowOf: (n) => {
        const inherited = n.path === '' ? base : byPath.get(parentPath(n.path)) ?? base, own = n.node.paint && Object.keys(n.node.paint).length;
        const r = own ? row(paintAt(root, n.path), inherited) : inherited;
        byPath.set(n.path, r);
        return r;
      },
    };
  }

  private takeRow() {
    while (this.retired.length && (this.retired[0]!.at < this.time || !this.spare.length)) this.spare.push(...this.retired.shift()!.rows);
    return this.spare.shift();
  }

  /** Gives the rows of a coat back once nothing wears them any more. */
  strip(coat: Coat) {
    this.retired.push({ rows: coat.rows.splice(0), at: this.time + 6 });
    coat.decals.texture.dispose();
  }

  setSector(s: Sector) {
    this.sector = s;
    Object.assign(this.look, { background: s.id, lightYaw: s.sun[0], lightPitch: s.light });
    this.palette.setRow(ROW.ground, s.ground);
    this.palette.setRow(ROW.town, s.town);
    this.town.uniforms.uLit!.value = s.lit;
  }
  /** Streets, parks and beaches, as `Plan.paint` made them. */
  setGround(paint: Uint8Array) { repaint(this.town, paint); }

  setFog(near: number, far: number) { this.fog.material.uniforms.uNear!.value = near; this.fog.material.uniforms.uFar!.value = far; }

  /** An actor comes on, or goes off for good. */
  enter(a: Actor) { this.cast.add(a); this.scene.add(a.glow); }
  leave(a: Actor) { this.cast.delete(a); this.scene.remove(a.glow); }

  private stage() {
    const { cast, camera, frustum } = this;
    for (const a of cast) a.show(null);
    this.skins.flush();
    frustum.setFromProjectionMatrix(sight.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
    for (const a of cast) a.show(frustum);
  }

  /** A light that goes out by itself. */
  spark(pos: THREE.Vector3, radius: number, color: THREE.Vector3, life = 0.25) {
    if (this.temporary.length < 40) this.temporary.push({ pos: pos.clone(), radius, color: color.clone(), age: 0, life });
  }

  /**
   * `reach` is how far shadows go. The box they are drawn in moves in whole texels, or their edges would crawl along with
   * the camera.
   */
  private shade(at: THREE.Vector3, reach: number) {
    const { lightYaw, lightPitch } = this.look, yaw = lightYaw * RAD, pitch = lightPitch * RAD, { center } = this.bounds;
    const z = new THREE.Vector3(Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch));
    const x = new THREE.Vector3(0, 1, 0.001).cross(z).normalize(), y = z.clone().cross(x), texel = (reach * 1.08 * 2) / 2048;
    center.set(0, 0, 0);
    for (const a of [x, y, z]) center.addScaledVector(a, Math.round(at.dot(a) / texel) * texel);
    this.bounds.radius = reach;
    return this.bounds;
  }
  private bounds = new THREE.Sphere();

  render(dt: number, f: { lights: Light[]; focus: THREE.Vector3; shade: number; scale: number; power: number; selected: number; clear?: { near: number; mine: object } }) {
    this.time += dt;
    this.temporary = this.temporary.filter((l) => (l.age += dt) < l.life);
    const { camera, look, seen } = this, e = camera.matrixWorld.elements, u = this.fog.material.uniforms;
    seen.set(e[12]!, e[13]!, e[14]!);
    const t = Math.tan((camera.fov * Math.PI) / 360);
    u.uR!.value.set(e[0], e[1], e[2]); u.uU!.value.set(e[4], e[5], e[6]); u.uF!.value.set(-e[8]!, -e[9]!, -e[10]!);
    u.uHalf!.value.set(t * camera.aspect, t); u.uEye!.value = e[13]; u.uSky!.value = sectors.indexOf(this.sector);
    this.sprites.close.value = f.scale < 2 ? 1.7 : 0;
    this.cut.value = f.clear?.near ?? 0; this.skins.mine = f.clear?.mine;
    this.sprites.update(dt);
    this.sprites.flush();
    this.stage();
    // The shader takes twelve lights, so the ones that matter most from here win.
    const worth = (l: Light) => (l.radius * l.color.length()) / (12 + l.pos.distanceTo(seen));
    const lights = [...f.lights, ...this.temporary.map((l) => ({ pos: l.pos, radius: l.radius, color: l.color.clone().multiplyScalar((1 - l.age / l.life) ** 1.5) }))].sort((a, b) => worth(b) - worth(a)).slice(0, 12);
    const input: FrameInput = {
      look, time: this.time, palette: this.palette, decals: this.decals, selected: f.selected, hovered: 0, lights, bounds: this.shade(f.focus, f.shade), scale: f.scale,
      floorY: -1e3, floorOn: 0.3, deck: { ring: 1, cell: 1 }, livery: this.sector.ground, power: f.power, panelScale: 1, viewYaw: 0,
    };
    this.late = this.plain && this.turn++ % 3 > 0;
    this.pipeline.render(this.scene, camera, input, this.out);
  }

  resize() {
    const w = this.canvas.clientWidth || 1, h = this.canvas.clientHeight || 1, dpr = Math.min(3, window.devicePixelRatio || 1);
    this.css.set(w, h);
    this.renderer.setPixelRatio(1);
    this.out.set(Math.round(w * dpr), Math.round(h * dpr));
    this.renderer.setSize(this.out.x, this.out.y, false);
    // Whole device pixels per art pixel, or edges go uneven.
    const k = Math.max(1, Math.round(this.look.pixel * dpr));
    this.pipeline.zoom = k;
    this.pipeline.setSize(Math.ceil(this.out.x / k), Math.ceil(this.out.y / k));
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
  }

  /** Where a point of the world is on the canvas, in CSS pixels. `z` above 1 is behind the camera. */
  project(p: THREE.Vector3, target = new THREE.Vector3()) {
    target.copy(p).project(this.camera);
    return target.set((target.x * 0.5 + 0.5) * this.css.x, (0.5 - target.y * 0.5) * this.css.y, target.z);
  }
}

export const sunDirection = (s: Sector) => new THREE.Vector3(Math.sin(s.sun[0] * RAD), 0, Math.cos(s.sun[0] * RAD));
