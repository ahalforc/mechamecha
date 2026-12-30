# Adding parts to models-dreadmech

Drop a file in `src/parts/<folder>/`, export a `definePart(...)`, save. The part registers itself, gets a catalogue
thumbnail, sliders, joints and stats, and joins the randomiser. No other file needs to change, unless you invent a new kind.

```ts
import { definePart, range } from '#engine';
import { ports, slab } from '../_shapes.ts';
import { elevate, gun, turret } from '../_rig.ts';

export const twin = definePart({
  id: 'turret.twin',               // kind.name, never change it once shared: blueprints store it
  kind: 'turret',                  // fits every socket that accepts 'turret'
  name: 'TWO OF THEM',
  blurb: 'One would have been enough.',
  tags: ['bulwark', 'citadel', 'gun'],   // style family, plus free words to filter by
  stats: { mass: 12, firepower: 50 },
  params: { length: range('Length', 1.4, 3, 2.2) },
  build(b, p) {
    turret(b, { r: 0.7 }, () => {                       // turns to follow the target
      slab(b, [1.3, 0.7, 1.4], { at: [0, 0.4, 0], mat: 'primary' });
      ports(b, 0.6, 4, { at: [0, 0.55, 0.72] });        // small lit windows make it large
      elevate(b, [0, 0.45, 0.6], -6, () => b.mirror((s) => gun(b, `kick${s}`, [0.3, 0, 0], 0.13, p.length, { shot: 'shell', rate: 0.3, size: 2 })));
    });
  },
});
```

Check it with `npm run dev` and `http://localhost:5188/?solo=turret.twin`, then `npm test`, which checks the types and
builds every part at every slider extreme. It rejects misspelled names, NaNs, broken sockets and missing joints. A part that
fails to build shows up in the browser as a striped crate, with the reason in a message.

Then run `npm run engine:sync` in the root, or the playground will not know about it. A new gun or launcher also needs an entry in
the playground's `src/content/weapons.ts`, and everything with a `slash` one in `src/content/blades.ts`. Its tests say which one
is missing.

## Space

- +Y up, **+Z forward**, +X is the unit's **left**. A dreadmech is 9 to 11 units tall here, like a mech, and the playground
  shows it three times as large.
- **A person is 0.2 units tall.** That is what makes it big. A ladder rung is 0.08, a railing 0.12, a window 0.06. Use `ladder`,
  `rail` and `ports` from `_shapes.ts`, and cover large areas with plates of the size that a crane could lift.
- Limbs are written once for the **+X side**. The assembler reflects them for the other side.
- Rotations are degrees. `rot: [x, y, z]` applies X, then Y, then Z.
- `at`/`rot`/`scale`/`mat`/`bias`/`circuit`/`panel`/`crease` work on every shape. `bevel` works on `box`, `prism` and `cyl`.
- A `range` slider moves in whole numbers when min, max and default are all whole and the ends are 2 to 24 apart,
  otherwise in hundredths. Pass a step to choose: `range('Tilt', 0, 90, 18, 1)`.

## Kinds, sockets and origins

A part's origin is the point where it is bolted on. Keep to these and everything fits everything.

| kind | mounted on | origin and direction |
| --- | --- | --- |
| `chassis` | root | the middle of the chest. Shoulders are at y 0.52, the waist at -1.9 |
| `bridge` | chassis `bridge` | base of the neck; build up +Y, windows toward +Z |
| `reactor` | chassis `reactor` | contact face on the chest; build out +Z |
| `arm` | chassis `arm.L/R` | shoulder ball; hangs down -Y |
| `shoulder` | arm `shoulder` | on top of the shoulder ball; build out +X and up +Y |
| `battery` | arm `battery` | outside of the forearm; +X out, guns aim -Y along the arm |
| `weapon` | arm `hand` | the grip; **+Z out of the fist**, -Y leads in a downward cut |
| `turret` | chassis `turret.L/R`, some shoulders | contact face on a deck; build up +Y, guns aim +Z |
| `back` | chassis `back` | contact face on the back; build toward **-Z** |
| `pelvis` | chassis `waist` | the waist bearing; build down -Y |
| `leg` | pelvis `leg.L/R` | hip ball; hangs down -Y to the ground |
| `skirt` | pelvis `skirt.L/R` | contact face on the hip; build out +X and down |
| `knee` | leg `knee` | front of the knee; build out +Z |

New kinds are free: put a socket on any part that `accepts` your kind, and name it in `kinds` in `src/main.ts`.

The style families are `titan` `bulwark` `paladin` `citadel`. The randomiser picks a hull and prefers parts that share its
family, so give every part at least one. `gun` `blade` `blunt` `shield` tell the poses what is being held.

`b.mirror((s) => b.socket(`turret.${s}`, ...))` makes a linked left/right pair. A socket on the centre line has a plain id.
`handed: true` lets the randomiser fill the left and right of the unit differently.

## Joints

`b.joint(channel, options, () => { ...everything inside moves... })`. Joints nest, like a puppet.

Poses, walking and swings speak in channel names, and they are the same ones as those of a mech. `_rig.ts` has them all, so call it
and draw only the looks:

- `armRig`: `shoulderPitch` `shoulderRoll` `armTwist` `elbow`, and `hand`: `wristTwist` `wrist` `grip` `weaponPitch`
- `legRig`: `hipPitch` `hipRoll` `hipTwist` `knee` `ankle`
- `waist`: `waistYaw` `waistPitch`, and `neck`: `neckYaw` `neckPitch`
- `turret`: `mountYaw`, `elevate`: `elevation`, and `gun`: a barrel that kicks back and has a muzzle

Signs: **negative pitch swings a limb forward**, positive roll moves it away from the body, positive `knee` bends it backward.

Files starting with `_` are shared helpers, not parts. `_shapes.ts` has `slab` (a plate with cut corners), `ladder`, `rail`,
`ports`, `line` (the thin bright trim), `haft` (the shaft of a weapon) and `slash` (makes FIRE swing it).

| option | effect |
| --- | --- |
| `axis` + `min`/`max`/`rest` | hinge in degrees |
| `slide` + `min`/`max`/`rest` | sliding joint in units |
| `deploy: value` | goes there in COMBAT mode: unfolding cannons, opening binders |
| `aim: 'yaw'` / `'pitch'` | follows the cursor in TRACK mode |
| `spin: deg/s` | always turning: gyros, radar |
| `fireSpin: deg/s` | turns while firing: gatling barrels |
| `recoil: amount` | kicks back on every shot (use a `slide: 'z'` joint and a negative value) |
| `sway: [amplitude, hz, phase]` | idle motion |
| `follow: [channel, ratio]` | geared to another joint of the same part |
| `hidden: true` | no slider in the RIG tab, no dot in PUPPET |

Channels must be unique inside a part. In a loop or a `mirror`, add the index or side: `` `flap${i}` ``.

## Shapes

`box` `loft` `prism` `cyl` `pipe` `lathe` `sphere` `torus` `tube` `blade` `mesh` (any BufferGeometry, for example from
glTF) on the builder, plus `group` `mirror` `radial` `row` for layout.

Mechanical detail is ready-made too, as functions that you import and pass the builder to, like
`vent(b, [0.4, 0.3], { at: [0, 1, 0.5] })`: `vent` `bolts` `piston` `hose` `bellows` `nozzle` `strip` `plate` `hatch`
`greeble` `windows` `antenna` `hub` `barrel` `lens`. Doc comments in `src/engine/model/builder.ts`, `solids.ts` and `details.ts` give every parameter.

`loft` is the workhorse. Skin a profile (`squircle(2.6, 14)` for organic limbs, `PROFILE.plate` for armour) through
stations `[t, width, depth, offsetX, offsetZ]`. With `axis: 'z'` a station is `[z, width, height, offsetX, offsetY]`.
`prism` with `axis: 'x'` extrudes a side silhouette `(z, y)`: the quickest way to a good armour plate.

## Colour

Never pick a colour, pick a slot: `primary` `secondary` `tertiary` `trim` `frame` `joint` `steel` `dark` `gold` `glass`
`hazard` `white`, and the emissive `glow` `energy` `heat` `light`. `circuit: 1` runs light traces over a surface,
`bias: 0.5` nudges it up the ramp, `panel: 0` removes panel lines (do that on anything small).

## Effects

`b.flame` `b.orb` `b.beam` `b.halo` `b.flare` `b.arc` `b.shield` `b.motes`, and `b.muzzle({ shot, rate, delay, size })`
on anything that should respond to FIRE:

| `shot` | looks like |
| --- | --- |
| `beam` | a sustained lance of light |
| `bolt` `shell` | a quick bright streak, a slow heavy one |
| `missile` `homing` | flies out with a smoke trail, or as a laser that curves round and forward |
| `pulse` | an expanding ring across the line of fire |
| `slash` | the arms swing, which leaves a trail and throws a crescent. `len` is how far the weapon reaches, `style` how it is swung: `maul` `cleave` `saw` `ram` `crush` |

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

## Liveries, poses, swings and factory builds

These live in `src/content/`, one entry each:

- `liveries.ts`: colours by slot. Slots you leave out use the defaults. It appears in PAINT and in the randomiser.
- `poses.ts`: joint angles by channel. `L.` or `R.` in front addresses one side, and `loop(t)` is added on top. `view` is the
  camera angle that suits the pose, `throttle` the engine setting, `suits` the kinds and tags a random unit needs to be given
  it (`[]` for any unit, leave it out for never). `plant` bends the front leg until both feet are down.
- `swings.ts`: how the arms strike. A clip is a list of moments, each with the angles of the arms, the chest and the legs, and
  `hit` says when it lands. Two thirds of each is wind-up, because nothing this heavy starts quickly. The playground builds
  its combos from the same `clips`, in its `src/content/melee.ts`. Write them for the right hand.
- `presets.ts`: a tree of socket ids and part ids. Emblems: serpent, star, delta, eclipse, cross, skull, wings, hex.
- `crew.ts`: the tanks and people on the ground.

`npm test` checks every part, socket, slider, joint, slot and emblem named in them.
