# Phase 1 Data Model

Phase 1 persists nothing — there is no database, no Redis, no live feed. The only "data" is
**transient client state** held in the browser. Recorded here for the implementer; no schema
or migration is produced this phase.

## Entity: View State (transient)

The camera's relationship to the globe. Owned by the Cesium `Camera`; we don't mirror it in React
unless a control needs to read it.

| Field | Type | Notes |
|---|---|---|
| position | Cartesian3 | camera location (lon/lat/height) |
| orientation | heading/pitch/roll | view direction |
| isInteracting | boolean | true while pointer/key input active; pauses ambient auto-rotation |

- **State transitions**: `idle ⇄ interacting`. Entering `interacting` (any pointer/key) pauses
  auto-rotation; returning to `idle` (no input for a short timeout) resumes it. (Full ambient
  state machine is Phase 5; Phase 1 implements only this pause/resume.)
- **Validation**: camera height clamped to sane min/max so the user can't fall through the globe
  or fly to nowhere (Phase 1 stays near-Earth; the space continuum unlocks range in Phase 4).

## Entity: Time State (transient)

Drives lighting. The Cesium `Clock` is the source of truth; `TimeControl` reads/writes it.

| Field | Type | Notes |
|---|---|---|
| currentTime | JulianDate | the displayed instant; feeds the sun/terminator |
| isLive | boolean | true ⇒ tracking now (`shouldAnimate`, multiplier 1, currentTime≈now) |
| multiplier | number | clock rate; 1 when live |

- **State transitions**: `live → scrubbed` when the user moves the control (pins `currentTime`,
  may pause animation); `scrubbed → live` when the user presses **NOW** (set `currentTime =
  JulianDate.now()`, `shouldAnimate = true`, `multiplier = 1`).
- **Validation**: scrubbing to any past/future instant is allowed; lighting recomputes from
  `currentTime` regardless. No retained history is read in Phase 1 (that's Phase 6).

## Non-entities (explicitly out of scope this phase)

- Events, flights, ships, quakes, fires, weather, satellites, planets — no models, no storage.
- No `GameEmbedding`-style vectors, no Neon tables, no Prisma schema. Phase 2 introduces the
  first persisted models alongside the first ingesters.
