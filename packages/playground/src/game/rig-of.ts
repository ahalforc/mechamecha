import type { Unit } from '../engine/assembly/unit.ts';
import type { FoeState, Move } from '../net/protocol.ts';

/** Two small things that the server and the pages have to agree on, or a monster would shoot from where nobody sees its mouth. */

/** Joints of a monster by name. Their angles are sent in this order. */
export const rigOf = (unit: Unit): string[] => [...new Set(unit.instances.flatMap((i) => i.joints.map((j) => j.def.channel)))].sort();

/** Do its launchers stand open? */
export const deployed = (state: FoeState, move: Move) => (move === 'barrage' && (state === 'wind' || state === 'act') ? 1 : 0);
