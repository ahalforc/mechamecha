import type { Livery, Slot } from '#engine';

const base = { pattern: 'none', patternAmount: 0.4, circuit: 0, wear: 0.35, grime: 0.55, shadow: '#1a1838' } as const;
const make = (name: string, colors: Partial<Record<Slot, string>>, extra: Partial<Livery> = {}) => ({ name, livery: { ...base, colors: { glass: '#5b7fa0', dark: '#120d18', ...colors }, ...extra } as Livery });

/**
 * Hides. `secondary` is the skin, `primary` the plates over it, `tertiary` the softer scales, `hazard` the membranes and
 * `white` bone. Add an entry and it shows up in PAINT and in the randomiser.
 */
export const liveries: { name: string; livery: Livery }[] = [
  make('HARBOUR NIGHT', { primary: '#4a5a62', secondary: '#2b343d', tertiary: '#7f8a80', white: '#d8d0b8', trim: '#a89c7c', hazard: '#3a6a78', steel: '#8b9aa5', glow: '#4fd8ff', energy: '#b8f4ff', heat: '#6fb8ff' }, { pattern: 'blotch', patternAmount: 0.3 }),
  make('CALDERA', { primary: '#3b2f35', secondary: '#1f1a20', tertiary: '#6a4038', white: '#cdbba0', trim: '#8a6a50', hazard: '#a23a22', steel: '#7a6a68', glow: '#ff6a1f', energy: '#ffc46a', heat: '#ff4a14' }, { shadow: '#220c28', grime: 0.7 }),
  make('RIVER MOSS', { primary: '#5f7440', secondary: '#33402c', tertiary: '#a49a62', white: '#e4dcbc', trim: '#b8a468', hazard: '#8a5a34', steel: '#8a9080', glow: '#d8ff4a', energy: '#f0ffa8', heat: '#ffb03a' }, { pattern: 'tiger', patternAmount: 0.4, shadow: '#14203a' }),
  make('DROWNED BELL', { primary: '#2f5d6e', secondary: '#1b2c44', tertiary: '#8fb0a8', white: '#dfe8dc', trim: '#7ad0c0', hazard: '#6a3a7a', steel: '#8ab0b8', glow: '#3affc8', energy: '#b0ffe8', heat: '#ff7ab0' }, { pattern: 'blotch', patternAmount: 0.35, grime: 0.3, shadow: '#0a1444' }),
  make('RED TIDE', { primary: '#9a2f38', secondary: '#4a1f30', tertiary: '#d89a80', white: '#f0dcc4', trim: '#e0b070', hazard: '#d8603a', steel: '#a08a90', glow: '#ffe04a', energy: '#fff4b0', heat: '#ff8a2a' }, { shadow: '#26083a' }),
  make('CHALK SAINT', { primary: '#c8c0b0', secondary: '#4a4250', tertiary: '#8d7f8a', white: '#f2ecdc', trim: '#d8b878', hazard: '#6a5aa0', steel: '#c0c8d8', glow: '#c86aff', energy: '#f0c8ff', heat: '#ff6ac8' }, { wear: 0.6, shadow: '#1c1450' }),
  make('WASP HYMN', { primary: '#d8a22a', secondary: '#26222a', tertiary: '#5a4438', white: '#f0e4c0', trim: '#f4d060', hazard: '#c0541e', steel: '#908a80', glow: '#ff3a4a', energy: '#ffa08a', heat: '#ff7a2a' }, { pattern: 'bands', patternAmount: 0.42, shadow: '#1e0f30' }),
  make('VERDIGRIS', { primary: '#4f9a84', secondary: '#4a3a34', tertiary: '#b07a4a', white: '#e8dcc0', trim: '#d89a58', hazard: '#2f7a74', steel: '#a0a898', glow: '#ff9a3a', energy: '#ffd898', heat: '#ff6a3a' }, { wear: 0.8, grime: 0.8, shadow: '#141a40' }),
  make('ORCHID ROT', { primary: '#7a3a72', secondary: '#33203c', tertiary: '#c07a90', white: '#e8d8d0', trim: '#a8c070', hazard: '#4a8a5a', steel: '#988aa8', glow: '#a8ff3a', energy: '#dcffa0', heat: '#ff5a9a' }, { pattern: 'blotch', patternAmount: 0.45, shadow: '#120a3a' }),
  make('WHITE WINTER', { primary: '#aebccc', secondary: '#5a6a84', tertiary: '#e0e8f0', white: '#ffffff', trim: '#8aa0c8', hazard: '#4a6ab8', steel: '#d0dcec', glow: '#4a8aff', energy: '#c0dcff', heat: '#8ac0ff' }, { grime: 0.2, shadow: '#1a2468' }),
];
