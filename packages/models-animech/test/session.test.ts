import * as THREE from 'three';
import { describe, expect, it, vi } from 'vitest';
import { PartRegistry, decodeBlueprint, definePart, encodeBlueprint, mirrorPath, missingParts, paintAt, parseBlueprint, randomParams, randomUnit, range, resolve, walk, type Blueprint, type Pose } from '#engine';
import { Session } from '../src/engine/assembly/session.ts';
import { Unit } from '../src/engine/assembly/unit.ts';
import { CameraRig } from '../src/engine/stage/camera.ts';

/** A tiny catalogue, so these tests do not depend on real content. */
const body = definePart({ id: 'body.a', kind: 'body', name: 'A', blurb: 'test body', build(b) {
  b.box([1, 1, 1]);
  b.mirror((s) => b.socket(`arm.${s}`, { at: [1, 0, 0], accepts: 'arm', default: 'arm.a' }));
  for (const i of [1, 2, 3]) b.socket(`gun${i}`, { accepts: 'gun', group: 'guns' });
} });
const body2 = definePart({ id: 'body.b', kind: 'body', name: 'B', blurb: 'other body', build(b) { b.box([2, 1, 1]); b.mirror((s) => b.socket(`arm.${s}`, { accepts: 'arm' })); } });
const arm = (id: string) => definePart({ id, kind: 'arm', name: id, blurb: 'test arm', params: { length: range('Length', 1, 3, 2) }, build(b, p) {
  b.joint('elbow', { axis: 'x', min: -90, max: 0 }, () => { b.box([0.2, p.length, 0.2]); b.socket('hand', { accepts: 'gun' }); });
} });
const gun = (id: string) => definePart({ id, kind: 'gun', name: id, blurb: 'test gun', build(b) { b.cyl(0.1, 1); } });
const registry = PartRegistry.fromModules({ m: { body, body2, arms: [arm('arm.a'), arm('arm.b')], guns: [gun('gun.a'), gun('gun.b')] } });

const bp = (): Blueprint => ({ v: 1, name: 'T', number: '1', emblem: 'delta', pose: 'p', root: { part: 'body.a' }, livery: { colors: {}, pattern: 'none', patternAmount: 0, circuit: 0, wear: 0, grime: 0, shadow: '#000000' } });
const at = (s: Session, path: string) => [...walk(s.resolved)].find((n) => n.path === path)?.node;

describe('blueprints', () => {
  it('fills socket defaults and respects deliberate gaps', () => {
    expect([...walk(resolve(registry, { part: 'body.a' }))].map((n) => n.path)).toEqual(['', 'arm.L', 'arm.R']);
    expect([...walk(resolve(registry, { part: 'body.a', children: { 'arm.L': null } }))].map((n) => n.path)).toEqual(['', 'arm.R']);
  });
  it('falls back to the default when a stored part is unknown or does not fit', () => {
    const r = resolve(registry, { part: 'body.a', children: { 'arm.L': { part: 'arm.deleted' }, 'arm.R': { part: 'gun.a' } } });
    expect([...walk(r)].slice(1).map((n) => n.node.part)).toEqual(['arm.a', 'arm.a']);
  });
  it('mirrors only the paired segment', () => {
    const r = resolve(registry, { part: 'body.a', children: { 'arm.L': { part: 'arm.a', children: { hand: { part: 'gun.a' } } } } });
    expect(mirrorPath(r, 'arm.L/hand')).toBe('arm.R/hand');
    expect(mirrorPath(r, 'gun1')).toBeNull();
  });
  it('finds the mount that really is the mirror image when pairs are nested', () => {
    const r = resolve(nested, { part: 'base.a' }), u = new Unit(nested);
    u.rebuild(r, new THREE.Material(), () => 0);
    u.update(0.016, input());
    const place = (path: string) => u.socketObject(path)!.matrixWorld.elements.slice(12, 15);
    for (const path of ['claw.L/tip.L', 'claw.R/tip.L', 'claw.L/tip.R']) {
      const [x, y, z] = place(path);
      expect(place(mirrorPath(r, path)!), path).toEqual([expect.closeTo(-x!), expect.closeTo(y!), expect.closeTo(z!)]);
    }
  });
  it('survives a round trip through a share link', async () => {
    const b = { ...bp(), name: 'ゼロ + test' };
    expect(await decodeBlueprint(await encodeBlueprint(b))).toEqual(b);
  });
  it('random units are reproducible and mirror their pairs', () => {
    const u = randomUnit(registry, 'body', 'seed');
    expect(randomUnit(registry, 'body', 'seed')).toEqual(u);
    expect(u.children!['arm.L']).toEqual(u.children!['arm.R']);
  });
  it('random units always keep the standard fittings of the root', () => {
    for (let i = 0; i < 40; i++) {
      const u = randomUnit(registry, 'body', `s${i}`);
      if (u.part === 'body.a') expect(u.children!['arm.L']).not.toBeNull();
    }
  });
});

describe('session', () => {
  it('edits both sides with symmetry on, one side with it off', () => {
    const s = new Session(registry, bp());
    s.mount('arm.L/hand', 'gun.a');
    expect(at(s, 'arm.R/hand')?.part).toBe('gun.a');
    s.symmetric = false;
    s.mount('arm.L/hand', 'gun.b');
    expect([at(s, 'arm.L/hand')?.part, at(s, 'arm.R/hand')?.part]).toEqual(['gun.b', 'gun.a']);
  });
  it('keeps children when the parent part is swapped', () => {
    const s = new Session(registry, bp());
    s.mount('arm.L/hand', 'gun.a');
    s.mount('arm.L', 'arm.b');
    expect([at(s, 'arm.L')?.part, at(s, 'arm.L/hand')?.part]).toEqual(['arm.b', 'gun.a']);
    s.mount('', 'body.b');
    expect(at(s, 'arm.R/hand')?.part).toBe('gun.a');
  });
  it('fills a whole group at once', () => {
    const s = new Session(registry, bp());
    s.mountGroup('gun1', 'gun.b');
    expect(['gun1', 'gun2', 'gun3'].map((p) => at(s, p)?.part)).toEqual(['gun.b', 'gun.b', 'gun.b']);
  });
  it('fills a group whose mounts sit on different parts', () => {
    const pod = definePart({ id: 'pod.a', kind: 'pod', name: 'P', blurb: 'one gun', build(b) { b.box([1, 1, 1]); b.socket('gun', { accepts: 'gun', group: 'guns' }); } });
    const deck = definePart({ id: 'deck.a', kind: 'deck', name: 'D', blurb: 'two pods', build(b) { b.box([1, 1, 1]); for (const i of [1, 2]) b.socket(`pod${i}`, { accepts: 'pod', default: 'pod.a' }); b.socket('gun', { accepts: 'gun', group: 'guns' }); } });
    const s = new Session(PartRegistry.fromModules({ m: { pod, deck, g: gun('gun.a') } }), { ...bp(), root: { part: 'deck.a' } });
    expect(s.group('pod1/gun').sort()).toEqual(['gun', 'pod1/gun', 'pod2/gun']);
    s.mountGroup('pod1/gun', 'gun.a');
    expect(['gun', 'pod1/gun', 'pod2/gun'].map((p) => at(s, p)?.part)).toEqual(['gun.a', 'gun.a', 'gun.a']);
    s.undo();
    expect(at(s, 'gun')).toBeUndefined();
  });
  it('folds a slider drag into one undo step', () => {
    const s = new Session(registry, bp());
    for (const v of [1.2, 1.6, 2.4]) s.setParam('arm.L', 'length', v);
    expect(at(s, 'arm.R')?.params?.length).toBe(2.4);
    s.undo();
    expect(at(s, 'arm.R')?.params).toBeUndefined();
    s.redo();
    expect(at(s, 'arm.R')?.params?.length).toBe(2.4);
  });
  it('drops the selection when its socket disappears', () => {
    const s = new Session(registry, bp());
    s.selected = 'gun1';
    s.mount('', 'body.b');
    expect(s.selected).toBe('');
  });
  it('clears joint overrides back to the pose', () => {
    const s = new Session(registry, bp());
    s.setJoints([{ path: 'arm.L', channel: 'elbow', value: -40 }], 'k');
    expect(at(s, 'arm.R')?.joints).toEqual({ elbow: -40 });
    s.setJoints([{ path: 'arm.L', channel: 'elbow', value: null }], '');
    expect(at(s, 'arm.L')?.joints).toBeUndefined();
  });
});

describe('coming from outside', () => {
  it('fills in whatever a hand-written blueprint leaves out', () => {
    const b = parseBlueprint('{"v":1,"root":{"part":"body.a","params":null,"joints":{"elbow":"x","knee":4},"children":{"gun1":null,"gun2":{"nope":1}}}}');
    expect(b.livery.shadow).toMatch(/^#/);
    expect(b.livery.colors).toEqual({});
    expect(b.root).toEqual({ part: 'body.a', joints: { knee: 4 }, children: { gun1: null } });
    expect(() => new Session(registry, b)).not.toThrow();
  });
  it('rejects things that are not blueprints', () => {
    for (const s of ['{}', '[]', 'null', '{"v":2,"root":{"part":"body.a"}}', '{"v":1,"root":{}}']) expect(() => parseBlueprint(s), s).toThrow();
  });
  it('names the parts this catalogue does not have', () => {
    expect(missingParts(registry, { part: 'body.a', children: { 'arm.L': { part: 'arm.new', children: { hand: { part: 'gun.a' } } }, 'arm.R': { part: 'arm.new' } } })).toEqual(['arm.new']);
  });
  it('keeps the first of two parts with the same id and reports the second', () => {
    const r = PartRegistry.fromModules({ 'a.ts': { x: gun('gun.a') }, 'b.ts': { x: gun('gun.a') } });
    expect(r.all()).toHaveLength(1);
    expect(r.problems[0]).toContain('b.ts');
  });
});

describe('mistakes in part files', () => {
  const broken = definePart({ id: 'gun.nan', kind: 'gun', name: 'NaN', blurb: 'broken gun', params: { len: range('Length', 1, 3, 2) }, build(b, p) { b.box([1, p.len === 2 ? NaN : 1, 1]); } });
  it('a part with broken geometry becomes a crate and is named', () => {
    const log = vi.spyOn(console, 'error').mockImplementation(() => {});
    const r = PartRegistry.fromModules({ 'g.ts': { broken } });
    expect(r.template('gun.nan').triangles).toBeGreaterThan(0);
    expect(r.problems.join()).toContain('gun.nan');
    r.strict = true;
    expect(() => r.template('gun.nan', { len: 2.001 })).not.toThrow();
    log.mockRestore();
  });
  it('misspelled colours and shots are named', () => {
    const wrong = (build: Parameters<typeof definePart>[0]['build']) => {
      const r = PartRegistry.fromModules({ m: { p: definePart({ id: 'gun.typo', kind: 'gun', name: 'Typo', blurb: 'misspelled gun', build }) } });
      r.strict = true;
      return () => r.template('gun.typo');
    };
    expect(wrong((b) => { b.box([1, 1, 1], { mat: 'primry' as never }); })).toThrow('primry');
    expect(wrong((b) => { b.box([1, 1, 1]); b.motes({ r: 1, color: 'energi' as never }); })).toThrow('energi');
    expect(wrong((b) => { b.box([1, 1, 1]); b.muzzle({ shot: 'lazer' as never }); })).toThrow('lazer');
  });
  it('strict mode throws, for the tests', () => {
    const r = PartRegistry.fromModules({ 'g.ts': { broken } });
    r.strict = true;
    expect(() => r.template('gun.nan')).toThrow('gun.nan');
  });
  it('notices a file whose part was never exported', () => {
    const r = PartRegistry.fromModules({ './parts/guns/lost.ts': {}, './parts/guns/_kit.ts': {} });
    expect(r.problems).toHaveLength(1);
    expect(r.problems[0]).toContain('lost.ts');
  });
});

describe('randomiser', () => {
  it('stays near defaults and mostly leaves sliders alone whose default is an end', () => {
    let n = 0;
    const rng = () => ((n = (n * 16807 + 11) % 2147483647) / 2147483647);
    const rolls = Array.from({ length: 400 }, () => randomParams({ neck: range('Neck', 0, 13, 0), len: range('Length', 1, 5, 2) }, rng));
    const neck = rolls.map((r) => r.neck as number).sort((a, b) => a - b), len = rolls.map((r) => r.len as number);
    expect(neck[200]).toBeLessThan(0.5);
    expect(Math.min(...len)).toBeGreaterThanOrEqual(1);
    expect(Math.max(...len)).toBeLessThanOrEqual(5);
    expect(len.filter((v) => v > 1.3 && v < 3.5).length).toBeGreaterThan(200);
  });
  it('respects the room a socket declares', () => {
    const big = definePart({ id: 'gun.big', kind: 'gun', name: 'Big', blurb: 'huge gun', build(b) { b.box([9, 1, 1]); } });
    const host = definePart({ id: 'body.tight', kind: 'body', name: 'Tight', blurb: 'small sockets', build(b) { b.box([1, 1, 1]); b.socket('slot', { accepts: 'gun', room: [2, 2, 2] }); } });
    const r = PartRegistry.fromModules({ m: { host, big, small: gun('gun.a') } });
    const got = Array.from({ length: 60 }, (_, i) => randomUnit(r, 'body', `r${i}`).children!.slot?.part);
    expect(got).toContain('gun.a');
    expect(got).not.toContain('gun.big');
  });
});

describe('editing details', () => {
  it('takes back an edit that cannot be shown', () => {
    const s = new Session(registry, bp());
    s.setMeta({ name: 'FINE' });
    const before = s.bp;
    s.on(() => { if (s.bp.name === 'BAD') throw new Error('cannot draw this'); });
    expect(() => s.setMeta({ name: 'BAD' })).toThrow('cannot draw this');
    expect(s.bp).toBe(before);
    s.undo();
    expect(s.bp.name).toBe('T');
  });
  it('mounting what is already there changes nothing', () => {
    const s = new Session(registry, bp());
    s.setParam('arm.L', 'length', 2.6);
    const before = s.bp;
    s.mount('arm.L', 'arm.a');
    expect(s.bp).toBe(before);
  });
  it('arming one hand leaves a different weapon in the other alone', () => {
    const s = new Session(registry, bp());
    s.symmetric = false;
    s.mount('arm.R/hand', 'gun.a');
    s.symmetric = true;
    s.mount('arm.L/hand', 'gun.b');
    expect([at(s, 'arm.L/hand')?.part, at(s, 'arm.R/hand')?.part]).toEqual(['gun.b', 'gun.a']);
    expect(s.oddTwin('arm.L/hand')).toBe('arm.R/hand');
  });
  it('copies a mount with its shape to the other side on request', () => {
    const s = new Session(registry, bp());
    s.symmetric = false;
    s.setParam('arm.L', 'length', 2.6);
    s.mount('arm.R', 'arm.b');
    s.mirror('arm.L');
    expect(at(s, 'arm.R')).toMatchObject({ part: 'arm.a', params: { length: 2.6 } });
    expect(s.oddTwin('arm.L')).toBeNull();
  });
  it('swapping a part keeps what was on it, defaults included, until it is refitted', () => {
    const s = new Session(registry, bp());
    s.mount('', 'body.b');
    expect([at(s, 'arm.L')?.part, at(s, 'arm.R')?.part]).toEqual(['arm.a', 'arm.a']);
    s.refit('');
    expect(at(s, 'arm.L')).toBeUndefined();
  });
  it('keeps joint angles when a limb is swapped', () => {
    const s = new Session(registry, bp());
    s.setJoints([{ path: 'arm.L', channel: 'elbow', value: -40 }], '');
    s.mount('arm.L', 'arm.b');
    expect(at(s, 'arm.L')).toMatchObject({ part: 'arm.b', joints: { elbow: -40 } });
  });
  it('sliders leave the twin alone when it holds a different part', () => {
    const s = new Session(registry, bp());
    s.symmetric = false;
    s.mount('arm.R', 'arm.b');
    s.symmetric = true;
    s.setParam('arm.L', 'length', 1.5);
    s.rollParams('arm.L');
    expect(at(s, 'arm.R')?.params).toBeUndefined();
  });
  it('a slow drag is still one undo step while the button is held', () => {
    vi.useFakeTimers();
    const s = new Session(registry, bp());
    s.hold(true);
    s.setParam('arm.L', 'length', 1.2);
    vi.advanceTimersByTime(5000);
    s.setParam('arm.L', 'length', 1.9);
    s.hold(false);
    s.setParam('arm.L', 'length', 2.9);
    s.undo();
    expect(at(s, 'arm.L')?.params?.length).toBe(1.9);
    s.undo();
    expect(at(s, 'arm.L')?.params).toBeUndefined();
    vi.useRealTimers();
  });
  it('a painted part keeps the colours it inherits', () => {
    const r = resolve(registry, { part: 'body.a', paint: { primary: '#111111', trim: '#222222' }, children: { 'arm.L': { part: 'arm.a', paint: { trim: '#333333' }, children: { hand: { part: 'gun.a' } } } } });
    expect(paintAt(r, 'arm.L/hand')).toEqual({ primary: '#111111', trim: '#333333' });
    expect(paintAt(r, 'arm.R')).toEqual({ primary: '#111111', trim: '#222222' });
  });
});

describe('randomiser', () => {
  const twoGuns = definePart({ id: 'rig.a', kind: 'rig', name: 'R', blurb: 'handed pair', build(b) { b.box([1, 1, 1]); b.mirror((s) => b.socket(`gun.${s}`, { accepts: 'gun', default: 'gun.a', handed: true })); } });
  const reg = PartRegistry.fromModules({ m: { twoGuns, guns: [gun('gun.a'), gun('gun.b')] } });
  it('may fill a handed pair differently on each side', () => {
    const units = Array.from({ length: 40 }, (_, i) => randomUnit(reg, 'rig', `h${i}`).children!);
    expect(units.some((c) => c['gun.L']?.part !== c['gun.R']?.part)).toBe(true);
    expect(units.some((c) => c['gun.L']?.part === c['gun.R']?.part)).toBe(true);
  });
  it('rolls only values the slider can reach', () => {
    const d = range('x', 0.25, 1.75, 1, 0.5);
    let n = 0;
    for (let i = 0; i < 50; i++) { const v = randomParams({ x: d }, () => ((n += 0.37) % 1)).x as number; expect((v - 0.25) / 0.5 % 1).toBeCloseTo(0, 6); }
  });
});

const claw = definePart({ id: 'claw.a', kind: 'claw', name: 'C', blurb: 'left and right fingers', build(b) { b.box([0.1, 0.1, 0.1]); b.mirror((s) => b.socket(`tip.${s}`, { at: [0.3, 0.2, 0.1], accepts: 'gun', default: 'gun.a' })); } });
const base = definePart({ id: 'base.a', kind: 'base', name: 'B', blurb: 'two claws', build(b) { b.box([1, 1, 1]); b.mirror((s) => b.socket(`claw.${s}`, { at: [1, 0, 0], accepts: 'claw', default: 'claw.a' })); } });
const nested = PartRegistry.fromModules({ m: { base, claw, g: gun('gun.a') } });
const input = (over: Partial<Parameters<Unit['update']>[1]> = {}) => ({ pose: { id: '', name: '', joints: {}, grounded: true }, time: 0, deploy: 0, firing: false, aim: null, groundKinds: ['foot'], idle: false, floorY: -5, ...over });

describe('live unit', () => {
  const twin = definePart({ id: 'twin.a', kind: 'twin', name: 'T', blurb: 'two barrels', build(b) {
    for (const i of [0, 1]) b.joint(`kick${i}`, { slide: 'z', min: -1, max: 1, recoil: -0.3 }, () => { b.cyl(0.1, 1); b.muzzle({ shot: 'bolt' }); });
  } });
  const reg = PartRegistry.fromModules({ m: { base, claw, twin, g: gun('gun.a') } });
  const build = (part: string) => { const u = new Unit(reg); u.rebuild(resolve(reg, { part }), new THREE.Material(), () => 0); return u; };

  it('takes its side from the outermost socket', () => {
    const u = build('base.a');
    expect(u.byPath.get('claw.R/tip.L')!.side).toBe('R');
    expect(u.byPath.get('claw.L/tip.R')!.side).toBe('L');
  });
  it('a shot kicks only its own barrel', () => {
    const [i] = build('twin.a').instances;
    const u = build('twin.a');
    const inst = u.instances[0]!;
    u.recoil(inst.fx[1]!);
    expect(inst.joints.map((j) => j.kick)).toEqual([0, -0.3]);
    expect(i!.joints.every((j) => j.kick === 0)).toBe(true);
  });
  it('stands on real vertices, not on bounding boxes', () => {
    const foot = definePart({ id: 'foot.a', kind: 'foot', name: 'F', blurb: 'tilted ball', build(b) { b.joint('tilt', { axis: 'x', rest: 45 }, () => { b.sphere(1); }); } });
    const r = PartRegistry.fromModules({ m: { foot } });
    const u = new Unit(r);
    u.rebuild(resolve(r, { part: 'foot.a' }), new THREE.Material(), () => 0);
    for (let i = 0; i < 120; i++) u.update(0.05, input());
    expect(u.object.matrixWorld.elements[13]).toBeCloseTo(-4, 1);
    // Hovering is measured from the same foot.
    for (let i = 0; i < 120; i++) u.update(0.05, input({ pose: { id: '', name: '', joints: {}, grounded: false, height: 0.5 } }));
    expect(u.object.matrixWorld.elements[13]).toBeCloseTo(-3.5, 1);
  });
  const legs = (...at: [string, number, number][]) => {
    const leg = definePart({ id: 'leg.a', kind: 'foot', name: 'L', blurb: 'one stiff leg', build(b) { b.joint('hip', { axis: 'x', min: -90, max: 90 }, () => { b.box([0.2, 2, 0.2], { at: [0, -1, 0] }); }); } });
    const tail = definePart({ id: 'tail.a', kind: 'tail', name: 'T', blurb: 'hangs down', build(b) { b.box([0.1, 0.1, 5], { at: [0, 0, -2.5] }); } });
    const sword = definePart({ id: 'sword.a', kind: 'sword', name: 'S', blurb: 'hangs too', build(b) { b.box([0.1, 4, 0.1], { at: [0, -2, 0] }); } });
    const folder = definePart({ id: 'sword.b', kind: 'sword', name: 'S', blurb: 'slides out in combat', build(b) { b.joint('out', { slide: 'y', min: -3, max: 0, deploy: -3 }, () => { b.box([0.1, 1, 0.1], { at: [0, -0.5, 0] }); }); } });
    const body = definePart({ id: 'body.a', kind: 'body', name: 'B', blurb: 'legs, sword and tail', build(b) {
      b.joint('waist', { axis: 'x', min: -40, max: 40 }, () => {
        b.box([1, 1, 1]);
        for (const [id, x, z] of at) b.mirror((side) => b.socket(`${id}.${side}`, { at: [x, 0, z], accepts: 'foot', default: 'leg.a' }));
        b.socket('sword', { at: [0, 0, 1], accepts: 'sword' });
        b.socket('tail', { at: [0, 0, -1], rot: [-60, 0, 0], accepts: 'tail', trails: true });
      });
    } });
    return PartRegistry.fromModules({ m: { leg, tail, sword, folder, body } });
  };
  it('hover height knows joints that follow one declared after them', () => {
    // The shin hangs straight down once the knee, declared later, has turned to 90.
    const leg = definePart({ id: 'leg.b', kind: 'foot', name: 'L', blurb: 'folds', build(b) {
      b.joint('shin', { axis: 'x', min: -90, max: 90, follow: ['knee', -1] }, () => {
        b.joint('knee', { axis: 'x', min: 0, max: 90, rest: 0 }, () => { b.box([0.1, 0.1, 0.1], { bevel: 0 }); });
        b.box([0.2, 0.2, 3], { at: [0, 0, 1.5], bevel: 0 });
      });
    } });
    const r = PartRegistry.fromModules({ m: { leg } }), u = new Unit(r);
    u.rebuild(resolve(r, { part: 'leg.b' }), new THREE.Material(), () => 0);
    for (const knee of [90, 0, 45]) {
      const pose = { id: '', name: '', joints: { knee }, grounded: false, height: 0.5 };
      for (let i = 0; i < 200; i++) u.update(0.05, input({ pose }));
      expect(Math.min(...u.corners().map((p) => p.y)), `knee ${knee}`).toBeCloseTo(-4.5, 2);
    }
  });
  const settle = (reg: PartRegistry, children: Blueprint['root']['children'], pose: Partial<Pose>, joints = {}) => {
    const u = new Unit(reg);
    u.rebuild(resolve(reg, { part: 'body.a', children: children!, joints }), new THREE.Material(), () => 0);
    for (let i = 0; i < 200; i++) u.update(0.05, input({ pose: { id: '', name: '', joints: {}, grounded: true, ...pose } }));
    return u;
  };
  const low = (u: Unit, path: string) => Math.min(...u.corners(path).map((p) => p.y));

  it('hovers at a height that depends on the pose, not on limbs bent by hand', () => {
    const reg = legs(['leg', 0.5, 0]), pose = { grounded: false, height: 0.5 }, y = (u: Unit) => u.object.matrixWorld.elements[13]!;
    const free = settle(reg, {}, pose);
    expect(low(free, 'leg.L')).toBeCloseTo(-4.5, 2);
    expect(y(settle(reg, { 'leg.L': { part: 'leg.a', joints: { hip: 80 } }, 'leg.R': { part: 'leg.a', joints: { hip: 80 } } }, pose))).toBeCloseTo(y(free), 5);
    // Something longer than the legs pushes the unit up instead of going through the deck. If it unfolds, only then.
    expect(low(settle(reg, { sword: { part: 'sword.a' } }, pose), 'sword')).toBeCloseTo(-4.85, 2);
    const folding = settle(reg, { sword: { part: 'sword.b' } }, pose);
    expect(low(folding, 'leg.L')).toBeCloseTo(-4.5, 2);
    for (let i = 0; i < 200; i++) folding.update(0.05, input({ deploy: 1, pose: { id: '', name: '', joints: {}, ...pose } }));
    expect(low(folding, 'sword')).toBeCloseTo(-4.85, 2);
  });
  it('more than two legs stay level while the body leans', () => {
    const reg = legs(['front', 0.8, 1], ['back', 0.8, -1]), plant = { side: 'L' as const, channels: { hip: 1 } };
    const u = settle(reg, {}, { plant, attitude: [12, 30, 5], joints: { waist: 20, hip: 40 } });
    for (const leg of ['front.L', 'front.R', 'back.L', 'back.R']) expect(low(u, leg), leg).toBeCloseTo(-5, 2);
    // The rig panel shows the angle the legs really have.
    const hip = u.byPath.get('front.L')!.joints[0]!;
    expect(u.stance(hip, { pose: { id: '', name: '', grounded: true, plant, joints: { hip: 40 } }, groundKinds: ['foot'] })).toBeCloseTo(hip.value, 5);
  });
  it('levels a four-legged body smoothly, without a jump between poses', () => {
    const reg = legs(['front', 0.8, 1], ['back', 0.8, -1]), u = settle(reg, {}, { grounded: false, height: 0.5, attitude: [38, -20, 6] });
    const up = () => new THREE.Vector3().setFromMatrixColumn(u.byPath.get('front.L')!.object.matrixWorld, 1);
    const go = (pose: Partial<Pose>) => {
      let was = up(), most = 0;
      for (let i = 0; i < 180; i++) { u.update(1 / 60, input({ pose: { id: '', name: '', joints: {}, grounded: true, ...pose } })); most = Math.max(most, up().angleTo(was)); was = up(); }
      return THREE.MathUtils.radToDeg(most);
    };
    const lunge: Partial<Pose> = { plant: { side: 'L', channels: { hip: 1 } }, attitude: [6, 12, 0], joints: { waist: 20 } };
    expect(go(lunge), 'into the lunge').toBeLessThan(14);
    expect(up().y).toBeCloseTo(1, 3);
    expect(go({ grounded: false, height: 0.5, attitude: [38, -20, 6] }), 'out of it').toBeLessThan(14);
  });
  it('tails swing up instead of going through the deck', () => {
    const reg = legs(['leg', 0.5, 0]), u = settle(reg, { tail: { part: 'tail.a' } }, {});
    expect(low(u, 'leg.L')).toBeCloseTo(-5, 2);
    expect(low(u, 'tail')).toBeGreaterThan(-5.01);
    expect(low(u, 'tail')).toBeLessThan(-4.8);
  });
  it('joints stop at their limits and reach their combat position', () => {
    const lid = definePart({ id: 'lid.a', kind: 'lid', name: 'L', blurb: 'lid and hinge', build(b) {
      b.joint('hinge', { axis: 'x', min: -30, max: 40 }, () => { b.box([1, 1, 1]); });
      b.joint('cover', { axis: 'y', min: 0, max: 90, deploy: 70 }, () => { b.box([1, 1, 1]); });
    } });
    const r = PartRegistry.fromModules({ m: { lid } }), u = new Unit(r);
    u.rebuild(resolve(r, { part: 'lid.a' }), new THREE.Material(), () => 0);
    const [hinge, cover] = u.instances[0]!.joints, run = (hingeTo: number, deploy: number) => {
      for (let i = 0; i < 120; i++) u.update(0.05, input({ deploy, pose: { id: '', name: '', joints: { hinge: hingeTo }, grounded: true } }));
    };
    run(400, 0);
    expect([hinge!.value, cover!.value]).toEqual([expect.closeTo(40, 1), expect.closeTo(0, 1)]);
    run(-400, 1);
    expect([hinge!.value, cover!.value]).toEqual([expect.closeTo(-30, 1), expect.closeTo(70, 1)]);
  });
  it('mirrored shapes keep their outsides out', () => {
    const wedge = definePart({ id: 'wedge.a', kind: 'wedge', name: 'W', blurb: 'one box a side', build(b) { b.mirror(() => { b.box([1, 1, 1], { at: [2, 0, 0] }); }); } });
    const g = PartRegistry.fromModules({ m: { wedge } }).template('wedge.a').bones.find((b) => b.geometry)!.geometry!;
    const p = g.getAttribute('position'), n = g.getAttribute('normal'), v = (a: typeof p, i: number) => new THREE.Vector3().fromBufferAttribute(a, i);
    let sides = 0;
    for (let i = 0; i < p.count; i += 3) {
      const [a, b, c] = [v(p, i), v(p, i + 1), v(p, i + 2)], middle = new THREE.Vector3(a.x > 0 ? 2 : -2, 0, 0), out = a.clone().add(b).add(c).divideScalar(3).sub(middle);
      sides |= a.x > 0 ? 1 : 2;
      expect(b.clone().sub(a).cross(c.clone().sub(a)).dot(out), 'winding').toBeGreaterThan(0);
      expect(v(n, i).dot(out), 'normal').toBeGreaterThan(0);
    }
    expect(sides, 'both sides exist').toBe(3);
  });
});

describe('camera', () => {
  it('leaves the isometric view the way it came in, unless it was turned to another corner', () => {
    const cam = new CameraRig(), at = () => [((cam.goal.yaw % 360) + 360) % 360, cam.goal.pitch];
    cam.look(90, 74);
    cam.setIso(true);
    expect(cam.setIso(false)).toBe(true);
    expect(at()).toEqual([90, 74]);
    cam.setIso(true);
    cam.step(1);
    expect(cam.setIso(false)).toBe(false);
    expect(cam.goal.pitch).toBe(14);
  });
  it('never turns more than half a circle, however fast it is sent around', () => {
    const cam = new CameraRig();
    let before = 0;
    for (const yaw of [180, 0, 180, -90, 350, 45, 225, 1000, 52]) {
      cam.turn({ yaw, pitch: 10 });
      expect(Math.abs(cam.goal.yaw - cam.yaw), `to ${yaw}`).toBeLessThanOrEqual(180);
      expect(((cam.goal.yaw - yaw) % 360 + 360) % 360, `to ${yaw}`).toBeCloseTo(0, 6);
      for (let i = 0; i < 5; i++) cam.update(0.016, 1.6, 320, 200);
      expect(cam.yaw).not.toBe(before);
      before = cam.yaw;
    }
  });
  it('cannot leave the four corners of the isometric view', () => {
    const cam = new CameraRig(), locked = (what: string) => { expect(cam.goal.pitch, what).toBe(cam.isoPitch); expect((cam.goal.yaw - 45) % 90, what).toBeCloseTo(0, 6); };
    cam.look(52, 20);
    cam.setIso(true);
    locked('on');
    cam.turn({ yaw: 232, pitch: -22 });
    locked('turned');
    cam.look(7, 4);
    locked('sent to a view');
    cam.step(1);
    locked('stepped');
    cam.orbit(31, 12);
    cam.settle();
    locked('dragged');
  });
  it('fits things of any size, and stops at the limit it is given', () => {
    const cam = new CameraRig(), box = (r: number) => [-r, r].flatMap((x) => [-r, r].flatMap((y) => [-r, r].map((z) => new THREE.Vector3(x, y, z))));
    for (const r of [0, 0.01, 1, 40]) for (const flat of [0, 1]) {
      cam.goal.flat = flat;
      cam.fit(box(r), 400, 300, 600);
      expect(Number.isFinite(cam.goal.height) && cam.goal.target.toArray().every(Number.isFinite), `size ${r}`).toBe(true);
    }
    cam.minHeight = 0.01;
    cam.goal.flat = 0;
    cam.fit(box(1), 400, 300, 600);
    const near = cam.goal.height;
    cam.fit(box(4), 400, 300, 600);
    expect(cam.goal.height).toBeGreaterThan(near);
    cam.fit(box(4), 400, 300, 600, near);
    expect(cam.goal.height).toBe(near);
  });
});
