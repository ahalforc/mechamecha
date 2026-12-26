import { PartRegistry, startLab } from '#engine';
import './content/backdrops.ts';
import { liveries } from './content/liveries.ts';
import { poses } from './content/poses.ts';
import { presets } from './content/presets.ts';

/** Every file under src/parts registers itself. */
export const registry = PartRegistry.fromModules(import.meta.glob('./parts/**/*.ts', { eager: true }));

const lab = await startLab({
  id: 'swarm',
  title: 'MODELS//SWARM',
  noun: 'swarm',
  registry,
  rootKind: 'core',
  scale: 9,
  floorY: -6.4,
  groundKinds: [],
  panelScale: 1.3,
  views: [
    { id: 'front', label: 'FRONT', yaw: 8, pitch: 6 },
    { id: 'hero', label: 'HERO', yaw: 38, pitch: 20 },
    { id: 'side', label: 'SIDE', yaw: 90, pitch: 4 },
    { id: 'back', label: 'BACK', yaw: 150, pitch: 16 },
    { id: 'top', label: 'TOP', yaw: 30, pitch: 74 },
    { id: 'low', label: 'BELOW', yaw: 36, pitch: -26 },
  ],
  home: 'hero',
  kinds: {
    core: { label: 'Core', jp: '核' },
    mind: { label: 'Mind', jp: '頭脳' },
    drive: { label: 'Drive', jp: '推進' },
    emitter: { label: 'Formation emitter', jp: '陣形' },
    halo: { label: 'Halo', jp: '光輪' },
    fab: { label: 'Fabricator', jp: '工廠' },
    vane: { label: 'Vane', jp: '翼' },
    drone: { label: 'Flight of drones', jp: '群' },
  },
  styles: ['machine', 'insect', 'relic'],
  stats: [
    { key: 'drones', label: 'SWARM', max: 48 },
    { key: 'firepower', label: 'FIREPOWER', max: 400 },
    { key: 'armor', label: 'ARMOUR', max: 200 },
    { key: 'guard', label: 'GUARD', max: 100 },
    { key: 'regrow', label: 'REGROWTH', max: 100 },
    { key: 'thrust', label: 'THRUST', max: 300 },
    { key: 'mass', label: 'MASS', max: 160 },
    { key: 'output', label: 'OUTPUT', max: 300 },
    { key: 'power', label: 'DRAW', max: 300, cost: true },
  ],
  audit(s) {
    const notes: string[] = [];
    if (-(s.power ?? 0) > (s.output ?? 0)) notes.push('The heart cannot feed this many. Drones will drop out of the sky.');
    if ((s.regrow ?? 0) < 10) notes.push('No fabricators. A drone that is lost stays lost for a long time.');
    return notes;
  },
  poses,
  presets,
  liveries,
  isoLight: 'front',
  deck: { ring: 11, cell: 0.5 },
  look: { pixel: 2, gloss: 1.2, panels: 0.8 },
  thumbViews: { drive: [150, 14], fab: [60, 16], drone: [28, 34], emitter: [30, -14], halo: [30, 24] },
});

// For the browser console and for scripted screenshots.
Object.assign(window, { lab });
