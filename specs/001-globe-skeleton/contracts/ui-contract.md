# Phase 1 UI Contracts

Phase 1 exposes no HTTP/API surface (the `/api/feeds` contract arrives in Phase 2). The contracts
that matter here are the **behavioral contracts of the two client components** — what they must
do, observable from the outside, so they can be tested and so later phases can rely on them.

## Contract: `CesiumViewer`

A client-only (`'use client'`) component that owns the single Cesium scene.

**Guarantees**
1. Sets `window.CESIUM_BASE_URL = '/cesium'` and `Ion.defaultAccessToken` **before** any Cesium
   asset/imagery loads. (research.md R1, R6)
2. Renders exactly **one** resium `<Viewer>` with: Ion world imagery + world terrain,
   `globe.enableLighting = true`, default star `SkyBox`, `skyAtmosphere` on, and the stock
   `timeline`/`animation`/`baseLayerPicker`/`geocoder`/`homeButton`/`fullscreenButton` widgets
   **disabled** (we supply our own chrome).
3. Applies `scene-fx`: `scene.highDynamicRange = true`, bloom enabled (AO off), atmosphere/limb
   tuning per `docs/DESIGN-LANGUAGE.md`.
4. Auto-rotates the camera slowly while `View State.isInteracting === false`; pauses on input.
5. On imagery/terrain load failure: **logs the error** (Principle III) and degrades to a
   recognizable globe (FR-010) rather than a blank/crash; recovers when imagery returns.
6. Fills its container and resizes without distortion (FR-008).
7. Exposes the live `viewer`/`clock` (via ref or context) so `TimeControl` can bind to it.

**Observable for tests**: a WebGL canvas mounts; no uncaught console errors on boot; the disabled
default widgets are absent from the DOM; the canvas fills the viewport.

## Contract: `TimeControl`

A glass-styled control bound to the same `viewer.clock`.

**Guarantees**
1. Displays the current displayed time (from `clock.currentTime`) and whether the view is **LIVE**
   or **SCRUBBED**, formatted to the user in **Central Time** (Principle V); the underlying clock
   stays UTC/Julian.
2. Moving the control sets `clock.currentTime` to the chosen instant; lighting updates accordingly
   (FR-003/006).
3. A **NOW** affordance returns to live: `currentTime = JulianDate.now()`, `shouldAnimate = true`,
   `multiplier = 1` (FR-007).
4. Styling follows `docs/DESIGN-LANGUAGE.md` — dark glass, single accent hue, chosen typeface; no
   framework defaults (FR-013).

**Observable for tests**: changing the control mutates `clock.currentTime`; pressing NOW restores
`isLive` and a near-now `currentTime`; the rendered time string is in America/Chicago.

## Out of scope (Phase ≥2 contracts)

- `GET /api/feeds/[source]` (Redis snapshot reader) and `GET /api/feeds/[source]/stream` (SSE) —
  Phase 2/3.
- Layer toggle / fly-to-preset / entity-HUD contracts — Phases 2–4.
