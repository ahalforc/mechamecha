import * as THREE from 'three';
import { HAZARDS } from '../content/hazards.ts';
import { DREAD, galaxies, planets, threatAt, wavesOf, type Galaxy, type Planet } from '../content/planets.ts';
import { seeded } from '#engine';
import { h } from '../engine/ui/dom.ts';
import { Forge } from '../game/forge.ts';
import type { Game } from '../game/game.ts';
import type { WorldInfo } from '../net/protocol.ts';
import { ahead } from './gamepad.ts';

/** Screen pixels for each pixel of the picture. */
const PIXEL = 2;
/** Texels around the equator of a portrait. */
const WIDE = 256;
/** How big a world looks next to its galaxy, and how many stars there are in one. */
const WORLD = 0.062, STARS = 9000;
const { sin, cos, PI, exp, sqrt, min, max, abs, floor } = Math;
const UP = new THREE.Vector3(0, 1, 0), v = new THREE.Vector3(), w = new THREE.Vector3();
/** From quiet to hopeless. */
export const heat = (threat: number) => `hsl(${[0, 150, 128, 96, 68, 48, 34, 20, 8, 350, 325][threat] ?? 0} 90% ${threat > 8 ? 64 : 58}%)`;

const DITHER = /* glsl */ `
float bayer(vec2 p){ ivec2 q = ivec2(p) & 3; int m[16] = int[16](0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5); return (float(m[q.y * 4 + q.x]) + .5) / 16.; }`;
const VERT = /* glsl */ `
in vec3 position; uniform mat4 modelMatrix, viewMatrix, projectionMatrix; out vec3 vN, vW, vP;
void main(){ vec4 p = modelMatrix * vec4(position, 1.); vP = p.xyz; vN = normalize(position); vW = normalize(mat3(modelMatrix) * position); gl_Position = projectionMatrix * viewMatrix * p; }`;
const BALL = /* glsl */ `precision highp float; precision highp int;
in vec3 vN, vW, vP; out vec4 o; ${DITHER}
uniform sampler2D uMap; uniform vec3 cameraPosition, uSun, uHaze, uGlow, uCloud, uPlain, uLamp; uniform float uClouds, uThick, uTime, uReady;
float hash(vec3 p){ p = fract(p * .3183 + .1); p *= 17.; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float noise(vec3 x){ vec3 i = floor(x), f = fract(x); f = f * f * (3. - 2. * f);
  return mix(mix(mix(hash(i), hash(i + vec3(1,0,0)), f.x), mix(hash(i + vec3(0,1,0)), hash(i + vec3(1,1,0)), f.x), f.y), mix(mix(hash(i + vec3(0,0,1)), hash(i + vec3(1,0,1)), f.x), mix(hash(i + vec3(0,1,1)), hash(i + vec3(1,1,1)), f.x), f.y), f.z); }
void main(){
  vec3 n = normalize(vN), g = normalize(vW), e = normalize(cameraPosition - vP); float by = bayer(gl_FragCoord.xy);
  vec4 t = mix(vec4(uPlain * (.6 + .5 * noise(n * 7.)), 1.), texture(uMap, vec2(atan(n.x, n.z) / 6.28319 + .5, asin(clamp(n.y, -1., 1.)) / 3.14159 + .5)), uReady);
  float sun = dot(g, uSun), day = floor(clamp(sun * 1.25 + .22, 0., 1.) * 5. + by) / 5., rim = 1. - max(0., dot(g, e)), k = t.a * 255.;
  vec3 c = t.rgb * (.07 + 1.08 * day);
  if (k > 120. && k < 200.) c += uHaze * pow(max(0., dot(reflect(-uSun, g), e)), 14.) * .7;
  if (k > 40. && k < 120.) c = t.rgb * (.75 + .5 * noise(n * 16. + uTime * .3));
  float puff = noise(n * vec3(3.2, 6.4, 3.2) + vec3(uTime * .02, 0., 0.)) * .62 + noise(n * vec3(8., 14., 8.) - uTime * .012) * .38;
  float cover = step(1. - uClouds * .72, puff + (by - .5) * .07) * min(1., uClouds * 4.);
  c = mix(c, uCloud * (.08 + 1.05 * day), cover * .86);
  if (k < 40.) c += uLamp * (1. - day) * 1.2 * (1. - cover * .7);
  c = mix(c, uHaze * (.05 + day), clamp(pow(rim, 2.6) * min(1.3, uThick) * .95, 0., 1.));
  c += uGlow * pow(rim, 3.) * smoothstep(-.35, .15, sun) * smoothstep(.5, .0, sun) * min(1., uThick) * .8;
  o = vec4(c, 1.);
}`;
/** The air around it, on the inside of a slightly bigger ball. */
const HALO = /* glsl */ `precision highp float; precision highp int;
in vec3 vN, vW, vP; out vec4 o; ${DITHER}
uniform vec3 cameraPosition, uSun, uHaze; uniform float uThick;
void main(){ vec3 g = normalize(vW), e = normalize(cameraPosition - vP); float k = pow(clamp(-dot(g, e) * 2.1, 0., 1.), 2.2) * (.12 + .88 * smoothstep(-.4, .5, dot(g, uSun))) * min(1.2, uThick); o = vec4(uHaze * floor(k * 7. + bayer(gl_FragCoord.xy)) / 7., 1.); }`;
const RING = /* glsl */ `precision highp float; precision highp int;
in vec3 vN, vW, vP; out vec4 o; ${DITHER}
uniform vec3 uColor, uMid, uSun; uniform vec2 uSpan; uniform float uBall;
void main(){ vec3 d = vP - uMid; float r = (length(d) / uBall - uSpan.x) / (uSpan.y - uSpan.x), band = .45 + .55 * fract(sin(floor(r * 17.) * 12.9898) * 43758.5); if (band * smoothstep(0., .1, r) * smoothstep(1., .85, r) < bayer(gl_FragCoord.xy) * .8) discard;
  float a = dot(d, uSun), dark = a < 0. && length(d - uSun * a) < uBall ? .12 : 1.; o = vec4(uColor * (.45 + band * .6) * dark, 1.); }`;
const STAR_VERT = /* glsl */ `
in vec3 position, tint; in float size; uniform mat4 modelViewMatrix, projectionMatrix; uniform float uNear; out vec3 vC;
void main(){ vec4 p = modelViewMatrix * vec4(position, 1.); vC = tint * mix(1., clamp(-p.z * .03, .12, 1.), uNear); gl_Position = projectionMatrix * p; gl_PointSize = size; }`;
const STAR = /* glsl */ `precision highp float; in vec3 vC; out vec4 o; void main(){ o = vec4(vC, 1.); }`;

const rgb = (hex: string) => { const c = parseInt(hex.slice(1), 16); return new THREE.Vector3(c >> 16, (c >> 8) & 255, c & 255).divideScalar(255); };
const stuff = (vertexShader: string, fragmentShader: string, uniforms: Record<string, THREE.IUniform>, more: THREE.ShaderMaterialParameters = {}) => new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader, fragmentShader, uniforms, ...more });

interface Body { planet: Planet; group: THREE.Group; ball: THREE.Mesh<THREE.BufferGeometry, THREE.RawShaderMaterial>; size: number; moons: { mesh: THREE.Mesh; far: number; tilt: number; at: number; speed: number }[]; label: HTMLElement; info: HTMLElement; dot: HTMLElement; asked: boolean }
interface Cloud { galaxy: Galaxy; group: THREE.Group; label: HTMLElement; info: HTMLElement; bodies: Body[] }

/**
 * Where to jump to: galaxies with their worlds in them, all of which can be turned around and flown into. The worlds are
 * the real ones, seen from far away, and next to each stands how the battle there is going at this moment.
 */
export class StarMap {
  readonly canvas = h('canvas', { 'aria-hidden': 'true' });
  private marks = h('div', { class: 'marks' });
  private tabs = h('div', { class: 'tabs' });
  private card = h('div', { class: 'card panel', hidden: true });
  private foot = h('div', { class: 'foot' });
  readonly el = h('div', { class: 'starmap', hidden: true }, this.canvas, this.marks, h('div', { class: 'head' }, h('h2', {}, 'STAR MAP', h('span', {}, '星図')), this.tabs), this.card, this.foot);
  private renderer: THREE.WebGLRenderer | null = null;
  private forge: Forge | null = null;
  private scene = new THREE.Scene();
  private camera = new THREE.PerspectiveCamera(42, 1, 0.05, 900);
  private clouds: Cloud[] = [];
  private bodies: Body[] = [];
  /** What is in the middle of the picture: everything, a galaxy, or a world in it. */
  private galaxy: Cloud | null = null;
  private body: Body | null = null;
  private eye = { at: new THREE.Vector3(), far: 260, dir: new THREE.Vector3(0, 0.3, 1), side: 0 };
  /** How far somebody has turned the picture by hand. */
  private turn = { x: 0, y: 0 };
  private time = 0;
  private told: readonly WorldInfo[] | null = null;
  private drag: { id: number; x: number; y: number; far: number } | null = null;
  private wheel = 0;
  /** The label that gets the focus as soon as it can be seen. A hidden one cannot have it. */
  private next: HTMLElement | null = null;

  constructor(private game: Game) {
    const { el, canvas } = this;
    canvas.addEventListener('pointerdown', (e) => { this.drag = { id: e.pointerId, x: e.clientX, y: e.clientY, far: 0 }; canvas.setPointerCapture(e.pointerId); });
    canvas.addEventListener('pointermove', (e) => {
      const d = this.drag;
      if (!d || d.id !== e.pointerId) return;
      const dx = e.clientX - d.x, dy = e.clientY - d.y;
      d.x = e.clientX; d.y = e.clientY; d.far += abs(dx) + abs(dy);
      this.turn.x -= dx * 0.006; this.turn.y = min(1.1, max(-1.1, this.turn.y + dy * 0.005));
    });
    for (const end of ['pointerup', 'pointercancel'] as const) canvas.addEventListener(end, () => { this.drag = null; });
    el.addEventListener('wheel', (e) => {
      if ((e.target as HTMLElement).closest('.card')) return;
      e.preventDefault();
      this.wheel += e.deltaY;
      if (this.wheel > 160) { this.wheel = 0; if (this.galaxy) this.back(); }
      if (this.wheel < -160) { this.wheel = 0; this.dive(e.clientX, e.clientY); }
    }, { passive: false });
    // From the whole page, because a click on the sky takes the focus away from every label.
    addEventListener('keydown', (e) => { if (this.shown && (el.contains(document.activeElement) || document.activeElement === document.body)) this.key(e); });
  }

  get shown() { return !this.el.hidden; }

  open() {
    if (this.shown) return;
    if (!this.renderer) this.build();
    this.el.hidden = false;
    this.galaxy = this.body = null; this.turn.x = this.turn.y = 0; this.told = null;
    this.aim(); this.eye.far = 330;
    this.paint();
    this.next = this.home();
  }
  close() { this.el.hidden = true; this.drag = this.next = null; }

  /** One step back. Says false if there is nothing left to step back from. */
  back() {
    const { body, galaxy } = this;
    if (body) { this.body = null; this.show(); this.next = body.label; return true; }
    if (galaxy) { this.galaxy = null; this.show(); this.next = galaxy.label; return true; }
    return false;
  }

  /** Off to the world that is in the middle. */
  jump() { if (this.body && this.body.planet !== this.here) this.game.jump(this.body.planet.id); }

  private get here() { return this.game.view.orb.planet; }
  private info(id: string) { return this.game.atlas.find((a) => a.id === id); }

  /* ---- the picture ---- */

  private build() {
    const r = (this.renderer = new THREE.WebGLRenderer({ canvas: this.canvas, antialias: false, alpha: false }));
    r.setClearColor(0x020308);
    this.forge = new Forge(2);
    this.scene.add(this.dust());
    for (const g of galaxies) this.scene.add(this.swirl(g));
    new ResizeObserver(() => this.resize()).observe(this.el);
    this.resize();
  }

  private resize() {
    const { clientWidth: x, clientHeight: y } = this.el;
    if (!x || !y || !this.renderer) return;
    this.renderer.setSize(Math.ceil(x / PIXEL), Math.ceil(y / PIXEL), false);
    this.camera.aspect = x / y; this.camera.fov = x < y ? 62 : 42;
    this.camera.updateProjectionMatrix();
  }

  private points(n: number, each: (i: number, at: THREE.Vector3, color: THREE.Vector3) => number, near: number, blend: THREE.Blending) {
    const pos = new Float32Array(n * 3), tint = new Float32Array(n * 3), size = new Float32Array(n), g = new THREE.BufferGeometry();
    for (let i = 0; i < n; i++) { size[i] = each(i, v.set(0, 0, 0), w.set(1, 1, 1)); v.toArray(pos, i * 3); w.toArray(tint, i * 3); }
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('tint', new THREE.BufferAttribute(tint, 3)); g.setAttribute('size', new THREE.BufferAttribute(size, 1));
    const p = new THREE.Points(g, stuff(STAR_VERT, STAR, { uNear: { value: near } }, { blending: blend, depthWrite: false, transparent: true }));
    p.frustumCulled = false;
    return p;
  }

  /** What is behind all of it: other galaxies, too far away for any jump. */
  private dust() {
    const rng = seeded('the rest of it all');
    return this.points(1500, (_, at, c) => {
      const y = rng() * 2 - 1, a = rng() * PI * 2, k = sqrt(1 - y * y), bright = rng() ** 3;
      at.set(cos(a) * k, y, sin(a) * k).multiplyScalar(620); c.set(0.6 + rng() * 0.4, 0.7, 0.6 + rng() * 0.4).multiplyScalar(0.18 + bright * 0.7);
      return bright > 0.72 ? 2 : 1;
    }, 0, THREE.NormalBlending);
  }

  private swirl(galaxy: Galaxy) {
    const { size, kind, core, arms, tilt } = galaxy, rng = seeded(galaxy.id), bell = () => (rng() + rng() + rng() - 1.5) / 1.5, a = rgb(core), b = rgb(arms), group = new THREE.Group(), knots = Array.from({ length: 7 }, () => [bell() * 0.7, bell() * 0.24, bell() * 0.7, 0.1 + rng() * 0.24] as const);
    const stars = this.points(STARS, (i, at, c) => {
      let r = 0, turn = 0, thick = 0.05, glow = 1;
      if (kind === 'cloud') {
        const [x, y, z, wide] = knots[floor(rng() * knots.length)]!, loose = rng() < 0.3 ? 2.6 : 1;
        at.set(x + bell() * wide * loose, y + bell() * wide * 0.6 * loose, z + bell() * wide * loose); r = at.length();
      } else {
        const heart = rng() < (kind === 'ring' ? 0.3 : 0.24);
        if (heart) { r = 0.2 * rng() ** 0.8 * (kind === 'ring' ? 1.1 : 1); turn = rng() * PI * 2; thick = 0.16 * (1 - r * 3); }
        else if (kind === 'ring') { r = 0.84 + bell() * 0.17; turn = rng() * PI * 2; thick = 0.05; glow = 0.7 + 0.5 * sin(turn * 3 + r * 9); }
        else if (kind === 'barred' && rng() < 0.26) { at.set(bell() * 0.4, 0, bell() * 0.08); r = at.length(); turn = Math.atan2(at.z, at.x); }
        else { const arm = i % 2, side = rng() < 0.16 ? PI / 2 : 0; r = 0.14 + 0.86 * rng() ** 0.75; if (kind === 'barred') r = 0.34 + 0.66 * rng() ** 0.9; turn = arm * PI + side + (kind === 'barred' ? (r - 0.34) * 4.4 : r * 5.6) + bell() * (0.62 - r * 0.2); if (rng() < 0.2) { turn = rng() * PI * 2; glow = 0.45; } }
        at.set(cos(turn) * r, bell() * thick, sin(turn) * r);
      }
      const t = min(1, r * 1.5), young = r > 0.25 && rng() < 0.05;
      c.copy(a).lerp(b, t); if (young) c.set(1, 0.45, 0.62); else if (rng() < 0.12) c.set(1, 1, 1);
      c.multiplyScalar((0.16 + rng() ** 4 * 0.75 + (1 - t) * 0.12) * max(0.2, glow));
      at.multiplyScalar(size);
      return rng() < 0.07 ? 2 : 1;
    }, 1, THREE.AdditiveBlending);
    group.add(stars);
    group.position.set(...galaxy.at); group.rotation.set((tilt[0] * PI) / 180, 0, (tilt[1] * PI) / 180);
    const info = h('span'), label = h('button', { class: 'mark galaxy' }, h('b', {}, galaxy.name), info), cloud: Cloud = { galaxy, group, label, info, bodies: [] };
    label.onclick = () => this.enter(cloud);
    this.marks.append(label);
    for (const p of planets) if (p.galaxy === galaxy.id) { const body = this.world(p, galaxy); group.add(body.group); cloud.bodies.push(body); this.bodies.push(body); }
    this.clouds.push(cloud);
    group.updateMatrixWorld(true);
    return group;
  }

  private world(planet: Planet, galaxy: Galaxy): Body {
    const group = new THREE.Group(), size = galaxy.size * WORLD * (planet.radius / 1500), [far, angle] = planet.orbit, a = (angle * PI) / 180, { air, ground } = planet, sun = { value: new THREE.Vector3(0, 0, 1) }, haze = { value: rgb(air.haze) }, thick = { value: air.thick };
    group.position.set(cos(a) * far * galaxy.size, size * 0.6 * (far > 0.3 ? 1 : 3), sin(a) * far * galaxy.size);
    const sphere = new THREE.IcosahedronGeometry(1, 12), blank = new THREE.DataTexture(new Uint8Array(4), 1, 1);
    const ball = new THREE.Mesh(sphere, stuff(VERT, BALL, { uMap: { value: blank }, uSun: sun, uHaze: haze, uGlow: { value: rgb(air.glow) }, uCloud: { value: rgb(air.cloud) }, uPlain: { value: rgb(ground.colors.primary ?? '#808080') }, uLamp: { value: rgb(ground.colors.light ?? '#ffc56e').lerp(rgb(planet.sites[0]!.town.colors.glow ?? '#ffc56e'), 0.6) }, uClouds: { value: air.clouds }, uThick: thick, uTime: { value: 0 }, uReady: { value: 0 } }));
    ball.scale.setScalar(size); ball.rotation.z = 0.3;
    group.add(ball);
    if (air.thick > 0.05) { const halo = new THREE.Mesh(sphere, stuff(VERT, HALO, { uSun: sun, uHaze: haze, uThick: thick }, { side: THREE.BackSide, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false })); halo.scale.setScalar(size * 1.13); group.add(halo); }
    if (planet.ring) {
      const { inner, outer, color, tilt } = planet.ring, ring = new THREE.Mesh(new THREE.RingGeometry(inner, outer, 96, 1), stuff(VERT, RING, { uColor: { value: rgb(color) }, uMid: { value: new THREE.Vector3() }, uSun: sun, uSpan: { value: new THREE.Vector2(inner, outer) }, uBall: { value: size } }, { side: THREE.DoubleSide }));
      ring.scale.setScalar(size); ring.rotation.set(PI / 2 + (tilt * PI) / 180, 0, 0); ring.name = 'ring';
      group.add(ring);
    }
    const moons = planet.moons.map((m, i) => {
      const c = { value: rgb(m.color) }, mesh = new THREE.Mesh(sphere, stuff(VERT, BALL, { uMap: { value: blank }, uSun: sun, uHaze: c, uGlow: c, uCloud: c, uPlain: c, uLamp: c, uClouds: { value: 0 }, uThick: { value: 0 }, uTime: { value: 0 }, uReady: { value: 0 } }));
      mesh.scale.setScalar(size * min(0.3, max(0.08, m.size / planet.radius)));
      group.add(mesh);
      return { mesh, far: size * (planet.ring ? planet.ring.outer + 0.3 : 1.7) + i * size * 0.6, tilt: (m.tilt * PI) / 180, at: (m.at * PI) / 180, speed: 260 / m.round };
    });
    const info = h('span'), label = h('button', { class: 'mark world' }, h('i'), h('b', {}, planet.name), info), dot = h('i', { class: 'dot' }), body: Body = { planet, group, ball, size, moons, label, info, dot, asked: false };
    label.onclick = () => this.pick(body);
    this.marks.append(label, dot);
    return body;
  }

  /** Has the picture of a world made, the first time that somebody comes close. */
  private portrait(b: Body, weight: number) {
    if (b.asked) return;
    b.asked = true;
    this.forge!.ask({ k: 'portrait', planet: b.planet.id, wide: WIDE }, weight, ({ portrait }) => {
      const t = new THREE.DataTexture(portrait!, WIDE, WIDE / 2); t.wrapS = THREE.RepeatWrapping; t.needsUpdate = true;
      const { uMap, uReady } = b.ball.material.uniforms; uMap!.value = t; uReady!.value = 1;
    });
  }

  /* ---- what is chosen ---- */

  private enter(c: Cloud | null) {
    if (c && this.galaxy === c && !this.body) return;
    this.galaxy = c; this.body = null;
    this.show();
    this.next = this.home();
  }
  /** Where the keys start from: the own galaxy, the own world or the first one, or the button of the card. */
  private home(): HTMLElement {
    const { galaxy, body, here } = this;
    if (body) return this.card.querySelector<HTMLElement>('.launch:not(:disabled)') ?? this.foot.querySelector<HTMLElement>('button')!;
    return galaxy ? (galaxy.bodies.find((b) => b.planet === here) ?? galaxy.bodies[0]!).label : this.clouds.find((c) => c.galaxy.id === here.galaxy)!.label;
  }
  private pick(b: Body) {
    this.galaxy = this.clouds.find((c) => c.bodies.includes(b))!; this.body = b;
    this.game.sound.play('click');
    this.show();
    this.next = this.home();
  }
  private show() { this.turn.x = this.turn.y = 0; this.paint(); }

  /** Into whatever is under the pointer. */
  private dive(x: number, y: number) {
    if (this.body) return;
    const all = this.galaxy ? this.galaxy.bodies : this.clouds, box = this.el.getBoundingClientRect();
    const away = (o: Cloud | Body) => { this.project(o.group.getWorldPosition(w)); return Math.hypot(v.x - (x - box.left), v.y - (y - box.top)); };
    const [best] = [...all].sort((a, b) => away(a) - away(b));
    if (!best) return;
    if ('bodies' in best) this.enter(best); else this.pick(best);
  }

  private key(e: KeyboardEvent) {
    // Held down, it would go through the card and jump before anybody has read it.
    if (e.code === 'Enter' && e.repeat) { e.preventDefault(); return; }
    const x = Number(e.code === 'ArrowRight') - Number(e.code === 'ArrowLeft'), y = Number(e.code === 'ArrowDown') - Number(e.code === 'ArrowUp'), n = ['Digit0', 'Digit1', 'Digit2', 'Digit3', 'Digit4'].indexOf(e.code);
    if (n >= 0) { e.preventDefault(); this.enter(this.clouds[n - 1] ?? null); return; }
    if (!x && !y) return;
    e.preventDefault();
    if (!this.el.contains(document.activeElement)) { this.next = this.home(); return; }
    const at = document.activeElement as HTMLElement, all = [...this.el.querySelectorAll<HTMLElement>('button:not(:disabled)')].filter((b) => b !== at && b.getClientRects().length > 0), to = all[ahead(at.getBoundingClientRect(), all.map((b) => b.getBoundingClientRect()), x, x ? 0 : y)];
    to?.focus({ preventScroll: true });
  }

  /* ---- the words ---- */

  /** Everything that is written on the map. Called again whenever there is news. */
  private paint() {
    const { game, galaxy, body, here } = this;
    this.told = game.atlas;
    const state = (p: Planet) => { const i = this.info(p.id), wave = i?.wave ?? wavesOf(p)[0]; return { i, wave, threat: threatAt(p, wave) }; };
    const all = [null, ...this.clouds], old = this.tabs.contains(document.activeElement), step = this.foot.contains(document.activeElement);
    this.tabs.replaceChildren(...all.map((c) => h('button', { class: c === galaxy ? 'on' : '', onclick: () => this.enter(c) }, c ? c.galaxy.name : 'ALL')));
    if (old) this.tabs.querySelector<HTMLElement>('.on')?.focus({ preventScroll: true });
    for (const c of this.clouds) {
      const s = c.bodies.map((b) => state(b.planet)), threats = s.map((x) => x.threat), low = min(...threats), high = max(...threats), pilots = s.reduce((n, x) => n + (x.i?.pilots ?? 0), 0), kaiju = s.filter((x) => x.i?.kaiju).length;
      c.info.replaceChildren(`${c.bodies.length} WORLDS`, h('em', { style: `color:${heat(high)}` }, `THREAT ${low}-${high}`), kaiju ? h('em', { class: 'hot' }, `KAIJU ON ${kaiju}`) : '', pilots ? h('em', { class: 'good' }, `${pilots} PILOT${pilots > 1 ? 'S' : ''}`) : '');
      c.label.classList.toggle('here', c.galaxy.id === here.galaxy);
    }
    for (const b of this.bodies) {
      const { i, threat, wave } = state(b.planet), color = heat(threat);
      b.info.replaceChildren(pips(threat), h('em', { style: `color:${color}` }, DREAD[threat]!), i?.kaiju ? h('em', { class: 'hot' }, `${i.kaiju > 1 ? `${i.kaiju} ` : ''}KAIJU NOW`) : h('em', {}, `WAVE ${wave}`), i?.pilots ? h('em', { class: 'good' }, `${i.pilots} PILOT${i.pilots > 1 ? 'S' : ''}`) : '', b.planet === here ? h('em', { class: 'good' }, 'YOU ARE HERE') : '');
      b.label.classList.toggle('on', b === body); b.label.classList.toggle('here', b.planet === here); b.label.style.setProperty('--heat', color);
      b.dot.style.setProperty('--heat', color); b.dot.classList.toggle('hot', !!i?.kaiju); b.dot.classList.toggle('here', b.planet === here);
    }
    this.el.classList.toggle('far', !galaxy); this.el.classList.toggle('close', !!body);
    this.card.hidden = !body;
    if (body) this.detail(body.planet, state(body.planet));
    const pad = game.input.pad;
    this.foot.replaceChildren(h('button', { class: 'btn', onclick: () => { if (!this.back()) game.resume(); } }, galaxy ? 'BACK' : 'CLOSE'), pad ? '' : h('span', {}, galaxy ? (body ? '' : 'Pick a world') : 'Pick a galaxy', h('small', {}, 'Drag to look around, scroll to zoom')));
    if (step) this.foot.querySelector<HTMLElement>('button')!.focus({ preventScroll: true });
  }

  private detail(p: Planet, { i, wave, threat }: { i: WorldInfo | undefined; wave: number; threat: number }) {
    const { card, here } = this, [first, last] = wavesOf(p), had = card.contains(document.activeElement), read = card.querySelector('.facts')?.scrollTop ?? 0, site = p.sites.find((s) => s.id === i?.site), color = heat(threat);
    const count = (kinds: readonly string[], one: string, many: string) => { const n = p.sites.filter((s) => kinds.includes(s.kind)).length; return n ? `${n} ${n > 1 ? many : one}` : ''; };
    const places = [count(['city'], 'city', 'cities'), count(['town'], 'town', 'towns'), count(['farm'], 'farm belt', 'farm belts'), count(['port'], 'port', 'ports'), count(['mine'], 'mine', 'mines'), count(['ruin'], 'ruin', 'ruins'), count(['nest'], 'nest', 'nests'), count(['wild'], 'wild area', 'wild areas')].filter(Boolean).join(', ');
    const { thick } = p.air, air = thick < 0.05 ? 'None' : thick < 0.6 ? 'Thin' : thick < 1.15 ? 'Breathable' : 'Dense', { sea, farmed = 0 } = p.terrain, liquid = { water: 'water', lava: 'lava', acid: 'acid', ice: 'ice' }[p.liquid];
    const land = [sea <= -1 ? 'No seas' : sea > 0.4 ? `Mostly ${liquid}` : sea > 0.2 ? `Two thirds ${liquid}` : sea > -0.1 ? `Half ${liquid}, half land` : `Land with seas of ${liquid}`, farmed > 0.5 ? 'farmed from pole to pole' : farmed ? 'farmed plains' : '', (p.terrain.mountains ?? 0) > 85 ? 'high mountains' : '', p.terrain.canyons ? 'canyons' : '', p.terrain.dunes ? 'dunes' : '', p.terrain.craters ? 'craters' : ''].filter(Boolean).join(', ');
    const row = (k: string, ...d: (string | HTMLElement)[]) => d.some((x) => x !== '') && [h('dt', {}, k), h('dd', {}, ...d)];
    const now = i?.kaiju ? `${i.kaiju} KAIJU ATTACKING` : `KAIJU IN ${i?.next ?? '?'} WAVE${i?.next === 1 ? '' : 'S'}`, same = p === here;
    card.replaceChildren(
      h('header', {}, h('h3', {}, p.name, h('span', {}, p.jp)), h('p', {}, p.blurb)),
      h('div', { class: 'threat', style: `--heat:${color}` }, h('b', {}, `THREAT ${threat}`), pips(threat), h('em', {}, DREAD[threat]!), h('span', {}, `Waves ${first} to ${last}${p.threat ? `, up to ${p.threat} kaiju at once` : ', gets harder as it goes'}`)),
      h('div', { class: `live${i?.kaiju ? ' hot' : ''}` }, h('b', {}, `LIVE // WAVE ${wave}`), h('span', {}, now), site ? h('span', {}, `Front: ${site.name}`) : '', h('span', {}, i?.pilots ? `${i.pilots} pilot${i.pilots > 1 ? 's' : ''} fighting` : 'Nobody is defending it', i?.freed ? `, held ${i.freed} time${i.freed > 1 ? 's' : ''}` : '')),
      h('dl', { class: 'facts' }, row('LAND', land), row('PLACES', places), row('GRAVITY', `${p.gravity.toFixed(2)} g`), row('AIR', air), row('MOONS', String(p.moons.length || 'None'), p.ring ? ' and a ring' : ''), row('WEATHER', ...(p.hazards.length ? p.hazards.map((z) => h('span', { class: i?.storm === z ? 'on' : '' }, HAZARDS[z].name, i?.storm === z ? ' // NOW' : '')) : ['Calm']))),
      h('button', { class: 'launch', disabled: same, onclick: () => this.jump() }, same ? 'YOU ARE HERE' : 'FTL JUMP'),
    );
    card.querySelector('.facts')!.scrollTop = read;
    if (had) card.querySelector<HTMLElement>('.launch:not(:disabled)')?.focus({ preventScroll: true });
  }

  /* ---- every frame ---- */

  /** Where the camera wants to be. */
  private aim() {
    const { galaxy, body, turn, camera } = this, at = w, dir = v, tall = camera.aspect < 1;
    let far = tall ? 262 : 178;
    at.set(0, 0, 0); dir.set(0, 0.34, 1);
    if (galaxy) {
      const flat = new THREE.Vector3(0, 1, 0).applyQuaternion(galaxy.group.quaternion);
      dir.set(0, 0, 1).addScaledVector(flat, -flat.z).normalize().multiplyScalar(0.72).addScaledVector(flat, 0.8);
      galaxy.group.getWorldPosition(at); far = galaxy.galaxy.size * (tall ? 4 : 3.05);
      if (body) { body.group.getWorldPosition(at); far = body.size * (body.planet.ring ? 8.6 : 6) * (tall ? 1.6 : 1); dir.multiplyScalar(1).addScaledVector(flat, -0.45); }
    }
    dir.normalize().applyAxisAngle(UP, turn.x + (galaxy ? 0 : sin(this.time * 0.05) * 0.16));
    const side = new THREE.Vector3().crossVectors(UP, dir).normalize();
    dir.applyAxisAngle(side, -turn.y);
    return { at, dir, far };
  }

  /** To pixels of the page. `v.z` tells whether it is in front. */
  private project(p: THREE.Vector3) { v.copy(p).project(this.camera); v.x = (v.x * 0.5 + 0.5) * this.el.clientWidth; v.y = (0.5 - v.y * 0.5) * this.el.clientHeight; return v; }

  update(dt: number) {
    if (!this.shown || !this.renderer) return;
    const { eye, camera, el, game } = this, k = 1 - exp(-dt * 4.2);
    this.time += dt;
    if (this.told !== game.atlas) this.paint();
    const goal = this.aim();
    eye.at.lerp(goal.at, k); eye.dir.lerp(goal.dir, k).normalize(); eye.far = exp(Math.log(eye.far) + (Math.log(goal.far) - Math.log(eye.far)) * k);
    const { clientWidth: x, clientHeight: y } = el, wide = x > y;
    eye.side += ((this.body ? 1 : 0) - eye.side) * k;
    // The card covers one side of the picture, so the world moves over to the other.
    camera.setViewOffset(x, y, wide ? eye.side * min(190, x * 0.17) : 0, wide ? 0 : eye.side * y * 0.24, x, y);
    camera.position.copy(eye.at).addScaledVector(eye.dir, eye.far); camera.up.copy(UP); camera.lookAt(eye.at); camera.updateMatrixWorld();

    // The light comes from over the shoulder, wherever that is.
    const sun = new THREE.Vector3().copy(eye.dir).addScaledVector(new THREE.Vector3().crossVectors(eye.dir, UP).normalize(), 0.95).addScaledVector(UP, 0.3).normalize();
    for (const b of this.bodies) {
      b.ball.rotation.y = this.time * 0.07 + b.size;
      const u = b.ball.material.uniforms; (u.uSun!.value as THREE.Vector3).copy(sun); u.uTime!.value = this.time;
      for (const m of b.moons) { const a = m.at + this.time * m.speed * 0.3; m.mesh.position.set(cos(a) * m.far, sin(a) * sin(m.tilt) * m.far, sin(a) * cos(m.tilt) * m.far); }
      const ring = b.group.getObjectByName('ring') as THREE.Mesh<THREE.BufferGeometry, THREE.RawShaderMaterial> | undefined;
      if (ring) b.group.getWorldPosition(ring.material.uniforms.uMid!.value as THREE.Vector3);
      const mine = this.galaxy?.bodies.includes(b);
      if (mine || b.planet === this.here) this.portrait(b, b === this.body ? 0 : mine ? 1 : 2);
    }
    this.label();
    this.renderer.render(this.scene, camera);
  }

  private label() {
    const { galaxy, body, camera, el } = this, put = (e: HTMLElement, p: THREE.Vector3, show: boolean, drop = 0) => {
      const s = this.project(p), on = show && s.z < 1 && s.x > -60 && s.y > -60 && s.x < el.clientWidth + 60 && s.y < el.clientHeight + 60;
      if (e.hidden === on) e.hidden = !on;
      if (on) e.style.transform = `translate(${Math.round(s.x)}px, ${Math.round(s.y + drop)}px) translate(-50%, 0)`;
    };
    const px = el.clientHeight / 2 / Math.tan((camera.fov * PI) / 360), at = new THREE.Vector3();
    for (const c of this.clouds) {
      c.group.getWorldPosition(at);
      put(c.label, at, !galaxy, c.galaxy.size * 0.34 * px / camera.position.distanceTo(at));
      for (const b of c.bodies) {
        b.group.getWorldPosition(at);
        const r = (b.size * px) / camera.position.distanceTo(at);
        put(b.dot, at, !galaxy);
        put(b.label, at, galaxy === c && !body, -r);
        b.label.style.setProperty('--r', `${Math.round(r)}px`);
      }
    }
    // News in between may have made a new card, with a new button.
    if (this.next && !this.next.isConnected) this.next = this.home();
    if (this.next && !this.next.hidden) { this.next.focus({ preventScroll: true }); this.next = null; }
  }
}

/** Ten little blocks, as many of them lit as the threat is high. */
function pips(threat: number) { return h('span', { class: 'pips', 'aria-label': `Threat ${threat} of 10` }, Array.from({ length: 10 }, (_, i) => h('u', { class: i < threat ? 'on' : '' }))); }
