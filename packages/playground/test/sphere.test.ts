import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { Chart, Hop, Lens, Wrap, place } from '../src/game/sphere.ts';

const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z), R = 1500;
const near = (a: THREE.Vector3, b: THREE.Vector3, by = 1e-6) => expect(a.distanceTo(b), `${a.toArray()} and ${b.toArray()}`).toBeLessThan(by);

describe('maps of a planet', () => {
  const a = new Chart(R, place(35, 139)), b = new Chart(R, place(12, 170)), spots = [V(0, 0, 0), V(12, 4, -70), V(-230, 60, 140), V(900, 300, -400), V(-20, 2400, 5)];

  it('has axes that stand square to each other, with north up on the map and west to the left of it', () => {
    const [x, y, z] = [V(0, 0, 0), V(0, 0, 0), V(0, 0, 0)];
    for (const q of spots) {
      a.axes(q.x, q.z, x, y, z);
      near(V(0, 0, 0).crossVectors(x, y), z); near(V(0, 0, 0).crossVectors(y, z), x);
      near(y, a.toPlanet(q).normalize());
    }
    expect(a.z.y).toBeGreaterThan(0);
  });

  it('goes to the planet and back without losing anything', () => { for (const q of spots) near(a.toMap(a.toPlanet(q)), q, 1e-5); });

  it('keeps distances from the middle', () => { const o = a.toPlanet(V(0, 0, 0)), q = a.toPlanet(V(300, 0, 400)); expect(a.arc(o, q)).toBeCloseTo(500, 6); });

  it('takes places, speeds and headings to another map and back', () => {
    const there = new Hop(a, b), back = new Hop(b, a);
    for (const q of spots) {
      const v = V(3, -7, 11), to = there.point(q, V(0, 0, 0)), w = there.here(q).along(v.clone());
      expect(w.length()).toBeCloseTo(v.length(), 6);
      expect(w.y).toBeCloseTo(v.y, 6);
      near(back.point(to, V(0, 0, 0)), q, 1e-5);
      near(back.here(to).along(w.clone()), v, 1e-6);
      // A heading of 0 looks north on the map. After the hop it still points the same way over the ground.
      const yaw = there.here(q).turn, f = there.along(V(0, 0, 1));
      near(V(Math.sin(yaw), 0, Math.cos(yaw)), f, 1e-6);
    }
  });
});

describe('the picture of a planet', () => {
  const chart = new Chart(R, place(-20, 40)), other = new Chart(R, place(-5, 60)), lens = new Lens(), wrap = new Wrap(chart);
  const look = (x: number, z: number) => { lens.aim(chart, x, z); wrap.aim(lens.globe); wrap.foot.x = x; wrap.foot.z = z; };

  it('leaves everything under the camera where it is on the map', () => {
    for (const [x, z] of [[0, 0], [120, -40], [-500, 300]] as const) {
      look(x, z);
      for (const y of [0, 12, 900]) near(wrap.point(V(x, y, z)), V(x, y, z), 1e-6);
      near(wrap.point(V(x + 4, 3, z - 5)), V(x + 4, 3, z - 5), 0.1);
    }
  });

  it('lets the ground drop away with distance', () => {
    look(50, 50);
    expect(wrap.point(V(250, 0, 50)).y).toBeCloseTo(-(200 ** 2) / (2 * R), 0);
  });

  it('puts a spot in the same place from whichever map it comes', () => {
    look(80, 10);
    const second = new Wrap(other), hop = new Hop(chart, other), q = V(200, 30, 260);
    second.aim(lens.globe);
    near(second.point(hop.point(q, V(0, 0, 0))), wrap.point(q), 1e-5);
    near(lens.toMap(wrap.point(q), chart), q, 1e-5);
  });

  it('moves a whole machine without bending it', () => {
    look(-30, 90);
    const q = V(140, 20, 260), m = wrap.rigid(q);
    near(q.clone().applyMatrix4(m), wrap.point(q), 1e-6);
    near(q.clone().add(V(0, 5, 0)).applyMatrix4(m), wrap.point(q.clone().add(V(0, 5, 0))), 1e-6);
    near(q.clone().add(V(2, 0, 1)).applyMatrix4(m), wrap.point(q.clone().add(V(2, 0, 1))), 0.05);
    expect(m.determinant()).toBeCloseTo(1, 9);
  });
});
