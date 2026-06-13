# Feature Specification: Photoreal Living Globe (Skeleton)

**Feature Branch**: `001-globe-skeleton`

**Created**: 2026-06-13

**Status**: Draft

**Input**: User description: "Phase 1: photoreal interactive 3D globe with real-time day/night lighting and a time control"

## Clarifications

### Session 2026-06-13

- **Q: What core visual direction should Orrery commit to?** → **A: Photoreal Hybrid.**
  Photoreal Earth as the stage; the glowing OSINT data language (animated arcs, pulse rings,
  emissive markers) as the layers; cinematic bloom + atmospheric rim; dark glass "command-deck"
  UI with a single accent hue and a non-default typeface; seamless zoom to space as the
  signature move. Visual appeal is a primary (non-negotiable) acceptance criterion per
  Constitution Principle VI. Full direction: `docs/DESIGN-LANGUAGE.md`.
- **Q: How is data kept up to date and where is it sourced?** → Out of scope for Phase 1 (no
  live data layers here), but recorded for downstream phases in `docs/DATA-SOURCES.md`:
  streaming feeds push in real time, pollers tick at each source's natural cadence, Redis holds
  hot/latest + Neon holds ~24h history, with per-layer freshness shown in the UI.
- **Q: Internet dependence of the Phase-1 basemap?** → Accepted tradeoff: Phase 1 may fetch
  photoreal imagery from an external provider; full offline-basemap resilience is deferred to a
  later phase, bridged by graceful degradation (FR-010). Always-on resilience of *live feeds*
  is unaffected (later phases).

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Glance at a living planet (Priority: P1)

A person walking past the display sees a photoreal Earth from space, lit by the Sun
exactly as the real planet is lit right now — the boundary between day and night sits
where it actually is in the world at this moment. Without touching anything, they
understand "this is the real, current Earth."

**Why this priority**: This is the product's reason to exist — an ambient, glanceable,
obviously-real planet. If only this works, the wall display already delivers value as a
"living Earth" piece. Everything else (layers, space, interaction) hangs off this frame.

**Independent Test**: Open the app on the display and, without any interaction, confirm a
recognizable photoreal Earth is shown with the day/night terminator in the correct
current position (cross-checked against an independent day/night map).

**Acceptance Scenarios**:

1. **Given** the app is opened, **When** it finishes loading, **Then** a photoreal 3D
   Earth with visible surface detail and an atmospheric halo is displayed filling the screen.
2. **Given** the globe is shown, **When** the current real-world time is compared to an
   external day/night reference, **Then** the rendered terminator matches that reference
   within a small visible margin.
3. **Given** the app is left untouched, **When** real time advances, **Then** the lighting
   continues to track the Sun's real position without user action.

---

### User Story 2 - Explore by direct manipulation (Priority: P2)

A viewer steps up and drags, pinches, and scrolls to rotate the globe, zoom toward a
region, and tilt the horizon — the planet responds smoothly and continuously, like
handling a physical globe.

**Why this priority**: Turning the ambient piece into something a person can interrogate
is the second half of the core experience, but the display still has value if it is only
ambient. Hence P2, not P1.

**Independent Test**: With a pointer and with touch, rotate, zoom, and tilt the globe and
confirm continuous, smooth motion with no abrupt jumps or loss of orientation.

**Acceptance Scenarios**:

1. **Given** the globe is shown, **When** the user drags, **Then** the globe rotates to
   follow the pointer continuously.
2. **Given** the globe is shown, **When** the user scrolls or pinches, **Then** the view
   zooms toward/away from the pointed location smoothly.
3. **Given** the user has zoomed and rotated away from the default view, **When** they keep
   manipulating, **Then** orientation remains coherent (no flipping or gimbal confusion).

---

### User Story 3 - Travel in time (Priority: P3)

A viewer moves a time control to a chosen moment — earlier today, tomorrow morning — and
watches the day/night boundary and Sun position move to where they would be at that time,
then snaps the control back to "now" to return to live.

**Why this priority**: The time control is the foundation the later time-machine and
ambient auto-tour build on, but for Phase 1 it only needs to drive lighting. Valuable, but
the globe is meaningful without it — P3.

**Independent Test**: Move the time control to a specific past and future time and confirm
the terminator/Sun position matches the expected position for that time; activate "now" and
confirm the display returns to live tracking.

**Acceptance Scenarios**:

1. **Given** the globe is live, **When** the user moves the time control to a different
   time, **Then** the lighting updates to that time's Sun position.
2. **Given** the time control is set to a past/future time, **When** the user selects
   "now", **Then** the display resumes tracking real current time.

---

### Edge Cases

- What happens when the base imagery cannot be retrieved (no network or provider error)?
  The app should still present a recognizable globe shape and degrade visibly rather than
  showing a blank or broken screen, and recover when imagery becomes available.
- What happens when the user scrubs the time control rapidly back and forth? Lighting must
  keep up without flicker, stalling, or drift from the selected time.
- What happens on window resize or a different display resolution? The globe must continue
  to fill the viewport without stretching or letterboxing.
- What happens if the app is left running for many hours? Live lighting must stay correct
  with no accumulated time drift.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: System MUST render a photoreal 3D Earth using real surface imagery with
  visible terrain relief.
- **FR-002**: System MUST display an atmospheric halo around the globe.
- **FR-003**: System MUST illuminate the globe with the Sun's real position, showing the
  day/night terminator at the location corresponding to the displayed time.
- **FR-004**: System MUST, by default, track the current real-world time so lighting stays
  live without user interaction.
- **FR-005**: Users MUST be able to rotate, zoom, and tilt the globe using both pointer and
  touch input, with continuous smooth motion.
- **FR-006**: System MUST present a visible time control that shows the displayed time and
  lets the user move to a different time.
- **FR-007**: Users MUST be able to return the time control to live/now from any scrubbed
  time.
- **FR-008**: The globe view MUST fill the available viewport and adapt to window resizing
  and varying display resolutions without distortion.
- **FR-009**: System MUST run and render on the host display by launching the local
  application (no dependency on an external public site being reachable, aside from the
  map-imagery provider used for surface tiles).
- **FR-010**: When base imagery is unavailable, the system MUST degrade visibly to a
  recognizable globe rather than a blank or error screen, and recover automatically when
  imagery returns.
- **FR-011**: The globe MUST be presented against a star/space backdrop on a deep blue-black
  field (not pure black, not a flat gray UI background).
- **FR-012**: Bright/emissive elements and the planet's limb MUST exhibit a soft cinematic
  glow (bloom + atmospheric rim), so the scene reads as crafted rather than a flat render —
  visible even in Phase 1 with no data layers present.
- **FR-013**: All on-screen chrome (the time control and any controls) MUST use the dark
  "command-deck" glass treatment with a single accent hue and a chosen non-default typeface,
  per `docs/DESIGN-LANGUAGE.md`; framework-default styling and the documented "generic AI"
  tells are prohibited.
- **FR-014**: In the absence of interaction, the globe MUST exhibit gentle ambient motion
  (e.g. slow auto-rotation) rather than sitting perfectly static.

### Key Entities *(include if feature involves data)*

- **View State**: The camera's position, orientation, and zoom/altitude over the globe.
  Transient; not persisted in this phase.
- **Time State**: The currently displayed time and whether the display is live (tracking
  now) or scrubbed (pinned to a chosen time). Drives lighting. Transient in this phase.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: On launch, a recognizable photoreal Earth is visible on the target display
  within 10 seconds.
- **SC-002**: At launch, the rendered day/night terminator matches an independent day/night
  reference for the current time within a visibly small margin (no obvious mismatch).
- **SC-003**: During continuous rotation and zoom, motion remains smooth with no perceptible
  stutter on the target display (engineering target ≥60 fps; no sustained drops below ~30 fps).
- **SC-004**: Moving the time control to a specified time visibly relocates the terminator
  to the correct position for that time, and selecting "now" restores live tracking.
- **SC-005**: After a window resize or at common display resolutions, the globe fills the
  screen with no stretching or letterboxing.
- **SC-006**: (Post-gate soak — verified by a long-run check, not part of the blocking gate.)
  Left running unattended for several hours, live lighting remains correct with no visible time
  drift — the clock stays within a small tolerance of wall-clock time.
- **SC-007**: The Phase-1 globe exhibits ALL of: a visible atmospheric halo, glow (bloom) on
  bright elements, a star backdrop on a deep blue-black field, and a single coherent accent
  color — and NONE of the documented "generic AI" tells (per `docs/DESIGN-LANGUAGE.md`
  ban-list) appear. (Objective presence/absence checklist — no subjective rating.)
- **SC-008**: With no interaction, the scene is in gentle motion (not static), and any control
  on screen uses the glass/accent/typeface treatment rather than framework defaults.

## Assumptions

- "Photoreal" means a satellite/aerial imagery basemap with terrain relief and an
  atmospheric halo — not a stylized or cartoon render.
- Phase 1 relies on an external imagery/terrain provider for the base map; fully offline
  basemap imagery is out of scope for this phase (always-on resilience of live data feeds
  is addressed in later phases).
- Single local display, single viewer; no authentication or multi-user concerns in this
  phase.
- Live data layers (events, flights, ships, quakes, weather, fires, satellites) and the
  zoom-out into space are explicitly out of scope for Phase 1 — this phase delivers only
  the lit, interactive, time-aware globe that later phases build on.
- The time control in this phase drives lighting only; replaying historical layer data is a
  later phase.
