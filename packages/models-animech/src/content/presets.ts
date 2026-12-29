import type { Blueprint, BlueprintNode } from '#engine';
import { liveries } from './liveries.ts';

export const livery = (name: string) => {
  const found = liveries.find((l) => l.name === name);
  if (!found) throw new Error(`presets.ts: there is no livery called "${name}"`);
  return found.livery;
};

type Slots = Record<string, BlueprintNode | string | null>;
/** Shorthand: a bare id is a part with default sliders. */
const node = (n: BlueprintNode | string | null): BlueprintNode | null => (typeof n === 'string' ? { part: n } : n);
const slots = (s: Slots) => Object.fromEntries(Object.entries(s).map(([k, n]) => [k, node(n)]));
/** The same parts on both sides: `sides({ pod: 'pod.vulcan' })` fills pod.L and pod.R. */
const sides = (s: Slots) => Object.fromEntries(Object.entries(s).flatMap(([k, n]) => [[`${k}.L`, node(n)], [`${k}.R`, node(n)]]));
const part = (id: string, children: Slots = {}, params?: BlueprintNode['params']): BlueprintNode => ({ part: id, ...(params ? { params } : {}), children: slots(children) });
const animech = (number: string, name: string, paint: string, emblem: string, pose: string, root: BlueprintNode): Blueprint =>
  ({ v: 1, name, number, emblem, pose, livery: livery(paint), root });

/** Factory builds, shown in the HANGAR. The first one is what a new visitor sees. */
export const presets: Blueprint[] = [
  animech('01', 'SUNMANE', 'SAVANNA ORANGE', 'star', 'guard', part('beast.lion', sides({ pod: 'pod.vulcan' }))),

  animech('02', 'BLUEMANE JET', 'BLUE HOUR', 'wings', 'gallop', part('beast.lion', { pack: part('pack.booster', {}, { size: 1.15, fins: 1.3 }), ...sides({ pod: 'pod.shock' }) })),

  animech('03', 'STRIPE TAX', 'BENGAL', 'cross', 'stalk', part('beast.tiger', sides({ pod: 'pod.shock' }))),

  animech('04', 'KNIFE RAPTOR', 'TREELINE', 'delta', 'sprint', part('beast.raptor', { pack: part('pack.missile', {}, { cols: 2, rows: 1 }), ...sides({ pod: 'pod.vulcan' }) })),

  animech('05', 'SKYHOOK', 'TIDEWATER', 'wings', 'soar', part('beast.pterodactyl')),

  animech('06', 'OLD TYRANT', 'BLACK TIE', 'skull', 'roar', part('beast.tyrant', sides({ pod: 'pod.missile' }))),

  animech('07', 'GREY PARLIAMENT', 'SLATE QUARRY', 'hex', 'guard', part('beast.elephant', sides({ pod: 'pod.missile' }))),

  animech('08', 'RED CARD', 'RED HORN', 'delta', 'walk', part('beast.rhino')),

  animech('09', 'PACK LEADER', 'SNOWLINE', 'eclipse', 'roar', part('beast.wolf', sides({ pod: 'pod.thruster' }))),

  animech('10', 'THREE SPEARS', 'IVORY COAST', 'cross', 'guard', part('beast.triceratops')),

  animech('11', 'SUNDIAL', 'VIOLET HOUR', 'hex', 'guard', part('beast.stegosaurus')),

  animech('12', 'LOW TIDE', 'CANARY', 'serpent', 'roar', part('beast.spinosaurus', sides({ pod: 'pod.shock' }))),

  // Two that are extinct, and two that never were.
  animech('13', 'ICE AGE', 'SNOWLINE', 'skull', 'pounce', part('beast.tiger', {
    head: part('head.tiger', {}, { fang: 3.2, stripes: 0, ruff: 1.3 }), tail: 'tail.brush', pack: 'pack.missile', ...sides({ foreleg: part('foreleg.claw', {}, { paw: 1.25, claw: 1.4, guard: 1.25 }), pod: 'pod.barrier' }),
  }, { bulk: 1.15, span: 7.6 })),

  animech('14', 'PERMAFROST', 'IVORY COAST', 'hex', 'rear', part('beast.elephant', {
    head: part('head.elephant', {}, { tusks: 2.1, curl: 1.5, ears: 0.6, size: 1.12 }), pack: 'pack.cannon', ...sides({ pod: 'pod.shock' }),
  }, { hump: 4.1, blanket: false })),

  animech('15', 'GRIFFIN CLAUSE', 'BLUE HOUR', 'wings', 'soar', part('beast.raptor', {
    head: 'head.pterodactyl', ...sides({ arm: 'wing.jet', hindleg: 'hindleg.talon' }), tail: 'tail.lash', pack: 'pack.gatling',
  })),

  animech('16', 'CLOSING TIME', 'RED HORN', 'serpent', 'guard', part('beast.stegosaurus', {
    head: 'head.rhino', tail: 'tail.club', pack: 'pack.howdah', ...sides({ foreleg: 'foreleg.pillar', pod: 'pod.barrier' }),
  }, { arch: 3 })),
];
