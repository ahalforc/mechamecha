import type { Blueprint } from '#engine';
import type { Unit } from '../engine/assembly/unit.ts';
import type { Craft } from '../roster.ts';
import { AnimechPilot } from './animech.ts';
import { DreadmechPilot } from './dreadmech.ts';
import { ExoPilot } from './exo.ts';
import { MechPilot, ShipPilot, type Pilot } from './pilot.ts';
import type { View } from './view.ts';

/** `rows` is how many colours of its own the machine may have. */
export const board = (view: View, craft: Craft, bp: Blueprint, prepare: (unit: Unit) => void, rows = 8): MechPilot | ShipPilot =>
  (craft === 'mecha' ? new MechPilot(view, bp, prepare, rows) : craft === 'dreadmech' ? new DreadmechPilot(view, bp, prepare, rows) : craft === 'animech' ? new AnimechPilot(view, bp, prepare, rows) : craft === 'exo' ? new ExoPilot(view, bp, prepare, rows) : new ShipPilot(view, bp, craft, prepare, rows));

/** Goes on legs, big or small. */
export const walks = (p: Pilot): p is MechPilot => p instanceof MechPilot;
