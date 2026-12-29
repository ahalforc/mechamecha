import * as THREE from 'three';
import { BACKGROUNDS } from '#engine';
import { galaxies, type Planet } from '../content/planets.ts';
import { LAYER } from '../engine/assembly/unit.ts';
import type { RenderShared } from '../engine/render/pipeline.ts';
import { COMMON, FULLSCREEN_VERT } from '../engine/render/shaders.ts';
import { place } from './sphere.ts';

/**
 * Everything around a planet: stars, the sun, moons and rings where they really are, the air as a shell that one can see
 * from below, from above and from the side, clouds in it, and the night that goes around with the sun. It is drawn over
 * the finished picture, since all of it lies between the camera and the land, or behind both.
 */

/** Behind the land there is nothing. This has to be known before the pipeline is made. */
export const SPACE = 'space';
BACKGROUNDS[SPACE] = { label: 'Space', glsl: 'vec3 bg_space(vec2 frag, vec3 ro, vec3 rd, float by){ return vec3(0.); }' };

/** How high the clouds are. */
export const DECK = 175;
const MOONS = 3, STEPS = 8;

const FRAG = /* glsl */ `
${COMMON}
uniform sampler2D uG0, uG1; uniform vec2 uRes, uHalf; uniform vec3 uR, uU, uF, uEye, uCenter, uSun, uZenith, uHaze, uGlow, uCloud, uSunCol, uSunLow, uStormCol, uNebA, uNebB, uBand, uRingN, uRingCol, uWarpCol;
uniform mat3 uToSky, uToGlobe; uniform float uBall, uThick, uHigh, uSight, uClouds, uSunSize, uStars, uAurora, uTime, uStorm, uGloom, uFlash, uPicked, uWarp, uSeed, uNightly;
uniform vec4 uMoon[${MOONS}]; uniform vec3 uMoonCol[${MOONS}]; uniform vec2 uRing;
out vec4 o;

float puffs(vec3 p){ return noise3(p) * .58 + noise3(p * 2.7 + 5.) * .28 + noise3(p * 6.3 - 3.) * .14; }
vec2 shell(vec3 ro, vec3 rd, float r){ float b = dot(ro, rd), d = b * b - dot(ro, ro) + r * r; if (d < 0.) return vec2(1e9, -1e9); d = sqrt(d); return vec2(-b - d, -b + d); }

vec3 heavens(vec3 s, float px, float by){
  float milk = exp(-pow(dot(s, uBand) * 2.6, 2.)), n = noise3(s * 2.4 + uSeed) * .55 + noise3(s * 5.7 - uSeed) * .3 + noise3(s * 13.) * .15;
  vec3 c = uNebA * smoothstep(.42, .85, n) * (.12 + milk) * .62 + uNebB * smoothstep(.5, .9, noise3(s * 3.3 - uSeed * 2.) * .7 + n * .35) * (.08 + milk * .6) * .55;
  c = floor(c * 22. + by) / 22.;
  vec3 a = abs(s); vec2 q; float face;
  if (a.x > a.y && a.x > a.z) { q = s.yz / a.x; face = s.x > 0. ? 1. : 2.; } else if (a.y > a.z) { q = s.xz / a.y; face = s.y > 0. ? 3. : 4.; } else { q = s.xy / a.z; face = s.z > 0. ? 5. : 6.; }
  for (int k = 0; k < 3; k++) {
    float fine = 34. + float(k) * 41.; vec2 g = q * fine, cell = floor(g); float h = hash2(cell + face * 31. + float(k) * 57.);
    if (h < .93 + float(k) * .025 - milk * .11) continue;
    vec2 at = .2 + .6 * vec2(hash2(cell + 7.7 + face), hash2(cell - 3.1)), d = abs(g - cell - at) / fine;
    float r = hash1(h * 511.), size = px * (r > .94 ? 1.1 : .55);
    if (max(d.x, d.y) < size || (r > .975 && min(d.x, d.y) < px * .5 && max(d.x, d.y) < px * 3.2)) c += mix(vec3(1., .78, .6), vec3(.72, .84, 1.), hash1(h * 97.)) * (.25 + .75 * r * r) * (.75 + .25 * sin(uTime * (1. + r * 3.) + h * 90.));
  }
  return c;
}

/** The way between two suns. */
vec3 tunnel(vec2 n, float by){
  float r = length(n), a = atan(n.y, n.x) / 6.2832, i = 0.; vec3 c = vec3(0.);
  for (int k = 0; k < 4; k++) {
    float lanes = 46. + float(k) * 38., lane = floor(a * lanes), h = hash2(vec2(lane, float(k) * 7.)), z = fract(h * 7. + uTime * (.8 + h * 1.6) + (.3 + h * .5) / max(r, .05));
    float line = smoothstep(.5, .1, abs(fract(a * lanes) - .5)) * smoothstep(0., .5, z) * smoothstep(1., .82, z) * step(.6, h);
    c += mix(uWarpCol, vec3(.75, .9, 1.), pow(h, 6.)) * line * smoothstep(.03, .6, r) * min(.75, .2 + r * .45);
  }
  float w = noise2(vec2(a * 14., .5 / max(r, .05) + uTime * 5.)) * noise2(vec2(a * 37. + 3., .9 / max(r, .05) + uTime * 9.));
  c += uWarpCol * w * .55 * smoothstep(.02, .6, r) + (vec3(.8, .92, 1.) * .9 + uWarpCol * .3) * pow(max(0., 1. - r * 1.5), 5.);
  return floor(c * 14. + by) / 14.;
}

void main(){
  ivec2 ip = ivec2(gl_FragCoord.xy); float by = bayer4(gl_FragCoord.xy);
  vec2 n = gl_FragCoord.xy / uRes * 2. - 1.; vec3 d = uF + uR * n.x * uHalf.x + uU * n.y * uHalf.y; float len = length(d); vec3 rd = d / len, ro = uEye - uCenter;
  float near = texelFetch(uG0, ip, 0).w;
  if (uWarp >= 1.) { if (near > 0. && near < 70.) discard; o = vec4(tunnel(n * uHalf / uHalf.y, by), 1.); return; }
  float z = texelFetch(uG0, ip, 0).w, eye = length(ro), alt = eye - uBall, far = z > 0. ? z * len : 1e9; bool sky = z <= 0.;
  if (sky && uPicked > 0.) for (int i = 0; i < 4; i++) { ivec2 q = ip + ivec2(i==0?1:i==1?-1:0, i==2?1:i==3?-1:0); if (texelFetch(uG0, q, 0).w > 0. && texelFetch(uG1, q, 0).a == uPicked) discard; }
  float px = 2. * uHalf.y / uRes.y; vec3 c = vec3(0.); float cover = 0.; // what lies over the picture so far, and how much of it that hides

  if (sky) {
    c = heavens(uToSky * rd, px, by) * uStars; cover = 1.;
    float off = length(rd - uSun), low = smoothstep(.3, -.05, dot(normalize(ro), uSun)) * min(1., uThick) * smoothstep(uHigh * 2., 0., alt);
    vec3 disc = mix(uSunCol, uSunLow, low);
    c += uSunLow * exp(-off / uSunSize * 1.1) * .5 + disc * exp(-off / uSunSize * 3.4) * .7;
    if (off < uSunSize) c = disc * 1.25;
    for (int i = 0; i < ${MOONS}; i++) {
      if (uMoon[i].w <= 0.) continue;
      vec3 to = ro - uMoon[i].xyz; vec2 t = shell(to, rd, uMoon[i].w);
      if (t.x < 0. || t.y < t.x) continue;
      vec3 m = normalize(to + rd * t.x), at = uToSky * m; float pits = noise3(at * 3.1 + float(i) * 9.) * .5 + noise3(at * 8.3) * .3 + noise3(at * 19.) * .2, day = smoothstep(-.06, .3, dot(m, uSun));
      day = floor(day * 5. + by) / 5.;
      c = uMoonCol[i] * (.45 + .75 * step(.47, pits) * .5 + pits * .4) * (.035 + day);
    }
  } else {
    // Night on the ground, and the shadows of the clouds. What shines by itself stays bright.
    vec3 p = ro + rd * far, up = normalize(p); float s = dot(up, uSun), night = smoothstep(.12, -.2, s), lamp = step(.2, texelFetch(uG1, ip, 0).b);
    float dark = night * uNightly * (1. - lamp * .8);
    if (uClouds > 0. && s > 0. && length(p) < uBall + ${DECK}.) { float thr = mix(.74, .34, uClouds), f = puffs(uToGlobe * up * (uBall / 95.) + vec3(uTime * .004, 0., uTime * .002)); dark = max(dark, smoothstep(thr, thr + .08, f) * .2 * smoothstep(0., .2, s) * (1. - lamp)); }
    dark = max(dark, uGloom * .6 * (1. - lamp * .8));
    dark = floor(dark * 12. + by) / 12.;
    cover = dark; c = vec3(.02, .035, .09) * dark * night;
  }

  // A ring lies in one plane. The planet throws its shadow on it.
  if (uRing.y > 0.) {
    float t = -dot(ro, uRingN) / dot(rd, uRingN);
    if (t > 0. && t < far) {
      vec3 p = ro + rd * t; float r = length(p) / uBall;
      if (r > uRing.x && r < uRing.y) {
        float k = (r - uRing.x) / (uRing.y - uRing.x), band = .35 + .65 * noise2(vec2(k * 34., 3.)) * (.6 + .4 * hash1(floor(k * 70.))); band *= smoothstep(0., .04, k) * smoothstep(1., .93, k) * (abs(k - .62) < .025 ? .15 : 1.);
        float side = dot(p, uSun), shade = side < 0. && length(p - uSun * side) < uBall ? .12 : 1., a = floor(band * .85 * 6. + by) / 6.;
        c = mix(c, uRingCol * (.55 + .5 * band) * shade, a); cover = cover + (1. - cover) * a;
      }
    }
  }

  if (uThick > 0.) {
    float inAir = smoothstep(uHigh * 1.4, uHigh * .5, alt), H = uHigh * .26, day = smoothstep(-.16, .16, dot(ro / eye, uSun));
    vec2 t = shell(ro, rd, uBall + uHigh); t.x = max(0., t.x); t.y = min(far, t.y);
    float tau = 0., lit = 0., dusk = 0.;
    if (t.y > t.x) {
      float dt = (t.y - t.x) / ${STEPS}.;
      for (int i = 0; i < ${STEPS}; i++) {
        vec3 p = ro + rd * (t.x + (float(i) + .2 + .6 * by) * dt); float r = length(p), h = max(0., r - uBall), rho = exp(-h / H) * max(0., 1. - h / uHigh) * dt, s = dot(p, uSun) / r;
        tau += rho; lit += rho * smoothstep(-.17, .2, s); dusk += rho * exp(-s * s * 26.);
      }
      if (tau > 0.) { lit /= tau; dusk /= tau; }
    }
    float raw = tau * .0019 * uThick, thick = sky ? raw * mix(4., 24., inAir) : raw / pow(uSight, 1.5) * 1.15, a = 1. - exp(-thick);
    if (sky) a *= mix(.42, 1., lit);
    float gleam = pow(max(dot(rd, uSun), 0.), 4.);
    vec3 air = mix(uZenith, uHaze, sky ? smoothstep(.1, .95, raw / uThick) : .45 + .55 * smoothstep(0., .5, raw));
    air = mix(air, uGlow, min(1., dusk * (.3 + .75 * gleam)) * .85);
    air *= mix(.09, 1., lit);
    air = mix(air, uStormCol * mix(.2, .85, max(lit, day * .8)), uStorm * inAir * .82) + uFlash * .5 * vec3(.75, .8, 1.) * inAir;
    a = max(a, sky ? uStorm * inAir * .9 : 0.);
    a = min(1., floor(a * 16. + by) / 16.);

    // One layer of clouds. Its other side is the far one from below, and the near one from above.
    float deck = uBall + ${DECK}., cloud = 0.; vec3 white = vec3(0.); vec2 k = shell(ro, rd, deck); float hit = eye < deck ? k.y : k.x;
    float much = mix(uClouds, max(uClouds, .92), uStorm * smoothstep(uHigh * 4., uHigh, alt));
    if (much > 0. && k.y > k.x && hit > 0. && hit < far) {
      vec3 p = (ro + rd * hit) / deck, q = uToGlobe * p * (uBall / 95.) + vec3(uTime * .004, 0., uTime * .002); float thr = mix(.74, .34, much), f = puffs(q), s = dot(p, uSun);
      cloud = smoothstep(thr, thr + .1, f) * (eye < deck ? smoothstep(2600., 500., hit) : 1.) * smoothstep(8., 70., hit) * .94;
      if (cloud > 0.) {
        float bulk = puffs(q + uToGlobe * uSun * .16) - f, sun = smoothstep(-.14, .2, s);
        white = uCloud * mix(.1, 1., sun) * (.72 + .34 * step(bulk, -.01) - .16 * step(.05, bulk)); white = mix(white, uGlow, exp(-s * s * 30.) * .55);
        white = mix(white, uStormCol * mix(.16, .62, sun), uStorm * inAir * .85) + uFlash * vec3(.8, .85, 1.) * step(.55, f + uFlash * .1);
        cloud = min(1., floor(cloud * 4. + by) / 4.);
      }
    }
    if (eye < deck) { c = mix(c, white, cloud); cover = cover + (1. - cover) * cloud; }
    if (uAurora > 0. && sky) {
      vec2 k = shell(ro, rd, uBall + uHigh * 1.02); float hit = eye < uBall + uHigh ? k.y : k.x;
      if (hit > 0. && k.y > k.x) { vec3 p = uToGlobe * normalize(ro + rd * hit); float lat = abs(p.y), w = noise3(p * 7. + uTime * .05), fold = abs(fract(lat * 5. + w * 1.7 - uTime * .02) - .5), night = smoothstep(.1, -.25, dot(normalize(ro + rd * hit), uSun)), i = smoothstep(.16, 0., fold) * smoothstep(.35, .8, lat + w * .25) * night * uAurora * (.4 + .6 * noise3(p * 60.)); c += mix(vec3(.15, 1., .6), vec3(.6, .3, 1.), w) * floor(i * 6. + by) / 6. * .8; }
    }
    // Colours over what is behind them, light by light.
    c = air * a + c * (1. - a); cover = cover + (1. - cover) * a;
    if (eye >= deck) { c = mix(c, white, cloud); cover = cover + (1. - cover) * cloud; }
  }
  if (uWarp > 0.) { vec2 q = n * uHalf / uHalf.y; float w = smoothstep(1. - uWarp * 1.1, 1.12 - uWarp * 1.1, length(q) * .62) * (near > 0. && near < 70. ? 0. : 1.); c = mix(c, tunnel(q, by), w); cover = mix(cover, 1., w); }
  o = vec4(c, cover);
}`;

const col = (hex: string) => { const c = new THREE.Color(hex); return new THREE.Vector3(c.r, c.g, c.b); };
/** What the camera sees of its surroundings right now. */
export interface Outlook { sun: THREE.Vector3; globe: THREE.Matrix4; center: THREE.Vector3; /** How far the stars have turned over the planet. */ spin: number; /** Moons, seen from the middle of the planet. */ moons: readonly THREE.Vector3[]; ring: THREE.Vector3 | null }

export class Sky {
  readonly mesh: THREE.Mesh<THREE.BufferGeometry, THREE.RawShaderMaterial>;
  private readonly u;
  planet: Planet | null = null;

  constructor(shared: RenderShared, g1: THREE.Texture) {
    const v = <T,>(value: T) => ({ value }), v3 = () => v(new THREE.Vector3());
    this.u = {
      uG0: shared.fx.uG0!, uG1: v(g1), uRes: shared.fx.uRes!, uHalf: v(new THREE.Vector2()), uR: v3(), uU: v3(), uF: v3(), uEye: v3(), uCenter: v3(), uSun: v(new THREE.Vector3(0, 1, 0)), uZenith: v3(), uHaze: v3(), uGlow: v3(), uCloud: v3(), uSunCol: v3(), uSunLow: v3(), uStormCol: v3(), uNebA: v3(), uNebB: v3(), uBand: v3(), uRingN: v3(), uRingCol: v3(), uWarpCol: v(new THREE.Vector3(0.35, 0.45, 1)),
      uToSky: v(new THREE.Matrix3()), uToGlobe: v(new THREE.Matrix3()), uBall: v(1500), uThick: v(0), uHigh: v(300), uSight: v(1), uClouds: v(0), uSunSize: v(0.1), uStars: v(1), uAurora: v(0), uTime: v(0), uStorm: v(0), uGloom: v(0), uFlash: v(0), uPicked: v(-1), uWarp: v(0), uSeed: v(0), uNightly: v(0.62),
      uMoon: v(Array.from({ length: MOONS }, () => new THREE.Vector4())), uMoonCol: v(Array.from({ length: MOONS }, () => new THREE.Vector3())), uRing: v(new THREE.Vector2()),
    };
    const g = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3));
    this.mesh = new THREE.Mesh(g, new THREE.RawShaderMaterial({ name: 'sky', glslVersion: THREE.GLSL3, vertexShader: FULLSCREEN_VERT, fragmentShader: FRAG, uniforms: this.u, transparent: true, depthTest: false, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendEquation: THREE.AddEquation }));
    Object.assign(this.mesh, { frustumCulled: false, matrixAutoUpdate: false, matrixWorldAutoUpdate: false, renderOrder: -100 });
    this.mesh.layers.set(LAYER.fx);
  }

  /** The storm that is going on, 0..1, how dark it gets, and how much a flash of lightning lights up. */
  storm(k: number, color: string, gloom: number, sight: number, flash: number) {
    const { u } = this;
    u.uStorm.value = k; u.uGloom.value = Math.max(0, gloom) * k; u.uFlash.value = flash; u.uStormCol.value.copy(col(color)); u.uSight.value = (this.planet?.air.sight ?? 1) * (1 + (sight - 1) * k);
  }
  /** 0 is ordinary space, 1 is the way between the suns. */
  set warp(k: number) { this.u.uWarp.value = k; }

  dress(p: Planet) {
    const { u } = this, { air, sun } = p, g = galaxies.find((x) => x.id === p.galaxy)!, seed = [...p.id].reduce((n, c) => n + c.charCodeAt(0), 0);
    this.planet = p;
    u.uZenith.value.copy(col(air.zenith)); u.uHaze.value.copy(col(air.haze)); u.uGlow.value.copy(col(air.glow)); u.uCloud.value.copy(col(air.cloud)); u.uSunCol.value.copy(col(sun.color)); u.uSunLow.value.copy(col(sun.low));
    u.uNebA.value.copy(col(g.arms)); u.uNebB.value.copy(col(g.core)); place((seed * 37) % 120 - 60, seed * 91, u.uBand.value); u.uSeed.value = seed % 23;
    Object.assign(u.uThick, { value: air.thick }); u.uHigh.value = air.high; u.uSight.value = air.sight; u.uClouds.value = air.clouds; u.uSunSize.value = sun.size; u.uStars.value = 0.35 + p.stars * 0.65; u.uAurora.value = p.aurora; u.uBall.value = p.radius;
    u.uNightly.value = air.thick ? 0.62 : 0.5;
    u.uRing.value.set(p.ring?.inner ?? 0, p.ring?.outer ?? 0); if (p.ring) u.uRingCol.value.copy(col(p.ring.color));
    u.uMoon.value.forEach((m, i) => { const o = p.moons[i]; m.w = o?.size ?? 0; if (o) u.uMoonCol.value[i]!.copy(col(o.color)); });
  }

  aim(camera: THREE.PerspectiveCamera, time: number, { sun, globe, center, spin, moons, ring }: Outlook, picked: number) {
    const { u } = this, e = camera.matrixWorld.elements, t = Math.tan((camera.fov * Math.PI) / 360);
    u.uR.value.set(e[0]!, e[1]!, e[2]!); u.uU.value.set(e[4]!, e[5]!, e[6]!); u.uF.value.set(-e[8]!, -e[9]!, -e[10]!); u.uEye.value.set(e[12]!, e[13]!, e[14]!); u.uHalf.value.set(t * camera.aspect, t);
    u.uCenter.value.copy(center); u.uSun.value.copy(sun); u.uTime.value = time; u.uPicked.value = picked || -1;
    u.uToGlobe.value.setFromMatrix4(globe).transpose();
    u.uToSky.value.setFromMatrix4(turn.makeRotationY(spin)).multiply(u.uToGlobe.value);
    moons.forEach((m, i) => { if (i < MOONS) { at.copy(m).transformDirection(globe).multiplyScalar(m.length()); u.uMoon.value[i]!.set(at.x, at.y, at.z, u.uMoon.value[i]!.w); } });
    if (ring) u.uRingN.value.copy(ring).transformDirection(globe);
  }
}
const turn = new THREE.Matrix4(), at = new THREE.Vector3();
