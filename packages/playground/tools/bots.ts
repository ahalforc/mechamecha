/**
 * Fills the battle with players who are not there: `npm run bots -- 6` sends six, `npm run bots -- 6 ws://localhost:6001/battle`
 * sends them somewhere else. They walk or fly in circles and shoot at what is close. Good for seeing what a crowd looks like, and for
 * finding out what a server can take.
 */
import { planetOf } from '../src/content/planets.ts';
import { Globe } from '../src/game/globe.ts';
import { World } from '../src/game/world.ts';
import { FLAG, PATH, RATE, VERSION, decodeSnapshot, encodePlayer, type Hit, type Machine, type Snapshot, type ToPlayer, type ToServer } from '../src/net/protocol.ts';
import { presets as mechs } from '../src/models/mecha/content/presets.ts';
import { presets as giants } from '../src/models/dreadmech/content/presets.ts';
import { presets as beasts } from '../src/models/animech/content/presets.ts';
import { presets as exos } from '../src/models/exo/content/presets.ts';
import { presets as ships } from '../src/models/dreadnought/content/presets.ts';
import { presets as swarms } from '../src/models/swarm/content/presets.ts';

const count = Number(process.argv[2] ?? 4), url = process.argv[3] ?? `ws://localhost:5183${PATH}`;
const NAMES = ['ACE', 'BORIS', 'CASSIDY', 'DUNE', 'ECHO', 'FENRIR', 'GILDA', 'HARROW', 'IBIS', 'JUNO', 'KESTREL', 'LYNX', 'MOTH', 'NOVA', 'ONYX', 'PIKE', 'QUILL', 'RAVEN', 'SABLE', 'TALON', 'UMBRA', 'VESPER', 'WREN', 'YUKI'];
/** The land is made from a seed, so the bots can grow their own and stand on it. */
let land = new World(null).build(), front = '';
const total = { snapshots: 0, bytes: 0, wounds: 0, downs: 0, kaiju: 0, gaps: [] as number[] };

const BOX: Record<Machine['craft'], Pick<Machine, 'low' | 'high'>> = { mecha: { low: [-3, 0, -2], high: [3, 11, 2] }, dreadmech: { low: [-13, 0, -9], high: [13, 31, 9] }, animech: { low: [-3, 0, -13], high: [3, 11, 11] }, exo: { low: [-0.5, 0, -0.4], high: [0.5, 1.4, 0.4] }, swarm: { low: [-3, -3, -4], high: [3, 3, 4] }, dreadnought: { low: [-18, -16, -30], high: [18, 16, 30] } };

function bot(i: number) {
  const craft = (['mecha', 'dreadmech', 'animech', 'exo', 'swarm', 'dreadnought'] as const)[i % 6]!, ship = craft === 'swarm' || craft === 'dreadnought', ws = new WebSocket(url), presets = { mecha: mechs, dreadmech: giants, animech: beasts, exo: exos, swarm: swarms, dreadnought: ships }[craft];
  const machine: Machine = { craft, bp: presets[i % presets.length]!, hp: { mecha: 900, dreadmech: 2600, animech: 950, exo: 450, swarm: 950, dreadnought: 3700 }[craft], damage: craft === 'dreadmech' ? 310 : ship ? 230 : 180, ...BOX[craft] };
  let snap: Snapshot | null = null, hp = machine.hp, up = false, salvo = 0, dash = 0, special = 0, move = 0, last = 0, me = 0;
  const say = (m: ToServer) => ws.send(JSON.stringify(m)), phase = i * 1.7, wide = 40 + (i * 23) % 90, way = i % 2 ? 1 : -1;
  const launch = () => { hp = machine.hp; up = true; say({ k: 'launch', machine }); };
  ws.binaryType = 'arraybuffer';
  ws.onopen = () => { say({ k: 'hello', v: VERSION, key: `bot-${i}` }); say({ k: 'name', name: NAMES[i % NAMES.length]! }); setTimeout(launch, 200); };
  ws.onmessage = (e: MessageEvent<string | ArrayBuffer>) => {
    if (typeof e.data !== 'string') {
      const now = performance.now();
      if (last && i === 0) total.gaps.push(now - last);
      last = now; total.snapshots++; total.bytes += e.data.byteLength;
      snap = decodeSnapshot(e.data);
      return;
    }
    total.bytes += e.data.length;
    for (const m of JSON.parse(e.data) as ToPlayer[]) {
      if (m.k === 'welcome') me = m.you;
      if ((m.k === 'welcome' || m.k === 'front') && m.front.seed !== front) { front = m.front.seed; land = new World(null, new Globe(planetOf(m.front.planet)), m.front.site).build(); }
      if (m.k === 'dying' && i === 0) { total.kaiju++; console.log(`${m.name} fell, ${m.points.length} players share the points`); }
      if (m.k === 'begin' && i === 0) console.log(`wave ${m.level}: ${m.count} monsters`);
      if (m.k === 'wound' && up) { total.wounds++; hp -= m.damage; if (hp <= 0) { up = false; total.downs++; say({ k: 'down' }); setTimeout(launch, 4000); } }
    }
  };
  ws.onclose = () => { console.log(`${NAMES[i % NAMES.length]} lost the line`); clearInterval(timer); };
  const timer = setInterval(() => {
    if (!up || !snap || ws.readyState !== ws.OPEN) return;
    const t = performance.now() / 1000, v = ship ? 18 : craft === 'exo' ? 26 : craft === 'animech' ? 22 : 7, a = phase + (way * t * v) / wide, x = Math.sin(a) * wide, z = Math.cos(a) * wide;
    const prey = snap.foes.filter((f) => f.state !== 'dying').map((f) => ({ f, d: Math.hypot(f.pos[0] - x, f.pos[2] - z) })).sort((p, q) => p.d - q.d)[0], fire = !!prey && prey.d < 110;
    if (Math.random() < 0.004) salvo++; if (Math.random() < 0.006) dash++; if (fire && prey.d < 14 && Math.random() < 0.05) { special++; move = Math.floor(Math.random() * 11); }
    const yaw = Math.atan2(Math.cos(a) * way, -Math.sin(a) * way);
    ws.send(encodePlayer({ id: me, site: land.index, flags: FLAG.on | (fire ? FLAG.fire : 0) | (ship ? 0 : FLAG.ground), pos: [x, craft === 'dreadnought' ? 46 : ship ? 38 : land.height(x, z), z], vel: [Math.cos(a) * way * v, 0, -Math.sin(a) * way * v], yaw: ship || !prey ? yaw : Math.atan2(prey.f.pos[0] - x, prey.f.pos[2] - z), aim: fire ? [prey.f.pos[0], prey.f.pos[1] + 2, prey.f.pos[2]] : [x + Math.sin(yaw) * 60, 6, z + Math.cos(yaw) * 60], hp: hp / machine.hp, engine: 0.6, salvo, special, move, dash, swarm: 1 }));
    if (fire && Math.random() < 0.5) say({ k: 'hits', hits: [[prey.f.id, machine.damage * 0.05, 0, 0, 0, 1] as Hit] });
  }, 50);
}

for (let i = 0; i < count; i++) setTimeout(() => bot(i), i * 120);
setInterval(() => {
  const g = total.gaps.splice(0).sort((a, b) => a - b), kb = total.bytes / 1024 / 10 / count;
  console.log(`${(total.snapshots / 10 / count).toFixed(1)} snapshots/s each (${(RATE / 2).toFixed(0)} wanted), ${kb.toFixed(1)} KB/s each, longest gap ${g.at(-1)?.toFixed(0) ?? '-'} ms, ${total.wounds} hits taken, ${total.downs} down`);
  Object.assign(total, { snapshots: 0, bytes: 0 });
}, 10_000);
