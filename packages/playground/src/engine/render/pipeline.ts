import * as THREE from 'three';
import { reportShader } from './problems.ts';
import { LAYER } from '../assembly/unit.ts';
import { SLOTS, SLOT_SURFACE } from '../model/slots.ts';
import type { PaletteTexture } from './palette.ts';
import type { DecalAtlas } from './textures.ts';
import {
  BACKGROUNDS, BLUR_FRAG, BRIGHT_FRAG, COMPOSE_FRAG, FULLSCREEN_VERT, GRADE_FRAG, HULL_FRAG, HULL_VERT, PRESENT_FRAG, SHADOW_FRAG, backgroundGlsl,
} from './shaders.ts';

export const PATTERNS = ['none', 'splinter', 'tiger', 'digital', 'bands', 'blotch', 'lattice'] as const;

/** Everything about the look that is not part of a unit. Shown in the VISUAL tab. */
export interface Look {
  /** Size of one art pixel in CSS pixels. */
  pixel: number;
  outline: number;
  dither: number;
  ao: number;
  rim: number;
  gloss: number;
  panels: number;
  bloom: number;
  levels: number;
  contrast: number;
  saturation: number;
  film: 'cel' | 'pc98' | 'phosphor' | 'gameboy';
  scan: number;
  grain: number;
  chroma: number;
  curve: number;
  vignette: number;
  background: string;
  floor: boolean;
  lightYaw: number;
  lightPitch: number;
  /** Key light turns with the camera, so every side stays readable. */
  lightFollow: boolean;
}

export const DEFAULT_LOOK: Look = {
  pixel: 2.5, outline: 1, dither: 0.2, ao: 1, rim: 0.8, gloss: 1, panels: 1, bloom: 0.8, levels: 26, contrast: 1.06, saturation: 1.05,
  film: 'cel', scan: 0.25, grain: 0.5, chroma: 0.6, curve: 0, vignette: 0.55, background: 'void', floor: true, lightYaw: 38, lightPitch: 46, lightFollow: true,
};

/** Film stocks with the dither that suits them: cel paint is flat, 16 colours need the pattern. */
export const FILMS: Record<Look['film'], { label: string; dither: number }> = {
  cel: { label: 'CEL 1994', dither: 0.2 }, pc98: { label: '16 COLOUR', dither: 0.6 }, phosphor: { label: 'PHOSPHOR', dither: 0.35 }, gameboy: { label: 'HANDHELD', dither: 0.6 },
};

/** NEC PC-98 style 16 colour set, tuned dark. */
const PC98 = ['#05060a', '#10142a', '#1d2c52', '#2f5488', '#5b8fb8', '#b6dcec', '#f4f7ee', '#2a1530', '#5a2350', '#a83a5c', '#e8785a', '#f6c37a', '#173a3a', '#2c7a66', '#6ad09a', '#6b6c7c'];
const GAMEBOY = ['#081410', '#1d3a2c', '#4a7a4e', '#a9cf7d'];

export interface FrameInput {
  look: Look;
  time: number;
  palette: PaletteTexture;
  decals: DecalAtlas;
  selected: number;
  hovered: number;
  lights: { pos: THREE.Vector3; radius: number; color: THREE.Vector3 }[];
  /** Unit bounds, used to fit the shadow map and scale screen-space effects. */
  bounds: THREE.Sphere;
  scale: number;
  floorY: number;
  floorOn: number;
  /** Radius of the ring on the deck and size of its grid cells. */
  deck: { ring: number; cell: number };
  livery: { pattern: string; patternAmount: number; circuit: number; wear: number; grime: number };
  power: number;
  panelScale: number;
  /** Camera yaw in degrees, for a light that follows the view. */
  viewYaw: number;
  /** Sub-pixel offset left over from snapping the camera to the art-pixel grid. */
  sub?: THREE.Vector2;
}

const hexVec = (h: string) => { const n = parseInt(h.slice(1), 16); return new THREE.Vector3(((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255); };

const SHADOW_SIZE = 2048;

/** GPU resources that do not depend on resolution, shared by the main view and thumbnails. */
export class RenderShared {
  readonly hull: THREE.RawShaderMaterial;
  readonly shadowMat: THREE.RawShaderMaterial;
  readonly shadow: THREE.WebGLRenderTarget;
  readonly lightCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  readonly shadowMatrix = new THREE.Matrix4();
  readonly lightDir = new THREE.Vector3(0.5, 0.7, 0.6).normalize();
  /** Uniforms read by every effect material. */
  readonly fx = {
    uG0: { value: null as THREE.Texture | null },
    uTime: { value: 0 },
    uRes: { value: new THREE.Vector2(1, 1) },
    uPower: { value: 1 },
  };
  /** One retired material per effect shader, so its compiled program stays alive between edits. */
  readonly warm = new Map<string, THREE.Material>();

  constructor(readonly renderer: THREE.WebGLRenderer, panel: THREE.Texture) {
    renderer.debug.onShaderError = reportShader;
    this.shadow = new THREE.WebGLRenderTarget(SHADOW_SIZE, SHADOW_SIZE, { format: THREE.RedFormat, type: THREE.FloatType, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter });
    this.hull = new THREE.RawShaderMaterial({
      glslVersion: THREE.GLSL3, vertexShader: HULL_VERT, fragmentShader: HULL_FRAG,
      uniforms: {
        uPanel: { value: panel }, uDecal: { value: null }, uShadow: { value: this.shadow.texture }, uShadowMat: { value: this.shadowMatrix },
        uSurf: { value: new Float32Array(SLOTS.flatMap((s) => [...SLOT_SURFACE[s]])) }, // plain numbers, or three would unpack vectors for every mesh
        uPart: { value: 0 }, uRow: { value: 0 }, uTime: { value: 0 }, uFlipDecal: { value: 0 },
        uPanelAmt: { value: 1 }, uPanelScale: { value: 1 }, uCircuit: { value: 1 }, uWear: { value: 0 }, uGrime: { value: 0 }, uPatternAmt: { value: 0 }, uPower: { value: 1 },
        uPattern: { value: 0 }, uLight: { value: this.lightDir },
      },
    });
    const u = this.hull.uniforms;
    this.hull.onBeforeRender = ((_r: unknown, _s: unknown, _c: unknown, _g: unknown, object: THREE.Object3D) => {
      const inst = object.userData.inst as { index: number; row: number } | undefined;
      u.uPart!.value = inst?.index ?? 0;
      u.uRow!.value = inst?.row ?? 0;
      u.uFlipDecal!.value = object.matrixWorld.determinant() < 0 ? 1 : 0;
      this.hull.uniformsNeedUpdate = true;
    }) as typeof this.hull.onBeforeRender;
    this.shadowMat = new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: HULL_VERT, fragmentShader: SHADOW_FRAG, side: THREE.DoubleSide });
  }

  /** Renders the shadow map for one scene. */
  renderShadow(scene: THREE.Scene, f: FrameInput) {
    const { look, bounds } = f;
    const yaw = ((look.lightYaw + (look.lightFollow ? f.viewYaw : 0)) * Math.PI) / 180, pitch = (look.lightPitch * Math.PI) / 180;
    this.lightDir.set(Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch));
    const r = bounds.radius * 1.08, cam = this.lightCam;
    cam.left = cam.bottom = -r; cam.right = cam.top = r;
    cam.near = 0; cam.far = r * 4;
    cam.position.copy(bounds.center).addScaledVector(this.lightDir, r * 2);
    cam.up.set(0, 1, 0.001);
    cam.lookAt(bounds.center);
    cam.updateMatrixWorld();
    cam.updateProjectionMatrix();
    cam.layers.set(LAYER.hull);
    this.shadowMatrix.set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1).multiply(cam.projectionMatrix).multiply(cam.matrixWorldInverse);
    const old = scene.overrideMaterial;
    scene.overrideMaterial = this.shadowMat;
    this.renderer.setRenderTarget(this.shadow);
    this.renderer.setClearColor(0xffffff, 1);
    this.renderer.clear();
    this.renderer.render(scene, cam);
    scene.overrideMaterial = old;
  }
}

/** One full-screen triangle and a material. */
class Pass {
  readonly mat: THREE.RawShaderMaterial;
  private static scene = new THREE.Scene();
  private static cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  private static mesh: THREE.Mesh | null = null;
  constructor(frag: string, uniforms: Record<string, THREE.IUniform>) {
    this.mat = new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: FULLSCREEN_VERT, fragmentShader: frag, uniforms, depthTest: false, depthWrite: false });
  }
  get u() { return this.mat.uniforms; }
  run(r: THREE.WebGLRenderer, target: THREE.WebGLRenderTarget | null) {
    if (!Pass.mesh) {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3));
      Pass.mesh = new THREE.Mesh(g, this.mat);
      Pass.mesh.frustumCulled = false;
      Pass.scene.add(Pass.mesh);
    }
    Pass.mesh.material = this.mat;
    r.setRenderTarget(target);
    r.render(Pass.scene, Pass.cam);
  }
}

const v = <T,>(value: T) => ({ value });

/** Renders a scene at art resolution and presents it with hard pixels. */
export class PixelPipeline {
  width = 0;
  height = 0;
  /** Real pixels per art pixel. */
  zoom = 1;
  readonly gbuffer: THREE.WebGLRenderTarget;
  private color: THREE.WebGLRenderTarget;
  private graded: THREE.WebGLRenderTarget;
  private blooms: [THREE.WebGLRenderTarget, THREE.WebGLRenderTarget][];
  private compose: Pass;
  private bright = new Pass(BRIGHT_FRAG, { tSrc: v(null), uKnee: v(0.92) });
  private blur = new Pass(BLUR_FRAG, { tSrc: v(null), uDir: v(new THREE.Vector2()) });
  private grade: Pass;
  private present: Pass;

  constructor(private shared: RenderShared) {
    const near = { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter } as const;
    this.gbuffer = new THREE.WebGLRenderTarget(1, 1, { count: 3, type: THREE.FloatType, ...near, depthBuffer: true });
    this.gbuffer.textures[1]!.type = THREE.HalfFloatType;
    this.gbuffer.textures[2]!.type = THREE.UnsignedByteType;
    this.color = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: false });
    this.graded = new THREE.WebGLRenderTarget(1, 1, { ...near, depthBuffer: false });
    const soft = { type: THREE.HalfFloatType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: false } as const;
    this.blooms = [0, 1, 2].map(() => [new THREE.WebGLRenderTarget(1, 1, soft), new THREE.WebGLRenderTarget(1, 1, soft)]);
    this.compose = new Pass(COMPOSE_FRAG(backgroundGlsl()), {
      tG0: v(this.gbuffer.textures[0]), tG1: v(this.gbuffer.textures[1]), tG2: v(this.gbuffer.textures[2]), tRamp: v(null),
      uShadow: v(shared.shadow.texture), uShadowMat: v(shared.shadowMatrix), uLight: v(shared.lightDir), uRimDir: v(new THREE.Vector3()),
      uAccent: v(new THREE.Vector3()), uAccent2: v(new THREE.Vector3()), uRes: v(new THREE.Vector2()), uTime: v(0),
      uCamPos: v(new THREE.Vector3()), uCamR: v(new THREE.Vector3()), uCamU: v(new THREE.Vector3()), uCamF: v(new THREE.Vector3()), uHalf: v(new THREE.Vector2()), uOrtho: v(0),
      uDither: v(0), uOutline: v(1), uAo: v(1), uRim: v(1), uGloss: v(1), uSelected: v(0), uHovered: v(0), uFloor: v(0), uFloorOn: v(1), uScale: v(1), uRing: v(1), uCell: v(1), uTurn: v(0), uPower: v(1),
      uBg: v(0), uLightCount: v(0), uLightPos: v(Array.from({ length: 12 }, () => new THREE.Vector4())), uLightCol: v(Array.from({ length: 12 }, () => new THREE.Vector3())),
    });
    this.grade = new Pass(GRADE_FRAG, {
      tSrc: v(this.color.texture), tB0: v(this.blooms[0]![0].texture), tB1: v(this.blooms[1]![0].texture), tB2: v(this.blooms[2]![0].texture), uRes: v(new THREE.Vector2()),
      uBloom: v(1), uLevels: v(24), uContrast: v(1), uSaturation: v(1), uMode: v(0), uPal: v(Array.from({ length: 16 }, () => new THREE.Vector3())), uPalN: v(16), uTint: v(new THREE.Vector3(1, 1, 1)),
    });
    this.present = new Pass(PRESENT_FRAG, {
      tSrc: v(this.graded.texture), uRes: v(new THREE.Vector2()), uView: v(new THREE.Vector2()), uOut: v(new THREE.Vector2()), uSub: v(new THREE.Vector2()),
      uScan: v(0), uGrain: v(0), uChroma: v(0), uVignette: v(0), uTime: v(0), uCurve: v(0),
    });
  }

  setSize(w: number, h: number) {
    w = Math.max(16, Math.round(w)); h = Math.max(16, Math.round(h));
    if (w === this.width && h === this.height) return;
    this.width = w; this.height = h;
    this.gbuffer.setSize(w, h);
    this.color.setSize(w, h);
    this.graded.setSize(w, h);
    this.blooms.forEach((pair, i) => pair.forEach((t) => t.setSize(Math.max(2, w >> (i + 1)), Math.max(2, h >> (i + 1)))));
  }

  /** Draws the frame. `out` is the canvas size in real pixels; null stops at the low-res image (see readFrame). */
  render(scene: THREE.Scene, camera: THREE.PerspectiveCamera | THREE.OrthographicCamera, f: FrameInput, out: THREE.Vector2 | null) {
    const { shared, compose } = this;
    const r = shared.renderer;
    const { look } = f;
    r.autoClear = false;

    const h = shared.hull.uniforms;
    h.uDecal!.value = f.decals.texture;
    h.uTime!.value = f.time;
    h.uPanelAmt!.value = look.panels;
    h.uPanelScale!.value = f.panelScale;
    h.uCircuit!.value = f.livery.circuit;
    h.uWear!.value = f.livery.wear;
    h.uGrime!.value = f.livery.grime;
    h.uPatternAmt!.value = f.livery.patternAmount;
    h.uPattern!.value = Math.max(0, PATTERNS.indexOf(f.livery.pattern as (typeof PATTERNS)[number]));
    h.uPower!.value = f.power;

    shared.renderShadow(scene, f);

    camera.layers.set(LAYER.hull);
    r.setRenderTarget(this.gbuffer);
    r.setClearColor(0x000000, 0);
    r.clear();
    r.render(scene, camera);

    const u = compose.u;
    const e = camera.matrixWorld.elements;
    u.uCamR!.value.set(e[0], e[1], e[2]);
    u.uCamU!.value.set(e[4], e[5], e[6]);
    u.uCamF!.value.set(-e[8]!, -e[9]!, -e[10]!);
    u.uCamPos!.value.set(e[12], e[13], e[14]);
    if (camera instanceof THREE.PerspectiveCamera) {
      const t = Math.tan((camera.fov * Math.PI) / 360);
      u.uHalf!.value.set(t * camera.aspect, t);
      u.uOrtho!.value = 0;
    } else {
      u.uHalf!.value.set((camera.right - camera.left) / 2 / camera.zoom, (camera.top - camera.bottom) / 2 / camera.zoom);
      u.uOrtho!.value = 1;
    }
    // The rim light rides with the camera so there is always an edge to read.
    u.uRimDir!.value.copy(u.uCamR!.value).multiplyScalar(-0.75).addScaledVector(u.uCamU!.value, 0.55).addScaledVector(u.uCamF!.value, 0.35).normalize();
    u.tRamp!.value = f.palette.texture;
    f.palette.color('glow', 0, u.uAccent!.value);
    f.palette.color('hazard', 0, u.uAccent2!.value);
    u.uRes!.value.set(this.width, this.height);
    u.uTime!.value = f.time;
    u.uDither!.value = look.dither;
    u.uOutline!.value = look.outline;
    u.uAo!.value = look.ao;
    u.uRim!.value = look.rim;
    u.uGloss!.value = look.gloss;
    u.uSelected!.value = f.selected || -1;
    u.uHovered!.value = f.hovered || -1;
    u.uFloor!.value = f.floorY;
    u.uFloorOn!.value = look.floor ? f.floorOn : 0;
    u.uScale!.value = f.scale;
    u.uRing!.value = f.deck.ring;
    u.uCell!.value = f.deck.cell;
    u.uBg!.value = Math.max(0, Object.keys(BACKGROUNDS).indexOf(look.background));
    const n = Math.min(12, f.lights.length);
    u.uLightCount!.value = n;
    for (let i = 0; i < n; i++) {
      const l = f.lights[i]!;
      u.uLightPos!.value[i].set(l.pos.x, l.pos.y, l.pos.z, l.radius);
      u.uLightCol!.value[i].copy(l.color);
    }
    compose.run(r, this.color);

    shared.fx.uG0.value = this.gbuffer.textures[0]!;
    shared.fx.uTime.value = f.time;
    shared.fx.uRes.value.set(this.width, this.height);
    shared.fx.uPower.value = f.power;
    camera.layers.set(LAYER.fx);
    r.setRenderTarget(this.color);
    r.render(scene, camera);
    camera.layers.set(LAYER.hull);

    let src: THREE.Texture = this.color.texture;
    this.blooms.forEach(([a, b], i) => {
      if (i === 0) { this.bright.u.tSrc!.value = src; this.bright.run(r, a); }
      else { this.blur.u.tSrc!.value = src; this.blur.u.uDir!.value.set(0, 0); this.blur.run(r, a); }
      for (let k = 0; k < 2; k++) {
        this.blur.u.tSrc!.value = a.texture; this.blur.u.uDir!.value.set((1 + k * 0.6) / a.width, 0); this.blur.run(r, b);
        this.blur.u.tSrc!.value = b.texture; this.blur.u.uDir!.value.set(0, (1 + k * 0.6) / a.height); this.blur.run(r, a);
      }
      src = a.texture;
    });

    const g = this.grade.u;
    g.uBloom!.value = look.bloom;
    g.uLevels!.value = look.levels;
    g.uContrast!.value = look.contrast;
    g.uSaturation!.value = look.saturation;
    g.uMode!.value = look.film === 'pc98' || look.film === 'gameboy' ? 1 : look.film === 'phosphor' ? 2 : 0;
    const pal = look.film === 'gameboy' ? GAMEBOY : PC98;
    g.uPalN!.value = pal.length;
    pal.forEach((c, i) => g.uPal!.value[i].copy(hexVec(c)));
    f.palette.color('glow', 0, g.uTint!.value);
    this.grade.run(r, this.graded);
    if (!out) return;

    const p = this.present.u;
    p.uRes!.value.set(this.width, this.height);
    p.uOut!.value.copy(out);
    p.uView!.value.copy(out).divideScalar(this.zoom);
    p.uSub!.value.copy(f.sub ?? new THREE.Vector2());
    p.uTime!.value = f.time;
    p.uScan!.value = look.scan;
    p.uGrain!.value = look.grain;
    p.uChroma!.value = look.chroma;
    p.uVignette!.value = look.vignette;
    p.uCurve!.value = look.curve;
    this.present.run(r, null);
  }

  /** Part index under a low-res pixel, 0 for none. */
  pick(x: number, y: number): number {
    const buf = new Uint16Array(4);
    if (x < 0 || y < 0 || x >= this.width || y >= this.height) return 0;
    this.shared.renderer.readRenderTargetPixels(this.gbuffer, x, y, 1, 1, buf, undefined, 1);
    return Math.round(THREE.DataUtils.fromHalfFloat(buf[3]!));
  }

  /** The finished low-res frame as RGBA bytes, bottom row first. */
  readFrame() {
    const data = new Uint8Array(this.width * this.height * 4);
    this.shared.renderer.readRenderTargetPixels(this.graded, 0, 0, this.width, this.height, data);
    return data;
  }
}
