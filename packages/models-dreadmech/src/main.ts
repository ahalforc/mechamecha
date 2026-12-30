import { PartRegistry, startLab } from '#engine';
import './content/backdrops.ts';
import { crew } from './content/crew.ts';
import { liveries } from './content/liveries.ts';
import { poses } from './content/poses.ts';
import { presets } from './content/presets.ts';
import { swings } from './content/swings.ts';

/** Every file under src/parts registers itself. */
export const registry = PartRegistry.fromModules(import.meta.glob('./parts/**/*.ts', { eager: true }));

const lab = await startLab({
  id: 'dreadmech',
  title: 'MODELS//DREADMECH',
  noun: 'dreadmech',
  registry,
  rootKind: 'chassis',
  scale: 6,
  floorY: -6.4,
  groundKinds: ['leg', 'knee', 'pelvis'],
  views: [
    { id: 'front', label: 'FRONT', yaw: 0, pitch: 3 },
    { id: 'hero', label: 'HERO', yaw: 26, pitch: -3 },
    { id: 'side', label: 'SIDE', yaw: 90, pitch: 4 },
    { id: 'rear', label: 'REAR', yaw: 200, pitch: 12 },
    // From where the people stand.
    { id: 'low', label: 'LOW', yaw: -24, pitch: -20, fov: 56, deck: true },
  ],
  home: 'hero',
  kinds: {
    chassis: { label: 'Hull', jp: '船体' },
    bridge: { label: 'Bridge', jp: '艦橋' },
    arm: { label: 'Arm', jp: '腕部' },
    shoulder: { label: 'Shoulder armour', jp: '肩部' },
    weapon: { label: 'Hand weapon', jp: '主兵装' },
    battery: { label: 'Forearm battery', jp: '前腕砲' },
    turret: { label: 'Turret', jp: '砲塔' },
    pelvis: { label: 'Lower body', jp: '腰部' },
    skirt: { label: 'Side skirt', jp: '腰部装甲' },
    leg: { label: 'Leg', jp: '脚部' },
    knee: { label: 'Knee mount', jp: '膝' },
    back: { label: 'Back', jp: '背部' },
    reactor: { label: 'Reactor', jp: '動力炉' },
  },
  styles: ['titan', 'bulwark', 'paladin', 'citadel'],
  stats: [
    { key: 'armor', label: 'ARMOUR', max: 480 },
    { key: 'firepower', label: 'FIREPOWER', max: 460 },
    { key: 'thrust', label: 'THRUST', max: 260 },
    { key: 'mobility', label: 'MOBILITY', max: 50 },
    { key: 'sensors', label: 'SENSORS', max: 60 },
    { key: 'mass', label: 'MASS', max: 460 },
    { key: 'output', label: 'OUTPUT', max: 300 },
    { key: 'power', label: 'DRAW', max: 300, cost: true },
  ],
  audit(s) {
    const notes: string[] = [];
    if (-(s.power ?? 0) > (s.output ?? 0)) notes.push('Reactor overdrawn. Fit a bigger one, or fewer beams.');
    if ((s.mobility ?? 0) < -40) notes.push('It can still walk. Turning around will take a while.');
    return notes;
  },
  poses,
  presets,
  liveries,
  swings,
  scenery: crew,
  look: { pixel: 2 },
  thumbViews: { back: [212, 16] },
});

// For the browser console and for scripted screenshots.
Object.assign(window, { lab });
