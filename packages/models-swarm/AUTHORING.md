# Adding parts to models-swarm

Drop a file in `src/parts/<folder>/`, export a `definePart(...)`, save. The part registers itself, gets a catalogue
thumbnail, sliders, joints and stats, and joins the randomiser. No other file needs to change, unless you invent a new kind.

```ts
import { definePart, range } from '#engine';
import { flight } from './_flight.ts';

export const gnat = definePart({
  id: 'drone.gnat',                // kind.name, never change it once shared: blueprints store it
  kind: 'drone',                   // fits every socket that accepts 'drone'
  name: 'GNATS',
  blurb: 'You will not feel the first hundred.',
  tags: ['insect', 'gun'],         // style family, and how it fights
  stats: { drones: 14, firepower: 60, mass: 3, power: -20 },
  params: { count: range('Drones', 6, 18, 14), radius: range('Orbit', 3.6, 8, 5, 0.1), speed: range('Speed', -90, 90, 60) },
  build(b, p) {
    flight(b, { n: p.count, r: p.radius, speed: p.speed }, (i) => {
      b.box([0.2, 0.16, 0.5], { mat: 'primary', bevel: 0.06 });
      b.muzzle({ at: [0, 0, 0.3], shot: 'bolt', rate: 1.4, delay: (i * 0.29) % 1, size: 0.3 });
    });
  },
});
```

Check it with `npm run dev` and `http://localhost:5185/?solo=drone.gnat`, then `npm test`, which checks the types and
builds every part at every slider extreme. It rejects misspelled names, NaNs, broken sockets and missing joints. A part that fails to build
shows up in the browser as a striped crate, with the reason in a message.

## Drones

`flight()` in `drones/_flight.ts` builds the ring. You describe one drone around its own middle, with +Z ahead, and
everything that belongs to it goes inside that function. In a game each drone leaves its ring: it is found by its joint
(`drone0`, `drone1` ...) and flown by itself, so anything outside of these joints would stay behind. The tests check that.

One of these tags says what the drones do when they are sent out:

| tag | in the fight |
| --- | --- |
| `gun` | circles the target and shoots. The `shot` of its muzzle decides what comes out |
| `lance` | has no gun. It goes straight through, turns around and goes through again |
| `saw` | lands on the target and grinds |
| `guard` | never leaves the core, and stops shots with its body |

All muzzles of a flight fire the same kind of shot. Give each its own `delay`, or they all fire at once. However many there
are, a flight shares out the damage of its `firepower`, so the count slider changes the look and how many can be lost, not
the strength.

An **emitter** needs one of the tags `spear` `gate` `nova` `hammer`: the formation that all drones take up together.
A new way to fight or a new formation needs code in the playground too, see `src/game/swarm.ts` there.

## Space

- +Y up, **+Z ahead**, +X is its left. The heart sits at the origin. A core is 4 to 10 units long, a drone about 1.
- Side-mounted parts are written once for the **+X side**. The assembler reflects them for the other side.
- Rotations are degrees. `rot: [x, y, z]` applies X, then Y, then Z.
- `at`/`rot`/`scale`/`mat`/`bias`/`circuit`/`panel`/`crease` work on every shape. `bevel` works on `box`, `prism` and `cyl`.
- A `range` slider moves in whole numbers when min, max and default are all whole and the ends are 2 to 24 apart,
  otherwise in hundredths. Pass a step to choose: `range('Tilt', 0, 90, 18, 1)`.

## Kinds, sockets and origins

A part's origin is the point where it is bolted on. Keep to these and everything fits everything.

| kind | origin and direction | rough size |
| --- | --- | --- |
| `core` | root; the heart at the origin, front toward +Z | 4 to 10 long or tall, 2 to 5 wide |
| `mind` | on top; build up +Y, looking toward +Z | 1 to 2 |
| `drive` | at the back; build and blow toward **-Z** | 2 to 3 wide, 1 to 2 long |
| `emitter` | under the core; build down -Y | 1 to 2 |
| `halo` | centre of the core; build around it | radius 2 to 4 |
| `fab` | side of the core; build out +X | 1 to 2 |
| `vane` | side of the core; reach out +X | 1 to 4 |
| `drone` | centre of the core; a ring around it | radius 3.6 to 8 |

New kinds are free: put a socket on any part that `accepts` your kind, and name it in `kinds` in `src/main.ts`.

The style families are `machine` `insect` `relic`. The randomiser picks a core and prefers parts that share its family, so
give every part at least one. A new family exists once a core carries its tag and `styles` in `src/main.ts` lists it.

**Every core must offer** `mind`, `drive`, `emitter`, `halo`, `fab.L/R`, `vane.L/R` and `flight1` to `flight3`. Call
`fittings()` from `cores/_kit.ts` and it has all of them. Swapping cores then keeps the swarm. `heart()` in the same file
makes the light in the middle. Show it: it is what everybody is shooting at.

## Joints

`b.joint(channel, options, () => { ...everything inside moves... })`. Joints nest.

Standard channels: every flight has `spread` (how far out) and `tilt` (how its ring leans), cores and halos that open use
`open`. Poses address joints by channel name.

Files starting with `_` are shared helpers, not parts: `cores/_kit.ts` (`fittings`, `heart`), `drones/_flight.ts`
(`flight`), `emitters/_mount.ts` (`mount`).

| option | effect |
| --- | --- |
| `axis` + `min`/`max`/`rest` | hinge in degrees |
| `slide` + `min`/`max`/`rest` | sliding joint in units |
| `deploy: value` | goes there in COMBAT mode: hatches, unfolding guns |
| `aim: 'yaw'` / `'pitch'` | follows the cursor in TRACK mode |
| `spin: deg/s` | always turning: radar, habitat rings |
| `fireSpin: deg/s` | turns while firing: rotary barrels |
| `recoil: amount` | kicks back on every shot (use a `slide: 'z'` joint and a negative value) |
| `sway: [amplitude, hz, phase]` | idle motion |
| `follow: [channel, ratio]` | geared to another joint of the same part |
| `hidden: true` | no slider in the RIG tab, no dot in PUPPET |

Channels must be unique inside a part. In a loop or a `mirror`, add the index or side: `` `barrel${i}` ``.

## Shapes

`box` `loft` `prism` `cyl` `pipe` `lathe` `sphere` `torus` `tube` `blade` `mesh` (any BufferGeometry, for example from
glTF) on the builder, plus `group` `mirror` `radial` `row` for layout. Mechanical detail is ready-made too, as functions that you
import and pass the builder to, like `vent(b, [0.4, 0.3], { at: [0, 1, 0.5] })`: `greeble`
`windows` `vent` `bolts` `piston` `hose` `bellows` `nozzle` `strip` `plate` `hatch` `antenna` `hub` `barrel` `lens`. Doc
comments in `src/engine/model/builder.ts`, `solids.ts` and `details.ts` give every parameter.

`loft` with `axis: 'z'` is the workhorse for bodies: stations are `[z, width, height, offsetX, offsetY]` through a profile
such as `squircle(3.4, 18)` or `PROFILE.oct`. `prism` with `axis: 'x'` extrudes a side silhouette `(z, y)`, with
`axis: 'y'` a plan from above `(x, z)`.

Surface details lie in the XY plane and face +Z, so rotate them on: `[-90, 0, 0]` for the top, `[0, 90, 0]` for the +X
side, `[90, 0, 0]` for the belly, `[0, 180, 0]` for the back.

## Colour

Never pick a colour, pick a slot: `primary` `secondary` `tertiary` `trim` `frame` `joint` `steel` `dark` `gold` `glass`
`hazard` `white`, and the emissive `glow` `energy` `heat` `light`. `bias: 0.5` nudges a surface up the ramp. Use
`panel: 0.5` on large plates for bigger panels, and `panel: 0` on anything small.

## Effects

`b.flame` `b.orb` `b.beam` `b.halo` `b.flare` `b.arc` `b.shield` `b.motes`, and `b.muzzle({ shot, rate, delay, size })`
on anything that should respond to FIRE:

| `shot` | looks like |
| --- | --- |
| `beam` | a sustained lance of light |
| `bolt` `shell` | a quick bright streak, a slow heavy one |
| `missile` `homing` | flies out with a smoke trail, or as a laser that curves round and forward |
| `pulse` | an expanding ring across the line of fire |
| `slash` | for lances and saws. in the editor their edge throws a crescent of light, in the playground they do the cutting themselves. `len` is how far the edge reaches along +Z |

FIRE also unfolds the unit, and a muzzle in a part with a `deploy` joint waits until it is open. Any effect except `flame`
takes `deployed: true` to show only in combat mode.

A new kind of effect is one `registerFx` call, for example at the top of the part file that uses it:

```ts
import * as THREE from 'three';
import { BILLBOARD_VERT, FX_QUAD, registerFx } from '#engine';

registerFx('ping', (h) => ({
  object: new THREE.Mesh(FX_QUAD, h.material(
    `void main() {
      depthTest(0.);                                  // hide behind armour
      float d = abs(length(vUv) - fract(uTime));      // vUv is -1..1
      float i = smoothstep(.12, 0., d);
      if (i < .07) discard;
      o = vec4(heat(i), 1.);                          // banded light in the part's colour
    }`,
    { uR: { value: Number(h.def.r) } }, BILLBOARD_VERT)),
}));
// and in build():  b.fx('ping', { r: 0.6, color: 'glow' }, { at: [0, 1, 0] });
```

`BILLBOARD_VERT` faces the camera with half-size `uR`. `AXIAL_VERT` stretches along +Z and also needs `uLen` and `uBack`.
A new backdrop is one entry in `src/content/backdrops.ts`, next to the one already there. Its GLSL function must be called
`bg_` plus its key. A GLSL mistake in any backdrop hides the whole unit. A message on the page then shows the line that is wrong.

## Liveries, poses and factory builds

These live in `src/content/`, one entry each:

- `liveries.ts`: `make(name, { primary, secondary, tertiary, white, trim, glow, energy, heat }, { pattern, circuit, wear })`.
  Slots you leave out use the defaults. It appears in PAINT and in the randomiser.
- `poses.ts`: joint angles by channel, for example `spread` and `tilt`. `view` is the camera angle that suits the pose,
  `throttle` the engine setting, `suits` the kinds and tags a random swarm needs to be given it (`[]` for any, leave it out
  for never).
- `presets.ts`: a tree of socket ids and part ids. Emblems: serpent, star, delta, eclipse, cross, skull, wings, hex.

`npm test` checks every part, socket, slider, joint, slot and emblem named in them.

## Making it look alive

1. **One heart, many hands.** The core is dense and slow, the drones are simple and quick. Never the other way round.
2. **A drone is twenty pixels.** One clear shape, one bright spot, one contrast. Leave the greebles to the core.
3. **Keep the heart in sight** through a slit, a cage or glass. Players have to see what they protect.
4. **Cross the rings.** Flights that turn against each other look like a swarm, those that turn together like a carousel.
5. **Offer 3 to 6 parameters** that change the silhouette, not just the scale.

Budget: a core under 5k triangles, a drone under 600. A flight multiplies whatever you do by up to 18.
