# Orrery Design Language

> Binding visual identity. Constitution Principle VI requires every surface to conform.
> Direction chosen 2026-06-13: **Photoreal Hybrid**.

## The one-line identity

A **photoreal, astronomically-real living planet you can interrogate** — the OSINT-globe data
language (glowing arcs, pulses, emissive markers) painted onto a real Earth with real terrain,
real day/night, and a seamless flight out into space. This intersection is the differentiator:
competitors are either stylized dark spheres with no terrain/space (worldmonitor, hegemon,
globalpulse, gridline) or photoreal GIS demos with no data soul. Orrery is the marriage.

## Competitive landscape (why we look different on purpose)

| App | Engine | Look | What they lack that we have |
|---|---|---|---|
| worldmonitor.app | globe.gl + three.js | stylized dark sphere, dense neon OSINT | photoreal terrain, true ephemeris, space continuum |
| hegemonglobal.com | (SPA) | intelligence-terminal dark globe | same |
| globalpulse / gridline / polyglobe | deck.gl + MapLibre | flat/dark stylized, data-dense | same |
| earth.nullschool.net | custom WebGL | gorgeous animated particle flow | event/intel layers, interactivity depth |

Takeaway: the genre standard is a **flat stylized dark sphere**. We deliberately do NOT copy it
— we take its *data language* and put it on a *real cinematic planet*.

## Palette (deep blue-black + ONE accent)

- **Base / space:** near-black with blue undertone (`#05070D`–`#0A0E1A` range). True black is
  avoided — blue-black reads richer.
- **Ocean/night Earth:** the photoreal imagery carries the midtones; we do not recolor land.
- **Single accent hue:** one signature color used for primary highlights, selection, and the
  brand. **LOCKED: cyan-teal `#3FE0D0`** (approved 2026-06-13) — distinct from worldmonitor's
  red/amber war-room palette, reads "instrument panel / cislunar," not "threat board." A future
  change is a deliberate design decision, not an implementer's choice.
- **Semantic layer colors (restrained, max ~5):** quakes amber, fires orange-red, weather
  cool blue, flights warm white, ships pale green, events the accent. No rainbow. Each layer
  is ONE hue with brightness/size encoding intensity — never a categorical rainbow ramp.
- **Text:** near-white at ~85% opacity for body, full white only for emphasis. No pure-gray
  framework defaults.

## Motion is mandatory (Principle VI)

Static layers are banned. Required animated treatments:
- **Events / flights / cables:** travelling-light **arcs** (great-circle, animated dash or
  comet-head), not lines.
- **Point events (quakes, strikes, fire ignitions):** expanding **pulse / ground rings** that
  bloom and fade.
- **Markers:** soft emissive glow with subtle breathing, scale by viewport LOD.
- **Ambient idle:** slow auto-rotation + periodic "breath" out toward space and back.
- **Transitions:** eased camera fly-tos; layers cross-fade, never pop.

## Post-processing = the cinematic 80%

- **Bloom** on all emissive elements (Cesium Scene bloom stage: threshold → blur → additive).
  This single effect is most of the "expensive" feel. Tune threshold so only data/limb glow,
  not the whole map.
- **Atmospheric rim:** Cesium native atmosphere + `enableLighting`; brightest at the limb.
  Tune brightness shift so space bleeds through at the edge for drama.
- **Star/Milky Way backdrop:** real skybox behind everything; depth sells the foreground.
  (Phase 7 may upgrade to a Tycho/Gaia cubemap.)
- **HDR + FXAA/MSAA** on; soft shadows where cheap.

## UI: dark glass "command deck"

- Translucent dark **glass panels** (subtle blur/backdrop), thin 1px hairline borders in the
  accent at low opacity. No solid framework-gray cards.
- **Typography (LOCKED 2026-06-13):** **Space Grotesk** for UI + **JetBrains Mono** for
  readouts/coordinates/timestamps, self-hosted via `next/font`. Never default system-ui
  everywhere. A future change is a deliberate design decision, not an implementer's choice.
- **Chrome is minimal and edge-docked** so the planet owns the center. Layer toggles, search,
  fly-to presets, and the timeline scrubber float as glass; they fade in ambient mode.
- **Per-layer freshness indicator:** a small "updated 12s ago" readout per active layer (ties
  to DATA-SOURCES.md) — both useful and part of the instrument-panel identity.
- **Entity HUD:** selecting an entity opens a glass detail card with the accent edge.

## The "generic AI" ban-list (reject in review)

Default Tailwind/Bootstrap grays · purple/indigo gradients · Inter/system-ui at default
weights everywhere · rainbow categorical colors · emoji icons · evenly-spaced card grids ·
static non-animated layers · pure black backgrounds · centered hero + three feature cards.

## Per-phase visual checkpoints

- **P1 (this phase):** photoreal lit globe, atmospheric rim, bloom enabled, star backdrop,
  blue-black space, the accent + typeface established, one glass control (timeline). Even with
  zero data layers it must already look cinematic.
- **P2–3:** arcs + pulse rings + emissive markers come online with bloom; restrained semantic
  palette.
- **P4:** the space continuum — the signature cinematic move no competitor has.
- **P5:** ambient auto-tour choreography (the "breath" to space).
- **P7:** richer star cubemap, final color grade, perf-safe bloom/LOD.
