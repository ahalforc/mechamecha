import type { Livery, Slot } from '#engine';

const base = { pattern: 'none', patternAmount: 0.5, circuit: 0.6, wear: 0.15, grime: 0.2, shadow: '#141a42' } as const;
const make = (name: string, colors: Partial<Record<Slot, string>>, extra: Partial<Livery> = {}) => ({ name, livery: { ...base, colors, ...extra } as Livery });

/** Add an entry and it shows up in PAINT and in the randomiser. */
export const liveries: { name: string; livery: Livery }[] = [
  make('WASP', { primary: '#e0a52a', secondary: '#25242c', tertiary: '#6d6a72', white: '#e6dfcb', trim: '#1c1b22', frame: '#22222a', joint: '#66666f', gold: '#c9923a', glow: '#ffdc4a', energy: '#fff0a0', heat: '#ff8a2c', hazard: '#c8432c' }, { shadow: '#2a1238' }),
  make('PALE CHOIR', { primary: '#d5d6dc', secondary: '#8a8da0', tertiary: '#c0a878', white: '#f4f2ee', trim: '#d8bd84', frame: '#454858', joint: '#7d8096', gold: '#d6ac5c', glow: '#9fd8ff', energy: '#e2f6ff', heat: '#8fc4ff', hazard: '#b8655a' }, { shadow: '#262a5c' }),
  make('NIGHT SOIL', { primary: '#4a3a5e', secondary: '#231c33', tertiary: '#7a5a8c', white: '#c8b8d0', trim: '#b58cff', frame: '#1a1526', joint: '#574a68', gold: '#9c7f5a', glow: '#d06bff', energy: '#f0c8ff', heat: '#ff6ab0', hazard: '#ff5a7a' }, { circuit: 0.9, shadow: '#140a34' }),
  make('BLOOD TICK', { primary: '#8c2430', secondary: '#2b1a22', tertiary: '#b48a72', white: '#dfcfc0', trim: '#e6b98a', frame: '#1f161c', joint: '#63505a', gold: '#b98a4a', glow: '#ff5248', energy: '#ffc0a8', heat: '#ff6a2a', hazard: '#f0b040' }, { shadow: '#1e0c36' }),
  make('REEF', { primary: '#2c7f86', secondary: '#193744', tertiary: '#e08a66', white: '#e4efe8', trim: '#ffb48a', frame: '#16262e', joint: '#54747c', gold: '#c9a05c', glow: '#4affd8', energy: '#c4fff0', heat: '#ff9a5c', hazard: '#e8604a' }, { shadow: '#0c1a4a' }),
  make('ORDNANCE', { primary: '#5f6850', secondary: '#33382f', tertiary: '#8c8a6a', white: '#cfccb4', trim: '#d8c88a', frame: '#272a26', joint: '#6e7268', gold: '#a08a4a', glow: '#ff9a3a', energy: '#ffd79a', heat: '#ff7a30', hazard: '#d8a02c' }, { wear: 0.6, grime: 0.6, circuit: 0, shadow: '#141c3a' }),
  make('BONE ORCHARD', { primary: '#b9aa8c', secondary: '#4a4038', tertiary: '#6d7a5c', white: '#e8e0cc', trim: '#8a3c34', frame: '#2c2622', joint: '#7a6e60', gold: '#a8874c', glow: '#b8ff5c', energy: '#e8ffc0', heat: '#e0ff6a', hazard: '#a83c30' }, { wear: 0.4, shadow: '#1c1a40' }),
  make('COLD SOLDER', { primary: '#6f8299', secondary: '#2b3546', tertiary: '#a9b8c6', white: '#e2eaf0', trim: '#ff8a4a', frame: '#1f2733', joint: '#5c6b7e', gold: '#a89268', glow: '#4ab8ff', energy: '#c0e8ff', heat: '#ff944a', hazard: '#ff6a3a' }, { pattern: 'splinter', patternAmount: 0.3, shadow: '#121c4e' }),
];
