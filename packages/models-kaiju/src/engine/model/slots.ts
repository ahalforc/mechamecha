/**
 * Material slots. Geometry never stores colours, only a slot name, so one livery
 * repaints every part, including parts nobody has written yet.
 */
export const SLOTS = [
  'primary',   // main armour colour
  'secondary', // second armour colour
  'tertiary',  // third armour colour, large accents
  'trim',      // thin edges, crests, stripes
  'frame',     // inner skeleton, dark mechanical mass
  'joint',     // pistons, ball joints, mid-grey machinery
  'steel',     // weapon metal, polished surfaces
  'dark',      // rubber, vents, deep recesses
  'gold',      // contacts, rings, ornament
  'glass',     // visors, canopies, lenses
  'glow',      // emissive accent: circuit traces, eyes, strips
  'energy',    // emissive core colour: reactors, beam blades
  'heat',      // emissive exhaust colour: nozzle interiors
  'hazard',    // warning paint
  'white',     // ceramic plating, markings
  'light',     // emissive warm windows and deck lights
] as const;

export type Slot = (typeof SLOTS)[number];

export function slotIndex(s: Slot) {
  const i = SLOTS.indexOf(s);
  if (i < 0) throw new Error(`there is no colour slot "${s}". Slots: ${SLOTS.join(', ')}`);
  return i;
}

/** How each slot behaves in the hull shader: [gloss, panel-line strength, emissive]. */
export const SLOT_SURFACE: Record<Slot, readonly [gloss: number, panel: number, emissive: number]> = {
  primary: [0.55, 1, 0],
  secondary: [0.65, 1, 0],
  tertiary: [0.6, 1, 0],
  trim: [0.75, 0.35, 0],
  frame: [0.35, 0.8, 0],
  joint: [0.7, 0.45, 0],
  steel: [1, 0.55, 0],
  dark: [0.15, 0.2, 0],
  gold: [0.95, 0.25, 0],
  glass: [1, 0, 0.12],
  glow: [0, 0, 1],
  energy: [0, 0, 1.25],
  heat: [0, 0, 0.9],
  hazard: [0.5, 0.4, 0],
  white: [0.6, 0.9, 0],
  light: [0, 0, 0.8],
};
