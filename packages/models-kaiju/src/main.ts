import { PartRegistry, startLab } from '#engine';
import './content/backdrops.ts';
import { city } from './content/city.ts';
import { liveries } from './content/liveries.ts';
import { poses, swings } from './content/poses.ts';
import { presets } from './content/presets.ts';

/** Every file under src/parts registers itself. */
export const registry = PartRegistry.fromModules(import.meta.glob('./parts/**/*.ts', { eager: true }));

const lab = await startLab({
  id: 'kaiju',
  title: 'MODELS//KAIJU',
  noun: 'kaiju',
  registry,
  rootKind: 'body',
  scale: 14,
  floorY: -12,
  groundKinds: ['leg', 'body'],
  views: [
    { id: 'front', label: 'FRONT', yaw: 0, pitch: 2 },
    { id: 'hero', label: 'HERO', yaw: 30, pitch: -3 },
    { id: 'side', label: 'SIDE', yaw: 90, pitch: 3 },
    { id: 'rear', label: 'REAR', yaw: 205, pitch: 14 },
    { id: 'low', label: 'STREET', yaw: -26, pitch: -16, fov: 56, deck: true },
  ],
  home: 'hero',
  kinds: {
    body: { label: 'Body', jp: '胴体' },
    head: { label: 'Head', jp: '頭部' },
    horn: { label: 'Horn', jp: '角' },
    arm: { label: 'Arm', jp: '腕部' },
    leg: { label: 'Leg', jp: '脚部' },
    tail: { label: 'Tail', jp: '尾部' },
    dorsal: { label: 'Dorsal plates', jp: '背鰭' },
    wing: { label: 'Wing', jp: '翼' },
    core: { label: 'Core', jp: '心核' },
  },
  styles: ['saurian', 'primal', 'carapace', 'abyssal', 'umbral'],
  stats: [
    { key: 'vigor', label: 'VIGOUR', max: 160 },
    { key: 'hide', label: 'HIDE', max: 300 },
    { key: 'fury', label: 'FURY', max: 260 },
    { key: 'speed', label: 'SPEED', max: 120 },
    { key: 'senses', label: 'SENSES', max: 90 },
    { key: 'dread', label: 'DREAD', max: 140 },
    { key: 'mass', label: 'MASS', max: 220 },
  ],
  audit(s) {
    const notes: string[] = [];
    if ((s.speed ?? 0) < (s.mass ?? 0) * 0.08) notes.push('Too heavy to chase anything. It will have to wait for them to come.');
    if ((s.fury ?? 0) < 60) notes.push('Nearly harmless. Give it claws or something to breathe.');
    return notes;
  },
  poses,
  presets,
  liveries,
  swings,
  scenery: city,
  look: { pixel: 2, background: 'skyline' },
  thumbViews: { tail: [120, 14], dorsal: [118, 10], wing: [14, 6], leg: [40, 4], core: [18, 4], horn: [24, 4] },
});

// For the browser console and for scripted screenshots.
Object.assign(window, { lab });
