import type { Livery, Slot } from '#engine';

const base = { pattern: 'none', patternAmount: 0.5, circuit: 0.9, wear: 0.15, grime: 0.25, shadow: '#1a1f4a' } as const;
const make = (name: string, colors: Partial<Record<Slot, string>>, extra: Partial<Livery> = {}) => ({ name, livery: { ...base, colors, ...extra } as Livery });

/** Add an entry and it shows up in PAINT and in the randomiser. */
export const liveries: { name: string; livery: Livery }[] = [
  make('SERAPH', { primary: '#86a89d', secondary: '#1f2d57', tertiary: '#c2a98c', white: '#e8e6dd', trim: '#dfe6df', glow: '#1fef9c', energy: '#8dffd9', heat: '#3fffc0' }),
  make('NIGHT RAID', { primary: '#3a4570', secondary: '#1c2030', tertiary: '#66749c', white: '#a9b4cc', trim: '#c8d2e8', gold: '#8b93a8', glow: '#ff3b52', energy: '#ff8a70', heat: '#ff5a3c' }, { circuit: 0.7, shadow: '#160f33' }),
  make('CRIMSON OATH', { primary: '#a02a35', secondary: '#23202b', tertiary: '#d9c3a0', white: '#efe6d6', trim: '#f0c65c', gold: '#e0ab42', glow: '#ffc04a', energy: '#ffe39a', heat: '#ff7a35' }, { circuit: 0.4, wear: 0.3, shadow: '#2a0f3a' }),
  make('ARSENAL', { primary: '#7f8860', secondary: '#474d40', tertiary: '#a3946c', white: '#cdc9b2', trim: '#d2cda8', gold: '#a08c50', glow: '#ff9d2e', energy: '#ffc46b', heat: '#ff7a2a' }, { circuit: 0, wear: 0.6, grime: 0.7, pattern: 'blotch', patternAmount: 0.45, shadow: '#1b2433' }),
  make('IVORY ROOK', { primary: '#dcd8cc', secondary: '#39415c', tertiary: '#a8323a', white: '#f5f3ea', trim: '#e6b84e', gold: '#d8a640', glow: '#47c8ff', energy: '#a8e9ff', heat: '#6fb8ff' }, { circuit: 0.35, shadow: '#26305e' }),
  make('VIOLET ENGINE', { primary: '#59398c', secondary: '#211a30', tertiary: '#7fc04a', white: '#cbbfe0', trim: '#a5ff5a', gold: '#7a6a9a', glow: '#9dff3c', energy: '#d6ff8a', heat: '#c47aff' }, { circuit: 0.6, shadow: '#140a33' }),
  make('HAZARD WORKS', { primary: '#d99a26', secondary: '#2b2c30', tertiary: '#7c8088', white: '#d9d6cb', trim: '#f4f0e0', gold: '#8a8d92', glow: '#ffef5a', energy: '#fff3a0', heat: '#ff8330' }, { circuit: 0, wear: 0.75, grime: 0.6, pattern: 'bands', patternAmount: 0.3, shadow: '#2a1838' }),
  make('DEEP SIX', { primary: '#1f5a6b', secondary: '#12212e', tertiary: '#d07a48', white: '#b4cfd0', trim: '#e6f2ee', gold: '#c78a4a', glow: '#38f0ff', energy: '#a5fbff', heat: '#ff9a55' }, { pattern: 'tiger', patternAmount: 0.35, shadow: '#0c1640' }),
  make('ASHEN PILGRIM', { primary: '#7a7672', secondary: '#3b3636', tertiary: '#9c5a3c', white: '#c9c1b4', trim: '#d6a77c', gold: '#8f6a45', glow: '#ff7a3a', energy: '#ffb27a', heat: '#ff5f2a' }, { circuit: 0.2, wear: 0.8, grime: 0.9, shadow: '#1e1a30' }),
  make('GHOST SIGNAL', { primary: '#c9ced6', secondary: '#8d96a6', tertiary: '#5a6272', white: '#ffffff', trim: '#eef4ff', gold: '#aab4c8', steel: '#dfe6f2', glow: '#c06bff', energy: '#ecc7ff', heat: '#b48aff' }, { circuit: 1, wear: 0, grime: 0.1, pattern: 'digital', patternAmount: 0.25, shadow: '#2b2560' }),
];
