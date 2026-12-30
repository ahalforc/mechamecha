import * as THREE from 'three';
import { LAYER } from '../assembly/unit.ts';
import { HULL_VERT } from '../render/shaders.ts';
import { CameraRig, type Angle } from './camera.ts';

const SIZE = 64;

/**
 * Finds out how well a part can be seen from a number of angles. Draws the scene once per angle,
 * thumbnail-sized and side by side, with part numbers for colours, and counts pixels.
 */
export class Scout {
  private cam = new CameraRig();
  private target = new THREE.WebGLRenderTarget(SIZE, SIZE, { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter });
  private material = new THREE.RawShaderMaterial({
    glslVersion: THREE.GLSL3, vertexShader: HULL_VERT, side: THREE.DoubleSide, uniforms: { uPart: { value: 0 } },
    fragmentShader: /* glsl */ `precision highp float; uniform float uPart; out vec4 o; void main(){ o = vec4(uPart / 255., 0., 0., 1.); }`,
  });

  constructor(private renderer: THREE.WebGLRenderer) {
    this.cam.minHeight = 0.01;
    this.cam.maxHeight = 1e4;
    this.material.onBeforeRender = ((_r: unknown, _s: unknown, _c: unknown, _g: unknown, object: THREE.Object3D) => {
      this.material.uniforms.uPart!.value = (object.userData.inst as { index: number } | undefined)?.index ?? 0;
      this.material.uniformsNeedUpdate = true;
    }) as typeof this.material.onBeforeRender;
  }

  /** Pixels covered by part number `index` from each angle, with the camera framing `points`. */
  count(scene: THREE.Scene, points: readonly THREE.Vector3[], index: number, angles: readonly Angle[], lens: { flat: number; fov: number }): number[] {
    const { renderer, target, cam } = this, old = scene.overrideMaterial;
    target.setSize(SIZE * angles.length, SIZE);
    renderer.setRenderTarget(target);
    renderer.setClearColor(0, 0);
    renderer.clear();
    scene.overrideMaterial = this.material;
    angles.forEach((angle, i) => {
      Object.assign(cam.goal, angle, lens);
      cam.fit(points, SIZE * 0.55, SIZE * 0.55, SIZE);
      cam.snap();
      cam.update(0, 1, SIZE, SIZE);
      cam.active.layers.set(LAYER.hull);
      target.viewport.set(i * SIZE, 0, SIZE, SIZE);
      renderer.setRenderTarget(target);
      renderer.render(scene, cam.active);
    });
    scene.overrideMaterial = old;
    const width = SIZE * angles.length, pixels = new Uint8Array(width * SIZE * 4), counts = angles.map(() => 0);
    renderer.readRenderTargetPixels(target, 0, 0, width, SIZE, pixels);
    for (let i = 0; i < width * SIZE; i++) if (pixels[i * 4] === index) counts[Math.floor((i % width) / SIZE)]!++;
    renderer.setRenderTarget(null);
    return counts;
  }
}
