# Feature Specification: Always-On Serving + First Live Layers

**Feature Branch**: `002-always-on-layers`

**Created**: 2026-06-13

**Status**: Draft

**Input**: User description: "Phase 2: always-on serving plus first live data layers (USGS earthquakes and GDELT events) with layer toggles"

## Clarifications

### Session 2026-06-13

- **Scope** is deliberately narrow: only **earthquakes** (USGS) and **world events** (GDELT) — both
  free, no API key. Flights, ships, satellites, weather, fires, and the zoom-to-space continuum are
  later phases. This phase exists to prove the **always-on data pipeline end-to-end** with the two
  easiest sources before adding harder feeds.
- **Retention / time-machine is out of scope here.** Phase 2 shows hot/latest data only. Retaining a
  ~24h window and scrubbing live layers across it is Phase 6.
- **Visual language** continues the Phase-1 Photoreal-Hybrid direction: the live layers MUST use the
  glowing OSINT data language (animated pulse rings, emissive accent markers) per
  `docs/DESIGN-LANGUAGE.md` — never static default dots. Sourcing/freshness model:
  `docs/DATA-SOURCES.md`.
- **Q: Which earthquakes to show?** → **A: M2.5+ over the past day** (USGS "2.5_day" feed). Best
  balance of liveness, readable density, and performance — a few hundred quakes refreshing every few
  minutes.
- **Q: Which world events to show?** → **A: Top-salient, capped.** Show the most-covered/notable
  geolocated GDELT events each cycle, capped to a few hundred — readable and meaningful, with no topic
  restriction (not theme-filtered to conflict/etc.).
- **Q: How does the display get new data?** → **A: Client polls the snapshot API** (~30–60s per
  layer). Simple and robust for minute-scale feeds; SSE push is deferred to Phase 3's real-time
  flights/ships. The ingester still runs continuously and writes the hot snapshot; only the
  display→server channel is pull, not push.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Watch the planet shake (Priority: P1)

A viewer sees **real earthquakes** appear on the globe at their true epicenters, each a glowing pulse
sized by magnitude, refreshing on its own as new quakes occur anywhere on Earth — without touching
anything.

**Why this priority**: Earthquakes are the ideal first live layer — a clean, free, frequently-updating,
authoritative source with no key. Getting one real layer flowing end-to-end (ingest → store → serve →
render → refresh) proves the entire always-on backbone. If only this works, Orrery is already a live
planetary monitor. This is the MVP of Phase 2.

**Independent Test**: Open the app; confirm that earthquakes currently listed by an external source
(USGS) appear on Orrery's globe at the right places, sized by magnitude, and that a newly-reported
quake shows up on its own within minutes.

**Acceptance Scenarios**:

1. **Given** the app is open, **When** it loads, **Then** recent real earthquakes appear at their
   epicenters as glowing markers whose size/intensity reflects magnitude.
2. **Given** the app is left open, **When** a new earthquake is reported by the source, **Then** it
   appears on the globe within minutes with no manual reload.
3. **Given** an earthquake marker, **When** the viewer selects it, **Then** its magnitude, place, and
   time (Central Time) are shown.

---

### User Story 2 - See the world's events (Priority: P2)

A viewer sees **real geolocated world events** surface on the globe as emissive accent markers,
refreshing on the source's cadence.

**Why this priority**: A second, different-shaped source (event/news data vs. seismic) proves the
pipeline generalizes beyond one feed and begins delivering the "global monitor" promise. Valuable, but
the planet-shake layer already demonstrates the backbone — hence P2.

**Independent Test**: Confirm that geolocated events from the source appear as markers at plausible
locations and refresh on the expected cadence.

**Acceptance Scenarios**:

1. **Given** the app is open, **When** it loads, **Then** recent geolocated world events appear as
   accent-colored emissive markers at their locations.
2. **Given** the app is left open, **When** the source publishes new events, **Then** they appear on
   the globe within the source's refresh window with no manual reload.

---

### User Story 3 - Control what's shown, and trust it's current (Priority: P3)

A viewer toggles each layer on/off from a glass control panel and can see, per layer, how recently it
last updated — so they trust the display is live, not stale.

**Why this priority**: Control and a freshness signal make the monitor trustworthy and usable, but the
layers deliver value even without toggles. P3.

**Independent Test**: Toggle each layer and confirm it hides/shows immediately; confirm each layer
shows a "last updated" indication that advances as data refreshes, and visibly flags a stalled feed.

**Acceptance Scenarios**:

1. **Given** the control panel, **When** the viewer toggles a layer off, **Then** it disappears from
   the globe immediately; toggling on restores it.
2. **Given** a layer is active, **When** time passes, **Then** its "updated X ago" indication reflects
   the last successful refresh.
3. **Given** a feed stops updating beyond its expected cadence, **When** the viewer looks at its
   indicator, **Then** the layer is visibly flagged as stale rather than silently appearing current.

---

### Edge Cases

- What happens when a data source is unreachable or errors at startup or mid-run? The system must keep
  the rest of the display working, flag that layer as stale, log the failure (never silently), and
  recover automatically when the source returns.
- What happens when the host reboots? Ingest, serving, and the display must all come back on their own
  and show current data, with no human intervention.
- What happens when a source returns an unusually large burst (e.g., an earthquake swarm)? The globe
  must remain responsive (no stutter), rendering the burst without overwhelming the display.
- What happens when an event/quake has incomplete data (missing magnitude, place, or coordinates)? It
  must be handled gracefully (skipped or shown with what's known), never crashing the layer.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: System MUST display real earthquakes from an authoritative live source, positioned at
  their true epicenters on the globe.
- **FR-002**: Earthquake markers MUST encode magnitude (size/intensity) and animate as expanding pulse
  rings per `docs/DESIGN-LANGUAGE.md` — not static dots.
- **FR-003**: System MUST display real geolocated world events from a live source as emissive
  accent-colored markers.
- **FR-004**: Each live layer MUST refresh on its own cadence so new data appears automatically
  (earthquakes within minutes; events within their publishing window).
- **FR-005**: The display MUST update to show newly-ingested data without a manual page reload.
- **FR-006**: The system MUST keep ingesting and serving continuously, NOT depending on any external
  cloud cron, and NOT depending on the public internet beyond the data sources themselves.
- **FR-007**: After a process restart OR a full host reboot, ingest, serving, and the display MUST
  resume automatically and show current data with no manual intervention.
- **FR-008**: When a source goes quiet beyond its expected cadence or errors, the system MUST detect
  and log it (no silent failure), keep other layers working, and recover when the source returns.
- **FR-009**: The system MUST show a per-layer freshness indicator ("updated X ago") and MUST visibly
  flag a layer whose feed has stalled.
- **FR-010**: Users MUST be able to toggle each layer on/off via on-screen controls styled as the dark
  command-deck glass (consistent with Phase 1).
- **FR-011**: Selecting an earthquake or event MUST reveal its key details (e.g., magnitude/place/time
  for quakes; location/summary/time for events), with times shown in Central Time.
- **FR-012**: New live layers MUST render on the existing single Phase-1 globe scene (not a new
  scene), preserving the lighting, atmosphere, bloom, rotation, and time control already in place.

### Key Entities *(include if feature involves data)*

- **Earthquake**: a seismic event — epicenter (lat/lon), magnitude, depth, place name, origin time.
- **World Event**: a geolocated event — location (lat/lon), category/type, short summary/headline,
  time, source.
- **Layer**: a toggleable display group — id, display name, visibility state, last-updated time.
- **Feed Status**: per source — last successful refresh time and a healthy/stale assessment.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: An earthquake currently listed by the external source (USGS) appears on Orrery's globe at
  the correct location within a few minutes of being reported.
- **SC-002**: Earthquakes are visibly distinguishable by magnitude and animate (pulse) — no static
  uniform dots.
- **SC-003**: Real geolocated world events appear as accent markers at plausible locations.
- **SC-004**: New data appears on the display without any manual reload.
- **SC-005**: After restarting the serving + ingest processes, AND after a full host reboot, the
  display returns automatically and shows current data within a few minutes, with feeds resumed —
  verified by actually restarting and rebooting.
- **SC-006**: Every active layer shows how recently it updated; a deliberately stalled feed is flagged
  as stale rather than appearing current.
- **SC-007**: Toggling a layer hides or shows it immediately.
- **SC-008**: The quake and event layers read as the glowing intelligence language (pulses, emissive
  accent markers) consistent with Phase 1; none of the documented "generic AI" tells appear.

## Assumptions

- Sources are **USGS** (earthquakes, the M2.5+ past-day feed) and **GDELT** (events, top-salient
  capped to a few hundred) — both free and **no API key**, matching the "no keys" intent.
- The display gets fresh data by **polling the snapshot API every ~30–60s** per layer; SSE push is a
  Phase-3 concern. A capped event count and quake-tier choice keep marker density readable and the
  globe responsive even during a swarm/burst.
- This phase covers ONLY earthquakes and events. Flights, ships, satellites, weather, fires, and the
  space continuum are later phases.
- ~24h retention and time-scrubbing of live layers is **Phase 6** — out of scope here; Phase 2 shows
  hot/latest data only.
- Toto is the always-on authoritative host; the optional Vercel mirror is a later concern.
- This phase builds directly on the Phase-1 globe (single Cesium scene) and its existing chrome.
