---
description: "Task list for 001-globe-skeleton"
---

# Tasks: Photoreal Living Globe (Skeleton)

**Input**: Design documents from `specs/001-globe-skeleton/`
**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/, quickstart.md
**Constitution**: `.specify/memory/constitution.md` v1.1.1 · **Design**: `docs/DESIGN-LANGUAGE.md`

**Tests**: A lean set is included because plan.md explicitly names Vitest (unit) + Playwright
(smoke). Not full TDD — visual correctness is verified manually against reality (Principle V).

## Format: `[ID] [P?] [Story] Description`

- **[P]** = parallelizable (different files, no incomplete-task dependency)
- **[US#]** = user story this task serves (story phases only)

---

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Stand up the Next.js 16 + Bun project and the Cesium asset pipeline.

- [x] T001 Scaffold Next.js 16 App Router + TypeScript project at repo root with **Bun** (never npm): `package.json`, `tsconfig.json`, `next.config.ts`, `src/app/layout.tsx`, placeholder `src/app/page.tsx`
- [x] T002 [P] Install deps via `bun add`: `cesium`, `resium`, `cpx2`, `tailwindcss` (+ postcss/autoprefixer); init Tailwind and import it from `src/app/globals.css`
- [x] T003 Add Cesium static-asset copy: a `copy:cesium` script using `cpx2` to copy `node_modules/cesium/Build/Cesium/{Workers,Assets,Widgets,ThirdParty}` → `public/cesium/`, wired to `predev`/`prebuild` in `package.json` (research R1; `public/cesium/` already gitignored)
- [x] T004 [P] Establish design tokens + fonts: `src/app/globals.css` (deep blue-black background, `--accent: #3FE0D0`, glass utility classes) and `next/font` for **Space Grotesk** + **JetBrains Mono** in `src/app/layout.tsx` (DESIGN-LANGUAGE.md, locked values)
- [x] T005 [P] Create `.env` from `.env.example`, set `NEXT_PUBLIC_CESIUM_ION_TOKEN` (user pastes the Ion token), `chmod 600 .env`; confirm `.gitignore` excludes `.env`

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: The single Cesium scene island that ALL three user stories build on (Principle IV).

**⚠️ CRITICAL**: No user story can begin until the `<Viewer>` mounts with imagery.

- [x] T006 Implement `src/lib/cesium/config.ts`: set `window.CESIUM_BASE_URL = '/cesium'` and `Ion.defaultAccessToken` from `NEXT_PUBLIC_CESIUM_ION_TOKEN` **before** any Cesium asset loads; export scene-tuning constants (research R1/R6)
- [x] T007 Implement `src/components/globe/CesiumViewer.tsx` (`'use client'`, imports config first): one resium `<Viewer>` with Ion **world imagery + world terrain**, and the stock `timeline`/`animation`/`baseLayerPicker`/`geocoder`/`homeButton`/`fullscreenButton`/`navigationHelpButton` widgets **disabled** (contract guarantees 1–2)
- [x] T008 Wire `src/app/(globe)/page.tsx` to load `CesiumViewer` via `next/dynamic` with `ssr:false` in a full-viewport container; set `src/app/layout.tsx` body to the blue-black field (research R2)
- [x] T009 Add imagery/terrain load **error handling** in `CesiumViewer`: catch failures, **log before degrading** (Principle III, no silent catch), keep a recognizable globe, and recover when imagery returns (FR-010; contract guarantee 5); create `src/lib/cesium/scene-fx.ts` stub `applySceneFx(scene)` for the next phase
- [ ] T010 [P] Playwright smoke test `tests/e2e/globe.smoke.spec.ts`: app boots, a WebGL canvas mounts, no uncaught console errors, and the disabled stock widgets are absent from the DOM (contract observables)

**Checkpoint**: a photoreal globe island renders locally with imagery + terrain.

---

## Phase 3: User Story 1 — Glance at a living planet (Priority: P1) 🎯 MVP

**Goal**: A photoreal Earth, correctly lit by the real Sun, cinematic and gently moving — valuable as an ambient piece with zero interaction.

**Independent Test**: Open the app untouched; confirm photoreal Earth + correct terminator (vs external day/night map) + atmosphere/bloom/stars + slow auto-rotation.

- [x] T011 [US1] In `scene-fx.ts`: enable `globe.enableLighting = true` (real day/night terminator driven by `viewer.clock`) and `skyAtmosphere` with tuned `brightnessShift` (FR-002/003/004; research R4)
- [x] T012 [US1] In `scene-fx.ts`: set `scene.highDynamicRange = true` and enable **bloom** (AO off — upstream issue #6847), tuned `glowOnly=false`/`contrast`/`brightness` so only the limb + emissive elements glow (FR-012; research R4)
- [x] T013 [P] [US1] Star/space backdrop: default `SkyBox` stars on; ensure the deep blue-black field shows behind the canvas at the limb (FR-011)
- [x] T014 [US1] Ambient auto-rotation in `CesiumViewer`: slow camera yaw on `clock.onTick` while `isInteracting === false` (View State); structure so US2 can pause it (FR-014; data-model; research R7)
- [x] T015 [US1] Call `applySceneFx(viewer.scene)` once the viewer ref is ready; verify terminator against an external day/night map (SC-002) and the cinematic checklist (SC-007)

**Checkpoint**: lit photoreal globe with atmosphere + bloom + stars + ambient motion — the gate's core. **This is the MVP.**

---

## Phase 4: User Story 2 — Explore by direct manipulation (Priority: P2)

**Goal**: Smooth, orientation-coherent rotate/zoom/tilt via pointer and touch; fills the screen and survives resize.

**Independent Test**: Drag/scroll/pinch to rotate, zoom, tilt with no stutter or flipping; resize the window and at a second resolution the globe still fills the screen.

- [x] T016 [US2] Configure Cesium's default `ScreenSpaceCameraController` (rotate/zoom/tilt on for pointer+touch); clamp `minimumZoomDistance`/`maximumZoomDistance` to the near-Earth band per data-model View State validation (FR-005; research R9)
- [x] T017 [US2] Responsive fill/resize: full-viewport container, handle window resize without distortion; verify at a second resolution (FR-008; SC-005)
- [x] T018 [P] [US2] Wire `isInteracting`: pointer/key listeners set the interacting flag to pause ambient rotation and resume after a **10 s** idle timeout (integrates with T014)

**Checkpoint**: User Stories 1 AND 2 both work — a cinematic globe you can fly around.

---

## Phase 5: User Story 3 — Travel in time (Priority: P3)

**Goal**: A glass time control bound to the Cesium clock that moves the lighting and snaps back to live.

**Independent Test**: Move the control to a past/future time → terminator moves correctly; press NOW → returns to live; readout is in Central Time and glass-styled.

- [x] T019 [P] [US3] `src/lib/time/format.ts`: format `JulianDate` → **Central Time** (America/Chicago) display string + LIVE/SCRUBBED label; clock storage stays UTC/Julian (Principle V; contract guarantee 1)
- [x] T020 [P] [US3] Vitest `tests/unit/time-control.test.ts`: live↔scrubbed transitions, NOW resets `currentTime`≈now + `shouldAnimate=true` + `multiplier=1`, and CT formatting (contract observables)
- [x] T021 [US3] `src/components/globe/TimeControl.tsx`: glass control bound to `viewer.clock` — display `currentTime` in CT, scrubbing sets `clock.currentTime` (lighting follows), **NOW** resets to `JulianDate.now()` + live tracking (FR-006/007; data-model Time State). Throttle/debounce scrub→clock updates (~30–60 Hz cap) so rapid back-and-forth scrubbing keeps lighting smooth without flicker (spec Edge Cases)
- [x] T022 [US3] Style `TimeControl` per DESIGN-LANGUAGE: dark glass panel, `#3FE0D0` accent, JetBrains Mono readout — no framework defaults (FR-013)
- [x] T023 [US3] Mount `TimeControl` in `src/app/(globe)/page.tsx` over the viewer; expose `viewer`/`clock` via ref or context (contract guarantee 7)

**Checkpoint**: all three stories independently functional.

---

## Phase 6: Polish & Cross-Cutting Concerns

- [ ] T024 [P] Run `quickstart.md` verification checks 1–8 on the dev machine; cross-check the terminator against reality (SC-001–005, 007, 008)
- [ ] T025 [P] Performance pass: confirm WebGL-light + ~60 fps target on the Spark; tune terrain LOD / bloom intensity if needed (SC-003; Principle IV)
- [ ] T026 Add an SC-006 post-gate soak check: a simple long-run assertion that the clock stays within tolerance of wall-clock over hours (G1)
- [ ] T027 [P] `README.md`: run instructions (`bun install`, `bun run copy:cesium`, `bun run dev`/`start`) + links to constitution + design docs
- [ ] T028 Production parity: `bun run build && bun run start` renders identically to dev (the Phase-1 gate)

---

## Dependencies & Execution Order

- **Setup (P1)** → **Foundational (P2)** blocks everything → **US1 → US2 → US3** (priority order) → **Polish (P6)**.
- Within a story: helpers/models before the component that uses them; styling after behavior.
- T010 (smoke) needs T006–T009. T015 needs T011–T014. T018 integrates with T014. T021 needs T019. T023 needs T021/T022.

### Parallel opportunities
- Setup: T002, T004, T005 in parallel after T001.
- Foundational: T010 in parallel once T006–T009 exist.
- US1: T013 parallel with T011/T012. US3: T019, T020 parallel before T021.

---

## Implementation Strategy

- **MVP = Phase 1 + 2 + 3 (US1).** Stop and validate the living globe against reality before US2/US3.
- Then add US2 (explore) → validate → US3 (time) → validate → Polish.
- Commit after each task or logical group.

## Notes
- `[P]` = different files, no incomplete dependency. `[US#]` = traceability to spec stories.
- No DB/Redis/Prisma this phase (research R8) — they arrive in Phase 2 of the overall build.
- Re-run `/speckit-analyze` after this file exists to get the task-coverage passes.
