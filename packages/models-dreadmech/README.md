# models-dreadmech

A shipyard for dreadmechs: walking fortresses with a crew of hundreds, drawn as 3D models through a dark 90s-anime pixel-art
renderer. Swap the hull, bridge, arms, legs, turrets and guns; reshape each part; paint it; pose it by dragging its limbs;
open fire.

A mech is a pilot in a large robot. A dreadmech is a ship that stands up. It is three times as tall as a mech, has lit
windows, ladders and railings that show how big that is, and does everything slowly.

There are four families: **titan** (a dock worker with blocks of yellow armour), **bulwark** (black slabs with thin bright
lines, and a shield like a wall), **paladin** (white, narrow in the waist, with a blade on its back) and **citadel** (a
weathered fortress with gun towers). Every part fits every other, so there are many more than the twelve factory builds.

```sh
npm install
npm run dev     # http://localhost:5188
```

## Controls

| input | does |
| --- | --- |
| drag, wheel, right-drag | orbit, zoom, pan |
| click, double-click | select a part, zoom in on it |
| `1` `2` `3` | whole dreadmech, selected part, isometric |
| `Q` `E` | turn the camera; quarter turns in isometric |
| `T` `G` `Esc` | turntable, opening view, back out |
| `C` `Space` | combat mode, hold to fire |
| `A` `P` `M` | aim at the cursor, puppet mode, show mounting points |
| `R` `[` `]` | random unit, previous and next factory build |
| `S` `Z` `Y` | mirror edits to the other side, undo, redo |
| `H` `?` | hide the interface, list the keys |

**PARTS** swaps whatever is on the selected mounting point. Its search box covers the whole catalogue. **TUNE** has the
part's shape sliders. **RIG** has poses and every joint. **PAINT** has liveries, 16 colour slots (for the whole
machine or one part), camouflage and markings. **VISUAL** has backdrops, film stock, pixel size and lighting.

The build is saved in the browser as you go. HANGAR has the factory builds, keeps your own, and imports or exports JSON.
SHARE copies a link that contains the whole build.

## How it fits together

```
src/
  main.ts       kinds, stats, camera angles and look for this package
  parts/        one file per part, found automatically
  content/      liveries, poses, factory builds, swings, the people and tanks on the ground, backdrops
  engine/       the renderer, part system and editor. This package has its own copy, so change it freely
    model/      PartBuilder and mesh tools: how a part is described
    assembly/   parts + blueprint -> a jointed unit; undo, symmetry, sharing
    render/     the pixel renderer: palette ramps, ink lines, glow, effects
    stage/      camera, picking, puppet dragging
    ui/         the editor
```

- A **part** is code: `definePart({ id, kind, params, build(b, p) })`. `b` adds shapes, joints, sockets and effects.
- A **blueprint** is JSON: which part sits on which socket, with slider values, joint angles and paint. Saves, share links
  and factory builds are all blueprints, so a game can load them without the editor.
- **Sockets** say which kinds they accept. **Joints** have channel names (`shoulderPitch`) that poses, aiming, recoil and
  dragging all drive, so a new part moves correctly in every existing pose.
- The model is drawn at low resolution into depth, normal and material buffers. A second pass picks each pixel's colour
  from an 8-step ramp and draws the ink lines. Everything stays 3D, so any angle works, including isometric.

**[AUTHORING.md](AUTHORING.md) is the guide to adding parts.** The short version: add one file to `src/parts`, save, and
it appears in the catalogue with a picture, sliders and joints.

Handy addresses while authoring: `/?solo=bridge.citadel` shows one part by itself, `/?preset=NAME` opens a factory build.
