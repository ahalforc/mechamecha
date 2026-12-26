# models-swarm

A hive for drone swarms, drawn as 3D models through a dark 90s-anime pixel-art renderer. A swarm is a **core**, a small
flying heart, and up to four dozen little machines that circle it. Choose the core, its mind, drive, halo, fabricators
and vanes, and three flights of drones; reshape each part; paint it; let them loose.

```sh
npm install
npm run dev     # http://localhost:5185
```

## Controls

| input | does |
| --- | --- |
| drag, wheel, right-drag | orbit, zoom, pan |
| click, double-click | select a part, zoom in on it |
| `1` `2` `3` | whole swarm, selected part, isometric |
| `Q` `E` | turn the camera; quarter turns in isometric |
| `T` `G` `Esc` | turntable, opening view, back out |
| `C` `Space` | combat mode, hold to fire |
| `A` `P` `M` | aim at the cursor, puppet mode, show mounting points |
| `R` `[` `]` | random unit, previous and next factory build |
| `S` `Z` `Y` | mirror edits to the other side, undo, redo |
| `H` `?` | hide the interface, list the keys |

**PARTS** swaps whatever is on the selected mounting point. Its search box covers the whole catalogue. **TUNE** has the
part's shape sliders, for a flight also how many drones it has, how far out they circle and how fast. **RIG** has poses
and every joint. **PAINT** has liveries, 16 colour slots (for the whole swarm or one part), camouflage and markings.
**VISUAL** has backdrops, film stock, pixel size and lighting.

The build is saved in the browser as you go. HANGAR has the factory builds, keeps your own, and imports or exports JSON.
SHARE copies a link that contains the whole build. The playground takes that link.

## What the parts mean in a fight

The editor only shows a swarm. The [playground](../playground) lets the drones off their rings, and there:

| part | in the fight |
| --- | --- |
| drones | the main weapon, sent out while the trigger is held. STINGERS, HORNETS, ARC MITES and MOTHS shoot from all sides, LANCERS fly straight through, SAWFLIES land and grind, MIRRORS stay and stop shots |
| emitter | the formation that all of them take up together: `spear`, `gate`, `nova` or `hammer` |
| fabricators | how fast lost drones are built again (`regrow`) |
| halo, crown and others with `guard` | how much of a blow the drones at home take for the core |
| core | the only thing that can be hurt. No tougher than a mech, so a swarm that is out hunting leaves its heart open |

## How it fits together

```
src/
  main.ts       kinds, stats, camera angles and look for this package
  parts/        one file per part, found automatically
  content/      liveries, poses, factory builds, backdrops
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
- A **flight** is one part with many drones. Each drone hangs from its own joint, so a game can take it off its ring.
- The model is drawn at low resolution into depth, normal and material buffers. A second pass picks each pixel's colour
  from an 8-step ramp and draws the ink lines. Everything stays 3D, so any angle works, including isometric.

**[AUTHORING.md](AUTHORING.md) is the guide to adding parts.** The short version: add one file to `src/parts`, save, and
it appears in the catalogue with a picture, sliders and joints.

Handy addresses while authoring: `/?solo=drone.lancer` shows one part by itself, `/?preset=NAME` opens a factory build.
