import { definePart, type PartBuilder } from '#engine';

/** A person is 0.2 units tall, which makes a dreadmech about 85 metres. */
function person(b: PartBuilder, x: number, z: number, vest: 'hazard' | 'white' = 'white') {
  b.group({ at: [x, 0, z], panel: 0, crease: 0 }, () => {
    b.box([0.05, 0.09, 0.04], { at: [0, 0.045, 0], mat: 'dark', bevel: 0 });
    b.box([0.07, 0.08, 0.045], { at: [0, 0.13, 0], mat: vest, bevel: 0 });
    b.box([0.035, 0.035, 0.035], { at: [0, 0.19, 0], mat: 'white', bevel: 0 });
  });
}

function tank(b: PartBuilder, x: number, z: number, turn: number, aim: number) {
  b.group({ at: [x, 0, z], rot: [0, turn, 0], panel: 0 }, () => {
    b.mirror(() => b.prism([[-0.44, 0.02], [0.44, 0.02], [0.54, 0.12], [0.46, 0.2], [-0.46, 0.2], [-0.54, 0.12]], 0.13, { axis: 'x', at: [0.23, 0, 0], mat: 'dark', bevel: 0.02 }));
    b.prism([[-0.5, 0.16], [0.42, 0.14], [0.52, 0.2], [0.24, 0.29], [-0.5, 0.29]], 0.5, { axis: 'x', mat: 'secondary', bevel: 0.03 });
    b.group({ at: [0, 0.3, -0.04], rot: [0, aim, 0] }, () => {
      b.box([0.36, 0.13, 0.44], { at: [0, 0.06, 0], mat: 'secondary', bevel: 0.05, taper: [0.8, 0.8] });
      b.cyl(0.025, 0.6, { axis: 'z', at: [0, 0.07, 0.5], rot: [-6, 0, 0], mat: 'joint', seg: 6 });
      b.box([0.05, 0.03, 0.05], { at: [0.1, 0.14, -0.1], mat: 'light', bevel: 0 });
    });
  });
}

function truck(b: PartBuilder, x: number, z: number, turn: number) {
  b.group({ at: [x, 0, z], rot: [0, turn, 0], panel: 0 }, () => {
    b.box([0.26, 0.1, 0.8], { at: [0, 0.12, 0], mat: 'dark', bevel: 0.01 });
    b.box([0.27, 0.22, 0.22], { at: [0, 0.24, 0.3], mat: 'hazard', bevel: 0.03 });
    b.box([0.24, 0.07, 0.02], { at: [0, 0.29, 0.415], mat: 'glass', bevel: 0 });
    b.cyl(0.13, 0.5, { axis: 'z', at: [0, 0.28, -0.12], mat: 'white', seg: 10, bevel: 0.02 });
    for (const w of [-0.28, -0.1, 0.28]) b.mirror(() => b.cyl(0.07, 0.05, { axis: 'x', at: [0.13, 0.07, w], mat: 'frame', seg: 8 }));
    b.mirror(() => b.box([0.04, 0.03, 0.02], { at: [0.08, 0.17, 0.42], mat: 'light', bevel: 0 }));
  });
}

/** Tanks, a fuel truck and a handful of people. They stand clear of the feet and show how big the thing between them is. */
export const crew = definePart({
  id: 'scene.crew', kind: 'scene', name: 'Ground crew', blurb: 'Tanks for scale.',
  build(b) {
    // Coordinates suit feet that reach 2.4 to the side. Wider ones push both groups outward.
    b.joint('reach', { slide: [-1, 0, 0], min: 2.4, max: 9, rest: 2.4 }, () => b.group({ at: [2.4, 0, 0] }, () => {
      tank(b, -3.4, 1.9, 24, -30);
      tank(b, -4.6, 0.4, 40, 10);
      person(b, -3.1, 0.7, 'hazard'); person(b, -3.26, 0.8); person(b, -4.0, 2.6);
    }));
    b.joint('reachRight', { slide: [1, 0, 0], min: 2.4, max: 9, rest: 0, follow: ['reach', 1] }, () => b.group({ at: [-2.4, 0, 0] }, () => {
      truck(b, 3.7, 1.2, -140);
      tank(b, 4.7, 2.4, -30, 20);
      person(b, 3.2, 2.1, 'hazard'); person(b, 3.36, 2.0, 'hazard'); person(b, 3.1, 0.3); person(b, 4.2, 0.6);
      b.tube([[3.4, 0.2, 0.9], [2.9, 0.03, 0.4], [2.4, 0.03, 0.5], [1.9, 0.03, 0.1]], 0.02, { mat: 'dark', panel: 0 });
    }));
  },
});
