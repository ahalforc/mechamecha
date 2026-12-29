import { PartRegistry, startLab } from '#engine';
import './content/backdrops.ts';
import { liveries } from './content/liveries.ts';
import { poses } from './content/poses.ts';
import { presets } from './content/presets.ts';
import { swings } from './content/swings.ts';

/** Every file under src/parts registers itself. */
export const registry = PartRegistry.fromModules(import.meta.glob('./parts/**/*.ts', { eager: true }));

const lab = await startLab({
  id: 'animech',
  title: 'MODELS//ANIMECH',
  noun: 'animech',
  registry,
  rootKind: 'beast',
  scale: 10,
  floorY: -6,
  groundKinds: ['foreleg', 'hindleg'],
  views: [
    { id: 'front', label: 'FRONT', yaw: 0, pitch: 4 },
    { id: 'hero', label: 'HERO', yaw: 38, pitch: 3 },
    { id: 'side', label: 'SIDE', yaw: 90, pitch: 4 },
    { id: 'rear', label: 'REAR', yaw: 208, pitch: 14 },
    { id: 'low', label: 'GRASS', yaw: 26, pitch: -10, fov: 54, deck: true },
  ],
  home: 'hero',
  kinds: {
    beast: { label: 'Beast', jp: '獣体' },
    head: { label: 'Head', jp: '頭部' },
    foreleg: { label: 'Foreleg', jp: '前脚' },
    hindleg: { label: 'Hind leg', jp: '後脚' },
    arm: { label: 'Arm', jp: '腕部' },
    wing: { label: 'Wing', jp: '翼' },
    tail: { label: 'Tail', jp: '尾部' },
    pack: { label: 'Back', jp: '背部' },
    pod: { label: 'Flank', jp: '側面' },
  },
  styles: ['feline', 'canine', 'saurian', 'tyrant', 'hulk', 'swift', 'winged'],
  stats: [
    { key: 'armor', label: 'ARMOUR', max: 340 },
    { key: 'firepower', label: 'FIREPOWER', max: 260 },
    { key: 'mobility', label: 'MOBILITY', max: 140 },
    { key: 'thrust', label: 'THRUST', max: 200 },
    { key: 'sensors', label: 'SENSORS', max: 90 },
    { key: 'mass', label: 'MASS', max: 190 },
  ],
  audit(s) {
    const notes: string[] = [];
    if ((s.thrust ?? 0) < (s.mass ?? 0) * 0.45) notes.push('Too heavy to jump. It will have to go through things instead.');
    if ((s.firepower ?? 0) < 60) notes.push('Nearly tame. Give it teeth or something for its back.');
    return notes;
  },
  poses,
  presets,
  liveries,
  swings,
  look: { pixel: 2, background: 'savanna' },
  thumbViews: { tail: [118, 14], pack: [40, 16], wing: [14, 34], foreleg: [58, 4], hindleg: [58, 4], pod: [50, 8], head: [42, 6] },
});

// For the browser console and for scripted screenshots.
Object.assign(window, { lab });
