import { PartRegistry, startLab } from '#engine';
import './content/backdrops.ts';
import { liveries } from './content/liveries.ts';
import { poses } from './content/poses.ts';
import { presets } from './content/presets.ts';

/** Every file under src/parts registers itself. */
export const registry = PartRegistry.fromModules(import.meta.glob('./parts/**/*.ts', { eager: true }));

const lab = await startLab({
  id: 'dreadnought',
  title: 'MODELS//DREADNOUGHT',
  noun: 'ship',
  registry,
  rootKind: 'hull',
  scale: 11,
  floorY: -7,
  groundKinds: [],
  panelScale: 1,
  views: [
    { id: 'bow', label: 'BOW', yaw: 12, pitch: 7 },
    { id: 'hero', label: 'HERO', yaw: 52, pitch: 20 },
    { id: 'side', label: 'BEAM', yaw: 90, pitch: 6 },
    { id: 'stern', label: 'STERN', yaw: 146, pitch: 16 },
    { id: 'top', label: 'DECK', yaw: 90, pitch: 74 },
    { id: 'low', label: 'KEEL', yaw: 42, pitch: -24 },
  ],
  home: 'hero',
  kinds: {
    hull: { label: 'Hull', jp: '船体' },
    prow: { label: 'Prow weapon', jp: '艦首' },
    bridge: { label: 'Bridge', jp: '艦橋' },
    engine: { label: 'Main drive', jp: '主機関' },
    reactor: { label: 'Reactor', jp: '動力炉' },
    battery: { label: 'Battery', jp: '主砲' },
    flak: { label: 'Point defence', jp: '対空砲' },
    silo: { label: 'Missile deck', jp: '誘導弾' },
    sponson: { label: 'Sponson', jp: '舷側' },
    wing: { label: 'Wing', jp: '翼' },
    keel: { label: 'Keel', jp: '竜骨' },
    mast: { label: 'Mast', jp: '檣' },
    arm: { label: 'Manipulator', jp: '腕' },
    tool: { label: 'Tool', jp: '工具' },
    escort: { label: 'Escort wing', jp: '護衛' },
  },
  styles: ['leviathan', 'naval', 'cathedral', 'industrial', 'alien'],
  stats: [
    { key: 'armor', label: 'ARMOUR', max: 700 },
    { key: 'firepower', label: 'FIREPOWER', max: 900 },
    { key: 'defense', label: 'DEFENCE', max: 160 },
    { key: 'thrust', label: 'THRUST', max: 700 },
    { key: 'sensors', label: 'SENSORS', max: 240 },
    { key: 'crew', label: 'CREW', max: 6000 },
    { key: 'mass', label: 'MASS', max: 1400 },
    { key: 'output', label: 'OUTPUT', max: 700 },
    { key: 'power', label: 'DRAW', max: 700, cost: true },
  ],
  audit(s) {
    const notes: string[] = [];
    if (-(s.power ?? 0) > (s.output ?? 0)) notes.push('Reactor overdrawn. Guns will brown out.');
    if ((s.thrust ?? 0) < (s.mass ?? 0) * 0.2) notes.push('Underpowered. This hull cannot hold orbit.');
    return notes;
  },
  poses,
  presets,
  liveries,
  isoLight: 'flank',
  // The ring clears the longest hull. A fine grid makes a big ship.
  deck: { ring: 14.5, cell: 0.32 },
  look: { pixel: 2, gloss: 1.25, panels: 0.9 },
  thumbViews: { hull: [48, 20], engine: [152, 16], keel: [38, -24], escort: [40, 34], arm: [60, 14] },
});

// For the browser console and for scripted screenshots.
Object.assign(window, { lab });
