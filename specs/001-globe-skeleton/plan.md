# Implementation Plan: Photoreal Living Globe (Skeleton)

**Branch**: `001-globe-skeleton` | **Date**: 2026-06-13 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `specs/001-globe-skeleton/spec.md`

## Summary

Phase 1 delivers the cinematic, time-aware, photoreal globe that the rest of Orrery is built on:
a single Cesium scene (via resium) showing Ion world imagery + terrain, the real day/night
terminator driven by the Cesium clock, an atmospheric rim and bloom for the "expensive" look, a
star backdrop on a deep blue-black field, gentle ambient auto-rotation, and a custom glass time
control bound to the clock. No live data layers and no space continuum yet (later phases). The
single highest-risk item — serving Cesium's static assets under Next.js 16's Turbopack default —
is resolved up front (see `research.md` R1).

## Technical Context

**Language/Version**: TypeScript 5.x on Bun 1.3.13 (never npm); Node 22 present as fallback.

**Primary Dependencies**: Next.js 16 (App Router, Turbopack default, React 19), `cesium`,
`resium`, `cpx2` (asset copy), `next/font`, Tailwind (utility layer only). No Prisma/Redis in
this phase.

**Storage**: None this phase. (Neon/Prisma 6 + Upstash Redis arrive in Phase 2 with live data.)

**Testing**: Vitest (unit — e.g. sun-position/terminator helper, time-control logic) + Playwright
(smoke — app boots, canvas renders, no console errors, control present). Heavy visual correctness
is verified manually against reality per Constitution Principle V.

**Target Platform**: Modern WebGL2 browser; primary target is ARM64 Chromium on Toto/Dorothy
(the eventual kiosk) plus dev browsers over Tailscale/LAN.

**Project Type**: Web application (Next.js App Router, client-only 3D island).

**Performance Goals**: Smooth interaction (target ~60 fps) during rotate/zoom on the Spark; first
recognizable globe within 10 s (SC-001); WebGL-light (Principle IV — no heavy GPU compute).

**Constraints**: Self-contained local run (`bun run dev` / `bun run start`) — no dependency on an
external public site except the Ion imagery/terrain provider (scoped tradeoff, FR-009/010).
Bloom only (AO off — upstream incompatibility). All chrome follows `docs/DESIGN-LANGUAGE.md`.

**Scale/Scope**: Single local display, single viewer, no auth. ~6–8 source files this phase.

## Constitution Check

*GATE: must pass before Phase 0. Re-checked after design (below).*

| Principle | Phase-1 status | Notes |
|---|---|---|
| I. Always-On Is Sovereign | ✅ deferred-but-aligned | App runs locally via Bun; the `systemd` server unit + always-on guarantee land in Phase 2 (gated). Phase 1 fetches imagery from Ion only — recorded tradeoff (FR-009/010), full offline deferred to P7. No new violation. |
| II. Toto-Native Stack Discipline | ✅ pass | Next 16 + Bun + TS. Prisma 6/Redis intentionally unused (no data yet) — not a deviation, a YAGNI scope cut. |
| III. Fail Loud (no silent catch) | ✅ pass | No ingester loops this phase; imagery-load failure (FR-010) MUST log before degrading — enforced in tasks. |
| IV. One Scene, Client Determinism, WebGL-Light | ✅ pass | Exactly one resium `<Viewer>`; lighting/terminator computed by the engine; bloom-only, AO off; terrain detail tunable to stay light. |
| V. Gate, Verify Reality, Central Time | ✅ pass | Gate = lit photoreal globe renders locally; terminator cross-checked against an external day/night map (SC-002). |
| VI. Distinct Visual Craft | ✅ pass | Bloom + atmosphere + stars + blue-black + accent (cyan-teal) + non-default fonts + glass time control + ambient motion, all required (FR-011–014, SC-007/008) per `docs/DESIGN-LANGUAGE.md`. |

**Result**: PASS — no violations, Complexity Tracking not required.

## Project Structure

### Documentation (this feature)

```text
specs/001-globe-skeleton/
├── spec.md              # what/why (+ Clarifications)
├── plan.md              # this file
├── research.md          # Phase 0 — technical decisions (R1–R8)
├── data-model.md        # Phase 1 — transient state shapes
├── quickstart.md        # Phase 1 — run + verify guide
├── contracts/
│   └── ui-contract.md   # component/control behavioral contracts
└── tasks.md             # Phase 2 — created by /speckit-tasks (NOT here)
```

### Source Code (repository root)

```text
public/
└── cesium/                         # Cesium static assets, copied by cpx2 (gitignored)

src/
├── app/
│   ├── layout.tsx                  # fonts (next/font), blue-black body, metadata
│   ├── globals.css                 # design tokens: palette, accent, glass utilities
│   └── (globe)/
│       └── page.tsx                # interactive route; dynamic(ssr:false) loads the viewer
├── components/
│   └── globe/
│       ├── CesiumViewer.tsx        # 'use client'; CESIUM_BASE_URL, Ion token, <Viewer>,
│       │                           #   lighting + bloom + atmosphere + stars, auto-rotate
│       └── TimeControl.tsx         # glass control bound to viewer.clock (+ NOW button)
└── lib/
    └── cesium/
        ├── config.ts               # base-url + Ion token wiring, scene-tuning constants
        └── scene-fx.ts             # apply bloom/HDR/atmosphere/lighting to a scene instance

# tooling
package.json                        # bun scripts incl. predev/prebuild cpx2 copy
next.config.ts                      # transpile/asset config compatible with Turbopack
.env.example                        # NEXT_PUBLIC_CESIUM_ION_TOKEN (no real value committed)
```

**Structure Decision**: Single Next.js App Router web app. The 3D engine is isolated in one
client-only island (`components/globe/`) with reusable scene helpers in `lib/cesium/`, so Phases
2–4 (layers, space continuum) extend the same `<Viewer>` rather than rebuilding it — directly
serving Principle IV (one scene). Folder names mirror the spec's proposed structure so later
phases slot in (`layers/`, `EntityDetailCard.tsx`, `ControlPanel.tsx`, `AmbientController.ts`).

## Post-Design Constitution Re-Check

Re-evaluated after defining structure + contracts: still PASS. The design adds no new projects,
no extra persistence, no cross-cutting complexity; the one external dependency (Ion imagery) is a
pre-recorded, gated tradeoff. No entries required in Complexity Tracking.

## Complexity Tracking

No constitution violations — table intentionally empty.
