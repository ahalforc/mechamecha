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
  id: 'exo',
  title: 'MODELS//EXO',
  noun: 'exo',
  registry,
  rootKind: 'suit',
  scale: 4.9,
  floorY: -4.4,
  groundKinds: ['leg'],
  views: [
    { id: 'front', label: 'FRONT', yaw: 0, pitch: 5 },
    { id: 'hero', label: 'HERO', yaw: 24, pitch: 2 },
    { id: 'side', label: 'SIDE', yaw: 90, pitch: 5 },
    { id: 'rear', label: 'REAR', yaw: 200, pitch: 12 },
    { id: 'low', label: 'LOW', yaw: -26, pitch: -17, fov: 52, deck: true },
  ],
  home: 'hero',
  kinds: {
    suit: { label: 'Cuirass', jp: '胴甲' },
    helm: { label: 'Helm', jp: '兜' },
    horn: { label: 'Horn', jp: '角' },
    plume: { label: 'Crest', jp: '立物' },
    arm: { label: 'Arm', jp: '籠手' },
    pauldron: { label: 'Pauldron', jp: '袖' },
    melee: { label: 'Hand weapon', jp: '白兵' },
    belt: { label: 'Belt', jp: '帯' },
    tasset: { label: 'Hip plate', jp: '草摺' },
    cloth: { label: 'Cloth', jp: '布' },
    leg: { label: 'Leg', jp: '脛当' },
    pack: { label: 'Booster', jp: '推進器' },
    cape: { label: 'Cape', jp: '外套' },
    wing: { label: 'Wing', jp: '翼' },
    core: { label: 'Core', jp: '動力炉' },
    gun: { label: 'Floating gun', jp: '浮遊砲' },
  },
  styles: ['archon', 'warden', 'moroi', 'templar', 'gryphon', 'strix'],
  stats: [
    { key: 'armor', label: 'ARMOUR', max: 150 },
    { key: 'firepower', label: 'FIREPOWER', max: 300 },
    { key: 'thrust', label: 'THRUST', max: 180 },
    { key: 'mobility', label: 'MOBILITY', max: 180 },
    { key: 'sensors', label: 'SENSORS', max: 60 },
    { key: 'mass', label: 'MASS', max: 50 },
    { key: 'output', label: 'CORE OUTPUT', max: 215 },
    { key: 'power', label: 'GUN DRAW', max: 215, cost: true },
  ],
  audit(s) {
    const notes: string[] = [], short = -(s.power ?? 0) - (s.output ?? 0);
    if (short > 0) notes.push(`The core is ${short} short. Guns it cannot feed will hang dark in a fight. Fit a bigger core or fewer guns.`);
    return notes;
  },
  poses,
  presets,
  liveries,
  swings,
  scenery: crew,
  look: { pixel: 2 },
  thumbViews: { pack: [212, 16], cape: [214, 8], wing: [24, 6], gun: [48, 14], cloth: [20, 4] },
});

// For the browser console and for scripted screenshots.
Object.assign(window, { lab });
