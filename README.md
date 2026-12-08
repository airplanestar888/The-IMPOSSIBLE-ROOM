# THE IMPOSSIBLE ROOM

A real-time, fully procedural impossible-architecture exploration experience built with **Three.js**.
You pilot a cinematic survey drone through an interconnected non-Euclidean complex: a cathedral-scale
grand chamber, an impossible staircase hall, a gravity chamber, and an endless mirror corridor.

No textures, no models, no backend — every wall, tread, ripple and star is generated at load time.

```bash
npm install
npm run dev      # http://localhost:5173
```

```bash
npm run build && npm run preview   # production bundle in dist/
```

---

## Flight controls

| Input | Action |
| --- | --- |
| `W` / `S` | Thrust forward / backward (along the look axis) |
| `A` / `D` | Strafe left / right |
| `SPACE` / `CTRL` (or `Z`) | Ascend / descend |
| Mouse | Look (pointer lock; click-drag fallback) |
| `SHIFT` | Boost — up to 24 m/s |
| `C` | Toggle the autopilot cinematic camera |
| `R` | Recall the drone to the launch pose |
| `G` | Show / hide the control guide |
| `M` | Mute / unmute the procedural ambience |
| `ESC` | Release the cursor (click to resume) |

Flight model: velocity is smoothed toward a desired velocity (frame-rate independent exponential
damping), integrated in sub-steps and resolved against ~250 static AABB/sphere colliders, so the drone
slides along walls, lands on steps and cannot clip through architecture at boost speed.

---

## What is in the world

**The Grand Chamber** — a 64 × 64 × 40 m vaulted hall. Coffered ceiling rose with an oculus that lets
the outside sky through, a reflecting pool built on a real planar `Reflector` with animated ripple
distortion, a brass floor mandala, a suspended arched bridge that terminates in floating doorways,
a flight of stairs hanging upside-down from the ceiling, doors set into the ceiling, and a floating
faceted relic ringed by brass armillaries.

**The Impossible Staircase (zone 1)** — four 16-step flights spiral around a stone monolith, each
ascending. The loop does not physically close: the fourth flight arrives 22.4 m above its own
beginning. A suspended observation deck to the east is aligned so the monolith hides the join
completely — the staircase then reads as a continuous ascending loop (Penrose stairs). From the west
you can see the open break, which is the point: the illusion is viewpoint-dependent, exactly like
Escher's. A brass survey marker and plaque mark the alignment station.

**The Gravity Chamber (zone 2)** — a fully furnished parlour mounted sideways on the west wall, an
upside-down dining room pinned to the ceiling, chairs and bookshelves glued to other walls, a slow
tumbling armchair, orbiting books, suspended water droplets, a floating mercury-like sphere, and a
ceiling oculus that throws light down onto it all.

**The Endless Corridor (zone 3)** — 120 m of barrel-vaulted corridor with repeating bays, blind
arches, lamps and freestanding bronze portals. It ends at a bronze-framed mirror portal backed by a
mirrored replica of the corridor itself, dimming into fog, so the corridor appears to continue forever.

**Exterior** — through the great windows: a hanging inverted city under a colossal ruined arch, a
luminous sun, floating monoliths, a cold distant star, and a ringed gas giant overhead that is visible
through the ceiling oculus.

---

## Technical notes

* **Procedural geometry, merged.** Every static element is pushed into a `StaticBuilder` that buckets
  geometry per material and merges it with `BufferGeometryUtils.mergeGeometries`, collapsing several
  thousand primitives into ~20 draw calls.
* **Procedural materials.** Value-noise and brushed-metal textures are generated into `DataTexture`s at
  boot; environment reflections come from a PMREM-filtered `RoomEnvironment`.
* **Lighting.** ACES filmic tone mapping through an `EffectComposer` chain: render → UnrealBloom →
  custom grade pass (edge chromatic split, vignette, film grain, split toning) → output. Shadow-casting
  directional light through the oculus, a shadow-casting spotlight through the hall skylight, and nine
  distance-limited point lights. Emissive trim and volumetric cone shells (custom shaders) carry the
  rest so weak GPUs can still run the scene.
* **Water.** A `Reflector` with a patched fragment shader (ripple distortion + overlay tint), updated on
  alternate frames at 512² to keep the extra render pass cheap.
* **Effects.** GPU-animated dust fields per room, volumetric shafts with a soft fresnel falloff, additive
  halo sprites, and a star field with twinkle.
* **Adaptive quality.** An FPS watchdog degrades gracefully: pixel-ratio cap → internal render scale
  0.85 → 0.75 with bloom disabled, so the experience targets 45–60 FPS on ordinary desktops and still
  runs on integrated graphics.
* **Audio.** Fully synthesized Web Audio ambience: a four-oscillator drone bed with breathing LFOs,
  filtered air noise, a metallic shimmer, a speed-linked motor and whoosh layer, and a convolution
  reverb built from a generated impulse response. Discovery chimes and an intro swell.

## Project layout

```
index.html               UI shell, loading screen, intro title, HUD markup, finale
src/ui.css               Interface styling
src/main.js              Boot, intro sequence, exploration/zone logic, loop, debug API
src/core/                Engine (renderer + post FX), Input, Drone, Collision, Hud, Audio, Cinematic
src/world/
  index.js               Async world assembly with loading stages
  materials.js           Procedural textures + material library
  StaticBuilder.js       Geometry merging + tiled floors
  geom.js                Architectural primitives (arched walls, arch surrounds, stairs, balustrades,
                         columns, doors, pluggable furniture frames)
  layout.js              Master floor plan constants
  chamber.js             Grand chamber, pool, bridge, oculus, ceiling rose, orrery
  stairHall.js           Impossible staircase, monolith, observation deck, hall architecture
  gravityChamber.js      Sideways/upside-down rooms, floating relic, tumbling furniture
  corridor.js            Endless corridor, portals, mirror portal + replica corridor
  vestibule.js           Entrance gallery where the intro begins
  exterior.js            Hanging city, sun, monoliths, cold star
  sky.js                 Sky dome, stars, gas giant with rings, horizon moon
  effects.js             Dust fields and volumetric shafts
  water.js               Reflective pool
  orrery.js              Animated central relic
```

### Debug API

`window.__IR` is exposed for inspection and automated testing:

```js
__IR.teleport(x, y, z, yaw, pitch)   // place the drone instantly
__IR.lookAt(x, y, z)                 // aim the camera at a point
__IR.zones()                         // survey zone definitions
__IR.state()                         // 'loading' | 'idle' | 'intro' | 'play'
__IR.finishIntro()                   // skip the opening sequence
__IR.engine.setQuality(0..3)         // force a quality level
```

## Exploration objectives

Three zones are hidden in the complex. Entering one triggers a discovery notification and fills an
objective row on the HUD; discovering all three completes the survey and unlocks the finale overlay.
The architecture stays open afterwards — nothing stops you from flying back through the loop, the
sideways parlour, or the mirror corridor.
