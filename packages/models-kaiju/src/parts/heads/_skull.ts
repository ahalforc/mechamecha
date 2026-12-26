import type { PartBuilder, Slot, V3 } from '#engine';
import { flesh } from '../_shape.ts';

/** The nod every head shares. Build the skull around the end of the neck, facing +Z. */
export function skull(b: PartBuilder, size: number, fn: () => void) {
  b.joint('headPitch', { axis: 'x', min: -50, max: 50, sway: [1.4, 0.17, 0.5], label: 'Head nod' }, () => flesh(b, fn, size));
}

/** Lower jaw, hinged at `at`. It drops open in combat mode. */
export function jaw(b: PartBuilder, at: V3, fn: () => void, open = 30) {
  b.joint('jaw', { at, axis: 'x', min: -4, max: 60, rest: 6, deploy: open, sway: [2.4, 0.3, 0], label: 'Jaw' }, fn);
}

/** Where the breath comes out. Heads that have one carry the tag `breath`. */
export function maw(b: PartBuilder, at: V3, o: { shot?: 'beam' | 'bolt' | 'shell' | 'pulse'; size?: number; rate?: number; color?: Slot } = {}) {
  b.muzzle({ at, shot: o.shot ?? 'beam', rate: o.rate ?? 0.4, delay: 0.35, size: o.size ?? 3, color: o.color ?? 'energy' });
}
