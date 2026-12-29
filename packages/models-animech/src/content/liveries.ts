import type { Livery, Slot } from '#engine';

const base = { pattern: 'none', patternAmount: 0.4, circuit: 0.1, wear: 0.25, grime: 0.25, shadow: '#1b1a3c' } as const;
const make = (name: string, colors: Partial<Record<Slot, string>>, extra: Partial<Livery> = {}) =>
  ({ name, livery: { ...base, colors: { frame: '#2c2e38', joint: '#4a4d5a', dark: '#14131c', white: '#efe6cf', steel: '#b8c0cc', gold: '#d8b05a', ...colors }, ...extra } as Livery });

/**
 * Paint. `primary` is the armour, `secondary` the plates next to it, `tertiary` the caps on the joints and other accents,
 * `white` teeth, horns and muzzles, `steel` blades and claws, `glass` the canopy, `glow` the eyes, `energy` what cuts.
 */
export const liveries: { name: string; livery: Livery }[] = [
  make('SAVANNA ORANGE', { primary: '#ea7a1e', secondary: '#33353f', tertiary: '#d03a2c', white: '#f0dcae', glass: '#58b8c8', glow: '#5affd0', energy: '#b8ecff', heat: '#ff8a3a', trim: '#f2c070' }),
  make('BLUE HOUR', { primary: '#2f63c8', secondary: '#1f2c58', tertiary: '#f0c234', white: '#eef0f4', glass: '#f0b040', glow: '#ff4a3a', energy: '#ffd84a', heat: '#ff7a2a', trim: '#8fb4ff' }),
  make('BENGAL', { primary: '#e8a63c', secondary: '#f0e8d4', tertiary: '#241f26', white: '#f4ecd8', glass: '#4aa87a', glow: '#7dff5a', energy: '#d8ff9a', heat: '#ff7a3a', trim: '#c86a24' }, { pattern: 'tiger', patternAmount: 0.38 }),
  make('SNOWLINE', { primary: '#dfe4ec', secondary: '#7c8aa2', tertiary: '#3a4a68', white: '#ffffff', glass: '#4a8ad8', glow: '#58c8ff', energy: '#c8f0ff', heat: '#9ad0ff', trim: '#a8b8d0' }, { grime: 0.12 }),
  make('RED HORN', { primary: '#c42a2e', secondary: '#3a2f3a', tertiary: '#e8b84a', white: '#f0e2c4', glass: '#5ad0b0', glow: '#8affb0', energy: '#ffe28a', heat: '#ff9a3a', trim: '#ff8a6a' }),
  make('TREELINE', { primary: '#4f7a3c', secondary: '#2f4634', tertiary: '#c86a2a', white: '#e8dfc0', glass: '#e0a838', glow: '#ffb43a', energy: '#ffe89a', heat: '#ff7a2a', trim: '#a8b86a' }, { pattern: 'blotch', patternAmount: 0.35 }),
  make('IVORY COAST', { primary: '#d8c8a4', secondary: '#7a6048', tertiary: '#3a6a78', white: '#fff6e0', glass: '#4aa0a8', glow: '#ffc04a', energy: '#fff0b8', heat: '#ff8a4a', trim: '#b08a58' }, { wear: 0.5, grime: 0.5 }),
  make('SLATE QUARRY', { primary: '#6c7684', secondary: '#3c4450', tertiary: '#d87a2a', white: '#e4e0d4', glass: '#6ab0c8', glow: '#ff9a3a', energy: '#ffd89a', heat: '#ff6a2a', trim: '#a4aebc' }, { wear: 0.5 }),
  make('BLACK TIE', { primary: '#262832', secondary: '#464a58', tertiary: '#a01e30', white: '#dcd8d0', glass: '#c83a4a', glow: '#ff3a4a', energy: '#ff9ab0', heat: '#ff4a5a', trim: '#8a90a4' }, { shadow: '#140c2c' }),
  make('VIOLET HOUR', { primary: '#6a48b0', secondary: '#2e2650', tertiary: '#3ac8a8', white: '#ece4f4', glass: '#48d8c0', glow: '#5affd8', energy: '#b8fff0', heat: '#ff6ac0', trim: '#b89af0' }),
  make('TIDEWATER', { primary: '#1f8a8c', secondary: '#1c3c54', tertiary: '#f07a4a', white: '#eaf0e4', glass: '#f0c04a', glow: '#ffd84a', energy: '#fff4b0', heat: '#ff7a4a', trim: '#7ad8c8' }),
  make('CANARY', { primary: '#f0c428', secondary: '#3a3a44', tertiary: '#2a7ac0', white: '#fff4d4', glass: '#3a90d0', glow: '#4ac8ff', energy: '#c0f0ff', heat: '#ff8a2a', trim: '#fff08a' }),
];
