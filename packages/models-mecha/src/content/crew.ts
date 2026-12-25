import { definePart, type PartBuilder } from '#engine';

/** A person is 0.62 units tall, which makes a mech about 26 metres. */
function person(b: PartBuilder, x: number, z: number, turn: number, o: { vest?: 'hazard' | 'white' | 'tertiary'; wand?: boolean; phase?: number } = {}) {
  const f = o.phase ?? 0;
  b.group({ at: [x, 0, z], rot: [0, turn, 0], panel: 0, crease: 0 }, () => {
    b.mirror((s) => b.box([0.075, 0.28, 0.09], { at: [0.05, 0.14, s === 'L' ? 0.03 : -0.02], mat: 'dark', taper: [0.8, 0.9], bevel: 0 }));
    b.box([0.2, 0.22, 0.12], { at: [0, 0.38, 0], mat: o.vest ?? 'white', taper: [1.15, 1], bevel: 0.02 });
    b.box([0.14, 0.18, 0.07], { at: [0, 0.4, -0.09], mat: 'frame', bevel: 0 });
    b.joint(`head${f}`, { at: [0, 0.5, 0], axis: 'x', min: -50, max: 30, rest: -24, sway: [9, 0.07, f] }, () => {
      b.sphere(0.075, { at: [0, 0.06, 0], mat: 'white', seg: 8, rows: 6 });
      b.box([0.09, 0.04, 0.03], { at: [0, 0.055, 0.065], mat: 'glow', bevel: 0 });
    });
    b.box([0.055, 0.24, 0.07], { at: [-0.14, 0.36, 0.01], rot: [-8, 0, -6], mat: o.vest ?? 'white', bevel: 0 });
    b.joint(`arm${f}`, { at: [0.14, 0.47, 0], axis: 'x', min: -170, max: 20, rest: o.wand ? -118 : -14, sway: o.wand ? [26, 0.55, f] : [3, 0.2, f] }, () => {
      b.box([0.055, 0.24, 0.07], { at: [0, -0.12, 0], mat: o.vest ?? 'white', bevel: 0 });
      if (o.wand) b.beam({ at: [0, -0.26, 0], rot: [90, 0, 0], r: 0.018, len: 0.2, color: 'heat' });
    });
  });
}

/** Two groups, one on either side. Coordinates suit feet that reach 3.4 to the side. Wider ones push the groups outward. */
function besideFeet(b: PartBuilder, left: () => void, right: () => void) {
  b.joint('reach', { slide: [-1, 0, 0], min: 3.4, max: 9, rest: 3.4 }, () => b.group({ at: [3.4, 0, 0] }, left));
  b.joint('reachRight', { slide: [1, 0, 0], min: 3.4, max: 9, rest: 0, follow: ['reach', 1] }, () => b.group({ at: [-3.4, 0, 0] }, right));
}

/** Ground crew and a power cart. They stand clear of the feet and show how big the unit is. */
export const crew = definePart({
  id: 'scene.crew', kind: 'scene', name: 'Ground crew', blurb: 'People for scale.',
  build(b) {
    besideFeet(b, () => {
      person(b, -3.7, 2.5, 118, { vest: 'hazard', wand: true, phase: 0.1 });
      person(b, -4.6, -0.4, 96, { phase: 0.8 });
      // Power cart with a beacon and a cable that runs off toward the unit.
      b.group({ at: [-4.9, 0, 1.1], rot: [0, 64, 0] }, () => {
        b.box([0.62, 0.34, 1.1], { at: [0, 0.32, 0], mat: 'hazard', bevel: 0.05 });
        b.box([0.56, 0.3, 0.36], { at: [0, 0.6, 0.34], mat: 'white', bevel: 0.05, taper: [0.9, 0.7] });
        b.box([0.5, 0.12, 0.02], { at: [0, 0.62, 0.53], mat: 'glass', bevel: 0 });
        b.box([0.5, 0.2, 0.5], { at: [0, 0.58, -0.24], mat: 'frame', bevel: 0.03 });
        for (const z of [-0.36, 0.36]) b.mirror(() => b.cyl(0.13, 0.09, { axis: 'x', at: [0.3, 0.13, z], mat: 'dark', seg: 10 }));
        b.mirror(() => b.box([0.1, 0.05, 0.02], { at: [0.2, 0.32, 0.56], mat: 'light', bevel: 0 }));
        b.cyl(0.04, 0.1, { at: [0, 0.8, 0.3], mat: 'heat', seg: 6 });
        b.flare({ at: [0, 0.86, 0.3], r: 0.34, color: 'heat', blink: 1.1 });
      });
      b.tube([[-4.5, 0.3, 0.9], [-3.9, 0.04, 0.5], [-3.1, 0.03, 0.9], [-2.5, 0.03, 0.3], [-2.1, 0.03, -0.3]], 0.035, { mat: 'dark', panel: 0 });
    }, () => {
      person(b, 3.9, 2.9, -112, { phase: 0.35 });
      person(b, 4.25, 2.62, -150, { vest: 'tertiary', phase: 0.6 });
    });
  },
});
