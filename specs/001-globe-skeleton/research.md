# Phase 0 Research: Photoreal Living Globe (Skeleton)

Resolves the technical unknowns for Phase 1. Format: Decision / Rationale / Alternatives.

## R1. Cesium asset serving under Next.js 16 (HIGHEST RISK — "settle first")

**Decision**: Copy Cesium's static assets (`Workers/`, `Assets/`, `Widgets/`, `ThirdParty/`)
from `node_modules/cesium/Build/Cesium/` into `public/cesium/` via a **`cpx2`** script run on
`predev`/`prebuild`, and set `window.CESIUM_BASE_URL = '/cesium'` at the top of the client-only
Cesium component before any Cesium import executes.

**Rationale**: Next.js 16 uses **Turbopack by default, which does not support webpack plugins**,
so the long-standing `CopyWebpackPlugin` + `DefinePlugin` recipe no longer works. `cpx2` is a
build-tool-agnostic file copy; setting `CESIUM_BASE_URL` on `window` replaces what `DefinePlugin`
used to inject. Confirmed against a maintained reference that builds/runs on Vercel:
`hyundotio/nextjs-ts-cesium-example`.

**Alternatives considered**:
- *CopyWebpackPlugin* — rejected: requires opting out of Turbopack (`next dev --webpack`),
  fighting the framework default and losing Turbopack's speed.
- *Serve assets from a CDN / unpkg* — rejected: violates Constitution Principle I (always-on must
  not depend on the public internet for core operation); local `public/cesium` is self-contained.
- *Vite/standalone (drop Next)* — rejected: Constitution Principle II locks Next.js 16.

## R2. Rendering Cesium in the App Router (SSR safety)

**Decision**: The Cesium view is a **client-only** component (`'use client'`) loaded via
`next/dynamic` with `ssr: false`. All Cesium/resium code lives below that boundary.

**Rationale**: Cesium touches `window`/`document` and WebGL at import time; SSR would crash. A
single client island keeps the rest of the app server-rendered.

**Alternatives**: lazy `useEffect` import — works but `dynamic(..., {ssr:false})` is cleaner and
the resium-documented pattern.

## R3. resium vs raw CesiumJS

**Decision**: Use **resium** (`<Viewer>`, `<Globe>`, entity components) as the React binding over
CesiumJS, per the locked decision. Drop down to the raw Cesium `viewer`/`scene` instance (via
resium's ref) for things resium doesn't wrap declaratively (post-processing/bloom, clock ticks).

**Rationale**: resium gives React lifecycle management for entities/primitives (needed heavily in
later phases for layers); the imperative escape hatch covers scene-level config. Locked by spec.

**Alternatives**: raw CesiumJS — more control, but loses the declarative entity model that Phases
2–4 depend on. globe.gl/deck.gl — rejected: no photoreal terrain or true ephemeris (see
`docs/DESIGN-LANGUAGE.md` competitive analysis); they're why competitors can't do our niche.

## R4. Cinematic look: bloom + atmosphere + lighting (Constitution Principle VI)

**Decision**: On the raw scene instance, enable:
- `scene.highDynamicRange = true` (HDR — prerequisite for good bloom)
- `scene.postProcessStages.bloom.enabled = true`, tuned `glowOnly = false`, modest `contrast`/
  `brightness`, so only the limb + bright/emissive elements glow — not the whole map.
- `globe.enableLighting = true` → the real day/night terminator driven by the Cesium `Clock`.
- `scene.skyAtmosphere` on (limb glow); tune `brightnessShift` so space bleeds at the edge.
- Default Cesium `SkyBox` stars for the Phase-1 backdrop (Tycho/Gaia cubemap deferred to P7).
- Deep blue-black page background behind the canvas.

**Rationale**: These four (HDR+bloom, atmosphere, lighting, stars) are ~80% of the "expensive"
cinematic feel per the rendering research, and all are native to Cesium's Scene pipeline — no
custom shaders needed in Phase 1.

**Alternatives**: custom Three.js bloom pass — unnecessary, Cesium has it built in. Pure black
background — rejected by design language (blue-black reads richer).

## R5. Time control (FR-006/007) without breaking the design language

**Decision**: The Cesium `Clock` is the single source of truth (drives lighting AND later the
scrubber). **Hide** Cesium's default `Timeline`/`Animation` widgets (`timeline={false}`,
`animation={false}` on `<Viewer>`) — they clash with the glass aesthetic — and bind a **custom
glass time control** to `viewer.clock` (`currentTime`, `shouldAnimate`, multiplier; a "NOW"
button resets to `JulianDate.now()` and re-enables live tracking).

**Rationale**: FR-013 forbids framework-default chrome; the stock Cesium widgets are the most
"un-designed" surface. Binding our own control to the same clock keeps the engine authoritative
while honoring Principle VI. The clock investment pays off directly in the Phase-6 time-machine.

**Alternatives**: restyle the stock widgets via CSS — brittle, still reads as Cesium; rejected.

## R6. Ion token wiring

**Decision**: Provide the Ion token as **`NEXT_PUBLIC_CESIUM_ION_TOKEN`** and set
`Ion.defaultAccessToken` in the client component. Use Ion **world imagery + world terrain**
assets.

**Rationale**: The token is consumed in the browser, so Next requires the `NEXT_PUBLIC_` prefix
to expose it client-side. (Spec calls it `CESIUM_ION_TOKEN`; we standardize on the
`NEXT_PUBLIC_` form for the browser and note it in `.env.example`.) It's a browser-side token —
still git-ignored, never committed.

**Alternatives**: proxy imagery through our own server — unneeded complexity for a browser token.

## R7. Ambient motion (FR-014) and fonts

**Decision**: Auto-rotate the camera on the clock's `onTick` (slow yaw) while idle; pause on user
input (full idle state machine is Phase 5, this is a minimal version). Load **Space Grotesk** (UI)
and **JetBrains Mono** (readouts) via `next/font` with `display: swap`.

**Rationale**: Satisfies "never perfectly static" cheaply; `next/font` self-hosts the fonts (no
external font CDN call — aligns with Principle I) and avoids the default-font "generic" tell.

## R8. Stack baseline (no DB/Redis yet)

**Decision**: Phase 1 needs **no** Neon/Redis/Prisma — there is no persisted or live data.
Runtime: Bun + Next 16 + React 19 + TypeScript + resium/cesium + Tailwind (utility layer only;
the design language, not defaults, dictates the look). Defer Prisma 6 / Upstash wiring to Phase 2.

**Rationale**: YAGNI — adding storage now would be unused scaffolding. Keeps the Phase-1 gate
purely about the globe.

**Alternatives**: stand up the DB now — rejected; no Phase-1 requirement reads or writes data.

## R9. Camera controls (FR-005: rotate/zoom/tilt, "no gimbal confusion")

**Decision**: Use Cesium's default `ScreenSpaceCameraController` for pointer + touch rotate/zoom/
tilt; do not build a custom controller in Phase 1. Keep `enableTilt`/`enableRotate`/`enableZoom`
on; clamp `minimumZoomDistance`/`maximumZoomDistance` to the near-Earth band (per data-model View
State validation) so the user can't fall through the globe or drift to nowhere.

**Rationale**: Cesium's controller already handles continuous, orientation-coherent globe
manipulation across mouse and touch; reimplementing it would add risk for no benefit. The space
continuum (Phase 4) will widen the zoom clamp and add fly-to presets, not replace the controller.

**Alternatives**: custom camera rig — rejected for Phase 1 (unnecessary); revisit only if the
default controller proves jittery on the Spark.

## R10. Dev-serve gotchas (found during implementation)

Three runtime issues that don't show at build time:
1. **`widgets.css` is required.** Import `cesium/Build/Cesium/Widgets/widgets.css` in the client
   component — without it the viewer container collapses to 0 height and only the page
   background shows. (Build passes regardless; it's a runtime layout failure.)
2. **Next 16 blocks cross-origin dev resources by host.** Reaching the dev server by hostname
   (`http://dorothy:3000`) blocks the client bundle unless the host is in `allowedDevOrigins`
   in `next.config.ts`. Set `["dorothy","100.103.154.48","192.168.1.179"]`. (Production/`start`
   is unaffected; this is dev-mode only.)
3. **Run the dev/prod server as a `systemd --user` unit with `PATH` set.** Background shells get
   reaped; a transient unit survives. The `predev`→`bun run copy:cesium` hook needs `bun` on the
   unit's `PATH` (`--setenv=PATH=/home/seannyquest/.bun/bin:...`) or it dies with exit 127. This
   prefigures the Phase-2 `orrery-server` unit (Principle I).
4. **Controls must sit above the Cesium canvas.** Give glass chrome a high `z-index` (1000) or the
   full-bleed WebGL canvas intercepts pointer events and the controls are dead (clicks/drag fail).
5. **Production minification breaks on Cesium's inlined WASM.** A dependency embeds a WebAssembly
   binary as a JS string (`` `\0asm…` ``). Both the SWC and Turbopack production minifiers convert
   that string into a *template literal*, where its `\0`+digit octal escapes are illegal — the
   chunk fails to parse at runtime ("Octal escape sequences are not allowed in template strings"),
   the dynamic `GlobeApp` import dies, and the page is blank. Build passes; only runtime fails.
   **Workaround (current):** `next build --webpack` with `optimization.minimize = false`
   (`next.config.ts`). Unminified prod is larger but correct. Dev (Turbopack, unminified) is fine.
   **Phase-7 follow-up:** restore minification while excluding/raw-stringing the wasm module so the
   Vercel mirror ships a small bundle.

## Open risks carried into tasks

- Bloom + ambient-occlusion together render incorrectly in Cesium (known upstream issue #6847) —
  Phase 1 uses bloom only, AO off. Noted so we don't enable both.
- Terrain + HDR can be GPU-heavy; verify it stays WebGL-light on the Spark (Principle IV). LOD/
  terrain detail tunable if needed.
