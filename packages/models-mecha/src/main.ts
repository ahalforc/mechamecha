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
  id: 'mecha',
  title: 'MODELS//MECHA',
  noun: 'mech',
  registry,
  rootKind: 'torso',
  scale: 5,
  floorY: -4.6,
  groundKinds: ['leg', 'knee', 'pelvis'],
  views: [
    { id: 'front', label: 'FRONT', yaw: 0, pitch: 5 },
    { id: 'hero', label: 'HERO', yaw: 24, pitch: 2 },
    { id: 'side', label: 'SIDE', yaw: 90, pitch: 5 },
    { id: 'rear', label: 'REAR', yaw: 200, pitch: 12 },
    { id: 'low', label: 'LOW', yaw: -26, pitch: -17, fov: 52, deck: true },
  ],
  home: 'hero',
  kinds: {
    torso: { label: 'Chassis', jp: '胴体' },
    head: { label: 'Head', jp: '頭部' },
    crest: { label: 'Antenna', jp: '角' },
    arm: { label: 'Arm', jp: '腕部' },
    pauldron: { label: 'Pauldron', jp: '肩部' },
    forearm: { label: 'Forearm mount', jp: '前腕' },
    weapon: { label: 'Hand weapon', jp: '主兵装' },
    pelvis: { label: 'Lower body', jp: '腰部' },
    leg: { label: 'Leg', jp: '脚部' },
    knee: { label: 'Knee mount', jp: '膝' },
    calf: { label: 'Calf mount', jp: '脛' },
    hip: { label: 'Side skirt', jp: '腰部装甲' },
    tail: { label: 'Tail', jp: '尾部' },
    backpack: { label: 'Backpack', jp: '背部' },
    wing: { label: 'Wing', jp: '翼' },
    mount: { label: 'Shoulder mount', jp: '副兵装' },
    core: { label: 'Energy core', jp: '動力炉' },
  },
  styles: ['seraph', 'bastion', 'oni', 'relic', 'vulture', 'fenrir', 'goliath', 'wraith', 'ravager'],
  stats: [
    { key: 'armor', label: 'ARMOUR', max: 180 },
    { key: 'firepower', label: 'FIREPOWER', max: 220 },
    { key: 'thrust', label: 'THRUST', max: 240 },
    { key: 'mobility', label: 'MOBILITY', max: 120 },
    { key: 'sensors', label: 'SENSORS', max: 90 },
    { key: 'mass', label: 'MASS', max: 160 },
    { key: 'output', label: 'OUTPUT', max: 260 },
    { key: 'power', label: 'DRAW', max: 260, cost: true },
  ],
  audit(s) {
    const notes: string[] = [];
    if (-(s.power ?? 0) > (s.output ?? 0)) notes.push('Reactor overdrawn. Fit a bigger core.');
    if ((s.mobility ?? 0) + (s.thrust ?? 0) * 0.2 < 0) notes.push('Can barely walk. Fit thrusters or lose some armour.');
    return notes;
  },
  poses,
  presets,
  liveries,
  swings,
  scenery: crew,
  look: { pixel: 2 },
  thumbViews: { backpack: [212, 16], calf: [208, 10], tail: [214, 18] },
});

// For the browser console and for scripted screenshots.
Object.assign(window, { lab });
