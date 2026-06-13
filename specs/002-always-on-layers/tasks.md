---
description: "Task list for 002-always-on-layers"
---

# Tasks: Always-On Serving + First Live Layers

**Input**: Design documents from `specs/002-always-on-layers/`
**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/
**Constitution**: `.specify/memory/constitution.md` v1.1.1 · **Design**: `docs/DESIGN-LANGUAGE.md`, `docs/DATA-SOURCES.md`

**Tests**: Vitest for the pure normalizers + stale logic; Playwright for the layers/panel. Always-on
(restart/reboot) is verified manually (Principle V).

## Format: `[ID] [P?] [Story] Description`

- **[P]** = parallelizable (different files, no incomplete-task dependency)
- **[US#]** = user story this task serves (story phases only)

---

## Phase 1: Setup

- [x] T001 Add deps via `bun add`: `@upstash/redis`, `fflate`; set `UPSTASH_REDIS_REST_URL`/`_TOKEN` in `.env` (reuse trendlinev9 instance), `chmod 600 .env`
- [x] T002 [P] `src/lib/redis.ts`: `@upstash/redis` client + `orrery:` key helpers (`feedKey(source)`, `metaKey(source)`) + `assertRedisEnv()` that **fails loud** if `UPSTASH_*` are unset (U1)
- [x] T003 [P] `src/domains/feeds/types.ts`: `Earthquake`, `WorldEvent`, `FeedSnapshot`, `FeedStatus`, `FeedSource` per data-model.md

---

## Phase 2: Foundational (Always-On Backbone) — BLOCKS all stories

**⚠️ CRITICAL**: ingest → Redis → API must work before any layer can render.

- [x] T004 `src/domains/feeds/usgs.ts`: `fetchQuakes()` + pure `normalizeQuakes(geojson) -> Earthquake[]` (USGS 2.5_day feed; `[lon,lat,depth]`, epoch-ms `time`; drop coordinate/mag-less features) — research R1
- [x] T005 `src/domains/feeds/gdelt.ts`: `fetchEvents()` (lastupdate.txt → download `.export.CSV.zip` → unzip via `fflate`) + pure `normalizeEvents(tsv) -> WorldEvent[]` (valid geo only, sort by `numArticles` desc, top ≤300; drop `0/0`); **empty/short export → `[]`, never throws** (R1) — research R2
- [x] T006 [P] `src/domains/feeds/freshness.ts`: `isStale(updatedAt, cadenceMs, now)` (stale if `now-updatedAt > 3×cadence`) + `agoLabel(updatedAt, now)` ("updated Xs ago") — **client-authoritative** (I1)
- [x] T007 `src/scripts/ingest/poller.ts`: self-scheduling fail-loud poller — `runPoller({source, cadenceMs, fetchFn})`; on success writes snapshot + `:meta {updatedAt, status:'ok', count}`; on error **logs context+error first**, keeps last snapshot, re-schedules; never overlaps (setTimeout, not setInterval) — ingester-contract §1–4
- [x] T008 `src/scripts/ingest/index.ts`: entrypoint — `assertRedisEnv()`, register quakes (75 s) + events (15 min) pollers, run once immediately then on cadence; process-level handlers log + exit non-zero on uncaught (let systemd restart) — Principle III
- [x] T009 `src/app/api/feeds/[source]/route.ts`: read `orrery:feed:<source>` + `:meta` → `{source,updatedAt,status,count,data}` (`no-store`; unknown source 404; missing data 200 + `data:[]`,`status:'error'`) — contracts/api-feeds.md
- [x] T010 [P] Vitest `tests/unit/feeds.test.ts`: `normalizeQuakes` (sample GeoJSON, drops bad feature), `normalizeEvents` (sample TSV → top-N sorted, **empty string → []** R1), `freshness.isStale`/`agoLabel`
- [x] T011 Verify backbone: run `bun run src/scripts/ingest/index.ts` once → `orrery:feed:quakes` non-empty + `:meta.status==='ok'`; `GET /api/feeds/quakes` returns `count>0`

**Checkpoint**: real data flows ingest → Redis → API.

---

## Phase 3: User Story 1 — Watch the planet shake (Priority: P1) 🎯 MVP

**Goal**: Real earthquakes pulse on the globe, sized by magnitude, refreshing on their own.

**Independent Test**: Open the app; quakes from the USGS feed appear at correct epicenters, pulse, and a new one shows up within minutes — no reload.

- [x] T012 [US1] `src/hooks/useFeed.ts`: `useFeed(source, intervalMs)` polls `/api/feeds/<source>`, returns `{data, updatedAt, status}`; per-source interval (quakes 45 s) — A1
- [x] T013 [US1] `src/components/globe/layers/QuakeLayer.tsx`: `useFeed('quakes',45_000)` → for each quake an emissive point sized by `mag` + an **expanding pulse ring** (`CallbackProperty` radius/alpha loop), color ramp cool→hot by magnitude; renders on the viewer passed from `GlobeApp` (FR-002, research R6)
- [x] T014 [US1] Mount `QuakeLayer` in `GlobeApp` (pass the live `viewer`); confirm it renders on the **existing** Phase-1 scene without disturbing lighting/rotation/time control (FR-012)
- [x] T015 [US1] Make quake markers selectable (set `viewer.selectedEntity` with the quake's data) so US3's detail card can read it

**Checkpoint**: live pulsing quakes, auto-refresh — **MVP**.

---

## Phase 4: User Story 2 — See the world's events (Priority: P2)

**Goal**: Top-salient GDELT events appear as emissive accent markers.

**Independent Test**: Geolocated events appear at plausible places as accent markers and refresh on cadence.

- [ ] T016 [US2] `src/components/globe/layers/EventLayer.tsx`: `useFeed('events',120_000)` → emissive **accent `#3FE0D0`** markers sized by `numArticles` (salience), capped 300; on the existing viewer (FR-003, research R6)
- [ ] T017 [US2] Mount `EventLayer` in `GlobeApp`; make events selectable like quakes

**Checkpoint**: quakes + events both live on the globe.

---

## Phase 5: User Story 3 — Control & trust it's current (Priority: P3)

**Goal**: Toggle layers; per-layer freshness + stale flag; entity detail on select.

**Independent Test**: Toggling hides/shows immediately; each layer shows "updated X ago" and flags stale when the ingester stops; selecting a marker shows its details.

- [ ] T018 [P] [US3] `src/components/globe/ControlPanel.tsx`: glass panel — per-layer toggle + "updated X ago" + **stale** flag computed client-side via `freshness.ts` (I1 — authoritative); accent/glass/mono per DESIGN-LANGUAGE (FR-009/010)
- [ ] T019 [US3] Wire visibility: `ControlPanel` toggles drive `QuakeLayer`/`EventLayer` show/hide immediately (FR-010, SC-007)
- [ ] T020 [P] [US3] `src/components/globe/EntityDetailCard.tsx`: glass HUD bound to `viewer.selectedEntity` — quake (mag/place/time) or event (place/summary/time), times in **Central Time** (FR-011); extend `src/lib/time/format.ts` with `agoLabel`/CT absolute as needed
- [ ] T021 [US3] Mount `ControlPanel` + `EntityDetailCard` in `GlobeApp`

**Checkpoint**: all three stories independently functional.

---

## Phase 6: Polish & the Always-On Units (the gate)

- [ ] T022 [P] `deploy/systemd/orrery-server.service`: `bun run start`, `Restart=always`, `EnvironmentFile=%h/Projects/orrery/.env`, `WorkingDirectory`, `WantedBy=default.target` (U1)
- [ ] T023 [P] `deploy/systemd/orrery-ingester.service`: `bun run src/scripts/ingest/index.ts`, same hardening (Restart=always, EnvironmentFile, WantedBy=default.target)
- [ ] T024 `deploy/systemd/install.sh`: copy units → `~/.config/systemd/user/`, `daemon-reload`, `enable --now` both; print status
- [ ] T025 [P] Playwright `tests/e2e/layers.spec.ts`: quake + event markers present, toggle hides/shows a layer, freshness indicator rendered, entity card appears on select
- [ ] T026 Run `quickstart.md` checks 1–8; cross-check one quake against the USGS site (SC-001–004, 006–008)
- [ ] T027 **Always-on gate (SC-005)**: `systemctl --user restart orrery-ingester orrery-server` → recovers; then full `reboot` → both units come back enabled and data resumes within minutes (`journalctl --user -u orrery-ingester` shows pollers ticking)
- [ ] T028 [P] Update `README.md` (+ `.env` note): how to run the ingester + the two units; Phase-2 verification

---

## Dependencies & Execution Order

- **Setup (P1)** → **Foundational backbone (P2)** blocks everything → **US1 → US2 → US3** → **Polish/units (P6)**.
- T013 needs T012 + T009. T016 needs T012. T018/T020 need T006 + the layers. T022–T024 need T008 + a working `bun run start`. T027 needs the units installed.
- Within a story: hook/normalizer before the component that uses it; styling after behavior.

### Parallel opportunities
- Setup: T002, T003 in parallel after T001.
- Foundational: T006 ∥ T004/T005; T010 once normalizers exist.
- US3: T018 ∥ T020. Polish: T022 ∥ T023 ∥ T025 ∥ T028.

---

## Implementation Strategy

- **MVP = Phase 1 + 2 + 3 (US1).** Run the ingester via `bun run` + the dev server; validate live quakes against reality before US2/US3.
- Then US2 (events) → US3 (control/freshness/detail) → install the systemd units and pass the **restart + reboot** gate (the always-on promise).
- Commit after each task or logical group.

## Notes
- `[P]` = different files, no incomplete dependency. `[US#]` = traceability to spec stories.
- No Neon/Prisma this phase (research R3) — retention is Phase 6.
- Fail-loud everywhere in the ingester (Principle III); client recompute is authoritative for stale (I1).
