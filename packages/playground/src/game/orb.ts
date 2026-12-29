import * as THREE from 'three';
import { HOME, planetOf, type Planet } from '../content/planets.ts';
import { Globe } from './globe.ts';
import { liquid, picture } from './ground.ts';
import type { Outlook } from './sky.ts';
import { ATLAS } from './smith.ts';
import { Hop, Lens, Wrap, horizon, place } from './sphere.ts';
import { Terrain, geometryOf } from './terrain.ts';
import type { View } from './view.ts';
import { World } from './world.ts';

/**
 * The planet that this page is at: its ground, the towns on it, and which of its maps the camera is on right now. One
 * place at a time is there with everything in it. All others are models of themselves, until somebody comes close.
 */
const RAD = Math.PI / 180, FINE = 2048;
const { sin, cos, min, max, PI } = Math;

export class Orb {
  planet!: Planet;
  globe!: Globe;
  readonly lens = new Lens();
  readonly terrain: Terrain;
  wraps: Wrap[] = [];
  /** Number of the map that the camera and the own machine are on. */
  here = 0;
  private worlds: World[] = [];
  /** Towns from far away. */
  private models: (THREE.Mesh | null)[] = [];
  private asked: boolean[] = [];
  private atlas!: THREE.DataTexture;
  private levels: Uint8Array[] = [];
  private fine = -1;
  /** Maps that must not be thrown away, whether or not anybody looks at them: where the battle is. */
  keep = -1;
  private sun = new THREE.Vector3(0, 1, 0);
  /** From the ground up to the sun, as seen from the camera: 1 is noon, below 0 is night. */
  noon = 1;
  private moons: THREE.Vector3[] = [];
  private ring: THREE.Vector3 | null = null;
  private spin = 0;
  readonly eye = new THREE.Vector3();
  /** Nothing of it is drawn, while somebody is between two suns. */
  hidden = false;
  /** Called when a place has been built, before anybody sees it. */
  onWorld: (w: World) => void = () => {};

  constructor(private view: View) { this.terrain = new Terrain(view); this.settle(planetOf(HOME)); }

  get wrap() { return this.wraps[this.here]!; }
  get chart() { return this.globe.charts[this.here]!; }

  /** Brings another planet on. The one before it is gone. */
  settle(planet: Planet) {
    const { view } = this;
    for (const w of this.worlds) w.dispose();
    for (const m of this.models) if (m) { view.scene.remove(m); m.geometry.dispose(); }
    this.worlds = []; this.planet = planet; this.here = 0; this.keep = -1; this.fine = -1;
    this.globe = new Globe(planet);
    this.wraps = this.globe.charts.map((c) => new Wrap(c));
    this.models = planet.sites.map(() => null); this.asked = planet.sites.map(() => false);
    view.arrive(planet);
    this.terrain.reset(this.globe);
    this.levels = Array.from({ length: 12 }, (_, i) => new Uint8Array((FINE >> i) ** 2));
    this.atlas?.dispose();
    this.atlas = picture(this.levels, FINE);
    const u = view.town.uniforms;
    u.uAtlas!.value = this.atlas; u.uHere!.value = -1; u.uLiquid!.value = liquid(planet);
  }

  /** The place in the middle of a map. Half built, if nobody has been there. */
  world(i = this.here): World {
    let w = this.worlds.find((x) => x.index === i);
    if (!w) { this.worlds.push((w = new World(this.view, this.globe, i))); w.object.visible = false; this.onWorld(w); }
    return w;
  }
  /** Tears a place down, so that it stands again when it is asked for. */
  raze(i: number) { const w = this.worlds.find((x) => x.index === i); if (w) { w.dispose(); this.worlds.splice(this.worlds.indexOf(w), 1); } }

  /** Changes to another map. What was on the old one has to be taken along with this. */
  go(i: number) { const hop = this.hop(this.here, i); this.here = i; return hop; }
  hop(from: number, to: number) { return new Hop(this.globe.charts[from]!, this.globe.charts[to]!); }

  /** Everything that has to be there before somebody may look: 0..1. */
  get progress() {
    const plans = this.globe.sites.filter((_, i) => this.globe.planned(i)).length / this.globe.sites.length, { missing } = this.terrain;
    return min(1, plans * 0.3 + (this.world().ready ? 0.4 : 0) + 0.3 / (1 + missing * 0.12) + (missing ? 0 : 0.01));
  }

  /** Builds on for a few milliseconds. */
  toil(ms: number) {
    const until = performance.now() + ms, { globe } = this;
    // The place that one stands on comes first, then the lie of the land everywhere else.
    if (!this.world().raise(until)) return;
    for (let i = 0; i < globe.sites.length; i++) if (!globe.planned(i)) { globe.plan(i); if (performance.now() > until) return; }
    for (const w of this.worlds) if (!w.raise(until)) return;
    if (this.worlds.length > 3) { const w = this.worlds.find((x) => x.index !== this.here && x.index !== this.keep); if (w) this.raze(w.index); }
  }

  /** Orders what is still missing from the workers. Called every frame. */
  private order() {
    const { terrain: { forge }, planet, globe, view } = this;
    this.asked.forEach((done, i) => {
      if (done) return;
      this.asked[i] = true;
      const near = i === this.here ? -500 : 400 + i;
      forge.ask({ k: 'paint', planet: planet.id, site: i, size: ATLAS.tile }, near, ({ paint }) => {
        if (this.globe !== globe) return;
        paint!.forEach((p, l) => { const s = ATLAS.tile >> l, w = FINE >> l, x = (i % ATLAS.across) * s, y = Math.floor(i / ATLAS.across) * s; for (let r = 0; r < s; r++) this.levels[l]!.set(p.subarray(r * s, (r + 1) * s), (y + r) * w + x); });
        this.atlas.needsUpdate = true;
      });
      forge.ask({ k: 'town', planet: planet.id, site: i }, near + 1, ({ cover }) => {
        if (this.globe !== globe || !cover) return;
        const m = (this.models[i] = new THREE.Mesh(geometryOf(cover), view.town)), site = globe.sites[i]!;
        Object.assign(m.userData, { inst: { index: 251, row: view.townRow(site.town) }, wrap: this.wraps[i], lit: site.lit });
        Object.assign(m, { matrixAutoUpdate: false, matrixWorldAutoUpdate: false, visible: false });
        view.scene.add(m);
      });
    });
    if (this.fine === this.here || this.here >= globe.sites.length) return;
    const site = (this.fine = this.here);
    forge.ask({ k: 'paint', planet: planet.id, site, size: FINE }, -600, ({ paint }) => {
      if (this.globe !== globe || this.fine !== site) return;
      const u = view.town.uniforms;
      if (u.uHere!.value >= 0) (u.uGround!.value as THREE.Texture).dispose();
      u.uGround!.value = picture(paint!, FINE); u.uHere!.value = site;
    });
  }

  /** Puts the ball under the camera, which is at `x`, `z` on the map of `here`. */
  aim(x: number, z: number) {
    this.lens.aim(this.chart, x, z);
    for (const w of this.wraps) { w.aim(this.lens.globe); w.foot.x = w.foot.z = 0; }
    this.wrap.foot.x = x; this.wrap.foot.z = z;
  }
  /** Can the camera see a point, or is the planet in the way? `p` is from the middle of the planet. */
  sees(p: THREE.Vector3) {
    const to = seen.subVectors(p, this.eye), far = to.length(), b = this.eye.dot(to.divideScalar(far || 1)), d = b * b - this.eye.lengthSq() + (this.globe.radius - 12) ** 2;
    return d <= 0 || -b - Math.sqrt(d) > far || -b - Math.sqrt(d) < 0;
  }

  /** Puts everything where it is in the picture. The camera has to be in its place by now, on the map of `here`. */
  frame(dt: number, camera: THREE.PerspectiveCamera, focus: THREE.Vector3, reach: number) {
    const { lens, globe, view } = this, at = camera.matrixWorld.elements, [x, y, z] = [at[12]!, at[13]!, at[14]!];
    this.aim(x, z);
    this.order();
    this.eye.set(x, y, z).applyMatrix4(lens.back);
    this.terrain.update(dt, this.eye, lens.globe);
    this.terrain.object.visible = !this.hidden;
    const u = view.town.uniforms;
    u.uBack!.value.copy(lens.back); u.uTurn!.value.extractRotation(lens.globe);

    // Whatever was laid out on a map is not where its own numbers say, so it has to be sorted out here what the camera sees.
    frustum.setFromProjectionMatrix(sight.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
    const mid = this.wrap.point(focus, new THREE.Vector3()), sees = (m: THREE.Mesh, w: Wrap) => {
      ball.copy(m.geometry.boundingSphere ?? (m.geometry.computeBoundingSphere(), m.geometry.boundingSphere!)).applyMatrix4(m.matrixWorld);
      w.point(ball.center, ball.center); ball.radius *= 1.06;
      return frustum.intersectsSphere(ball) || ball.center.distanceTo(mid) < reach * 1.5 + ball.radius;
    };
    const over = horizon(globe.radius, max(2, y)) + horizon(globe.radius, 110) + 330, near = (i: number) => globe.charts[i]!.arc(globe.charts[i]!.up, this.eye) < over;
    for (const w of this.worlds) {
      const on = (w.object.visible = !this.hidden && w.ready && !!w.site && (w.index === this.here || (w.index === this.keep && near(w.index))));
      if (on) for (const m of w.object.children as THREE.Mesh[]) m.visible = sees(m, this.wraps[w.index]!);
    }
    this.models.forEach((m, i) => { if (m) m.visible = !this.hidden && !this.worlds.some((w) => w.index === i && w.object.visible) && near(i) && sees(m, this.wraps[i]!); });
    this.shine(y);
  }

  /** Where the sun, the moons and the ring are by now. Every page works this out from the clock on the wall. */
  private shine(high: number) {
    const { planet, lens, view } = this, now = Date.now() / 1000, spin = (this.spin = planet.day ? ((now / planet.day) % 1) * PI * 2 : 0);
    const turned = (v: THREE.Vector3) => v.applyAxisAngle(UP, -spin);
    turned(place(planet.day ? 9 : 4, 0, this.sun));
    this.moons = planet.moons.map((m) => (m.round ? turned(place(m.tilt * sin(now / m.round * 2 * PI + m.at), m.at + (360 * now) / m.round)) : place(m.tilt, m.at)).multiplyScalar(m.far));
    this.ring = planet.ring ? turned(new THREE.Vector3(sin(planet.ring.tilt * RAD), cos(planet.ring.tilt * RAD), 0)) : null;
    // Close to the ground the light never comes in so low that nothing can be made out, and at night there is a moon.
    const s = (this.light.copy(this.sun)).transformDirection(lens.globe), flat = Math.hypot(s.x, s.z) || 1e-3, space = min(1, max(0, (high - 180) / 420)), pitch = max(Math.asin(s.y), 0.34), night = min(1, max(0, (0.03 - s.y) / 0.2));
    this.noon = s.y;
    day.set((s.x / flat) * cos(pitch), sin(pitch), (s.z / flat) * cos(pitch));
    dark.set((-s.x / flat) * 0.7, 0.7, (-s.z / flat) * 0.7);
    day.lerp(dark, night * night * (3 - 2 * night)).normalize().lerp(s, space).normalize();
    view.look.lightYaw = Math.atan2(day.x, day.z) / RAD; view.look.lightPitch = Math.asin(max(-1, min(1, day.y))) / RAD;
  }
  private light = new THREE.Vector3();

  /** What the sky has to know. */
  get outlook(): Outlook { return { sun: this.light, globe: this.lens.globe, center: this.lens.center, spin: this.spin, moons: this.moons, ring: this.ring }; }
}
const seen = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0), day = new THREE.Vector3(), dark = new THREE.Vector3(), ball = new THREE.Sphere(), frustum = new THREE.Frustum(), sight = new THREE.Matrix4();
