import * as THREE from 'three';
import type { Globe } from './globe.ts';
import { Forge } from './forge.ts';
import { ROW } from './rows.ts';
import { FINEST, frameOf, type Lists } from './smith.ts';
import type { View } from './view.ts';

/** One square piece of the ground. It is drawn itself, or the four that it can be cut into are. */
interface Tile { key: string; face: number; level: number; i: number; j: number; /** Straight up from its middle. */ up: THREE.Vector3; size: number; frame: THREE.Matrix4; state: 'new' | 'asked' | 'ready'; land: THREE.Mesh | null; cover: THREE.Mesh | null; high: number; seen: number }

/** How many pieces are kept that nobody looks at. */
const KEEP = 240;

export function geometryOf({ pos, nor, uv, dat }: Lists) {
  const g = new THREE.BufferGeometry();
  for (const [name, data, size] of [['position', pos, 3], ['normal', nor, 3], ['uv', uv, 2], ['aDat', dat, 4]] as const) g.setAttribute(name, new THREE.BufferAttribute(data, size));
  g.computeBoundingSphere();
  return g;
}

/** The ground of a whole planet, fine where the camera is and coarse on the far side. */
export class Terrain {
  readonly object = new THREE.Group();
  readonly forge = new Forge();
  private tiles = new Map<string, Tile>();
  private globe: Globe | null = null;
  private shown: Tile[] = [];
  private clock = 0;
  /** Pieces that the camera should see but that are not there yet. */
  missing = 1;

  constructor(private view: View) { this.object.matrixAutoUpdate = false; view.scene.add(this.object); }

  reset(globe: Globe) {
    this.forge.drop();
    for (const t of this.tiles.values()) this.toss(t);
    this.tiles.clear(); this.shown = [];
    this.globe = globe;
    this.missing = 1;
  }
  private toss(t: Tile) { for (const m of [t.land, t.cover]) if (m) { this.object.remove(m); m.geometry.dispose(); } t.land = t.cover = null; t.state = 'new'; }

  private tile(face: number, level: number, i: number, j: number) {
    const key = `${face}/${level}/${i}/${j}`;
    let t = this.tiles.get(key);
    if (!t) {
      const { radius } = this.globe!, frame = frameOf(radius, face, level, i, j);
      this.tiles.set(key, (t = { key, face, level, i, j, frame, up: new THREE.Vector3().setFromMatrixColumn(frame, 1), size: (radius * Math.PI) / 2 / 2 ** level, state: 'new', land: null, cover: null, high: 60, seen: 0 }));
    }
    return t;
  }

  private ask(t: Tile, weight: number) {
    this.missing++;
    if (t.state !== 'new') return;
    t.state = 'asked';
    const { globe } = this;
    this.forge.ask({ k: 'tile', planet: globe!.planet.id, face: t.face, level: t.level, i: t.i, j: t.j }, weight, ({ land, cover, high }) => {
      if (this.globe !== globe) return;
      const put = (l: Lists, index: number, row: number) => { const m = new THREE.Mesh(geometryOf(l), this.view.town); m.userData.inst = { index, row }; Object.assign(m, { matrixAutoUpdate: false, matrixWorldAutoUpdate: false, visible: false }); this.object.add(m); return m; };
      t.land = put(land!, 250, ROW.ground);
      t.cover = cover ? put(cover, 249, ROW.town) : null;
      t.high = high!; t.state = 'ready';
    });
  }

  /** `eye` is where the camera is, from the middle of the planet. `globe` puts the planet into the picture. */
  update(dt: number, eye: THREE.Vector3, globe: THREE.Matrix4) {
    if (!this.globe) return;
    const { radius: R } = this.globe, far = eye.length(), n = eye.clone().divideScalar(far || 1), dip = Math.acos(Math.min(1, (R - 4) / Math.max(R, far)));
    this.clock += dt; this.missing = 0;
    for (const t of this.shown) { t.land!.visible = false; if (t.cover) t.cover.visible = false; }
    this.shown = [];
    const p = new THREE.Vector3(), walk = (t: Tile) => {
      t.seen = this.clock;
      const angle = Math.acos(Math.max(-1, Math.min(1, n.dot(t.up)))), wide = (t.size * 0.78) / R;
      // Behind the horizon, even with a mountain on it.
      if (angle - wide > dip + Math.acos(R / (R + Math.max(20, t.high))) + 0.01) return;
      const gap = Math.max(0, p.copy(t.up).multiplyScalar(R).distanceTo(eye) - t.size * 0.74);
      if (t.level < FINEST && gap < t.size * 0.95) {
        const kids = [0, 1, 2, 3].map((k) => this.tile(t.face, t.level + 1, t.i * 2 + (k & 1), t.j * 2 + (k >> 1)));
        for (const k of kids) { k.seen = this.clock; if (k.state !== 'ready') this.ask(k, gap + t.level * 40); }
        if (kids.every((k) => k.state === 'ready')) { kids.forEach(walk); return; }
      }
      if (t.state === 'ready') this.shown.push(t); else this.ask(t, t.level ? gap : -1e6);
    };
    for (let f = 0; f < 6; f++) walk(this.tile(f, 0, 0, 0));
    for (const t of this.shown) for (const m of [t.land, t.cover]) if (m) { m.visible = true; m.matrixWorld.multiplyMatrices(globe, t.frame); }
    if (this.tiles.size > KEEP) for (const t of [...this.tiles.values()].filter((t) => t.level && t.state === 'ready' && this.clock - t.seen > 8).sort((a, b) => a.seen - b.seen).slice(0, 12)) { this.toss(t); this.tiles.delete(t.key); }
  }
}
