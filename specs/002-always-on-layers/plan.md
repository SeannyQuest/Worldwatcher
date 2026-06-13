# Implementation Plan: Always-On Serving + First Live Layers

**Branch**: `002-always-on-layers` | **Date**: 2026-06-13 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `specs/002-always-on-layers/spec.md`

## Summary

Phase 2 turns the Phase-1 globe into a live, always-on monitor by standing up the data backbone and
the first two layers. A standalone **Bun ingester** polls USGS (M2.5+ quakes, ~75 s) and GDELT (top
~300 salient geolocated events, 15 min), normalizes them, and writes hot snapshots + freshness meta to
**Upstash Redis**. The **Next server** exposes `/api/feeds/<source>` reading Redis; client layers poll
those every 45 s and render pulse-ring quakes + emissive accent events onto the existing single scene,
with a glass control panel (toggles + "updated X ago" + stale flag) and an entity detail card. Both
roles run as persistent `systemd --user` units that survive process restart and full reboot — the
always-on guarantee this phase exists to prove. No Neon/Prisma yet (retention is Phase 6).

## Technical Context

**Language/Version**: TypeScript 5.x on Bun 1.3.13 (never npm).

**Primary Dependencies**: existing Next 16 / React 19 / cesium / resium; **new**: `ioredis` (local
Redis client, both processes), `fflate` (unzip GDELT export). No Prisma/Neon this phase.

**Storage**: **Local Redis only** (Docker `orrery-redis`, `127.0.0.1:6379`, `ioredis`, `orrery:`
namespace) — chosen over cloud Upstash for Principle I (research R3). Hot/latest snapshots + per-feed
meta. No persisted history (Phase 6).

**Testing**: Vitest (normalizers: USGS GeoJSON→Earthquake, GDELT TSV→WorldEvent, stale logic) +
Playwright (layers render, toggle hides/shows, freshness indicator present). Always-on (restart/reboot)
verified manually per Principle V.

**Target Platform**: Toto (ARM64) — ingester + server as user services; ARM64 Chromium clients.

**Project Type**: Web app + a long-lived background worker (the ingester).

**Performance Goals**: globe stays smooth (~60fps) with a few hundred quakes + ≤300 events; ingester
idle-light; poll cadences USGS 75 s / GDELT 15 min / client 45 s.

**Constraints**: always-on must not depend on Vercel/cloud-cron or the public internet beyond the two
data sources (Principle I); no silent catches in the ingest loop (Principle III); one scene, WebGL-light
(Principle IV); CT for displayed times (Principle V).

**Scale/Scope**: 2 sources, ~hundreds of entities, single display. ~12–16 new source files + 2 unit files.

## Constitution Check

*GATE: must pass before Phase 0. Re-checked after design (below).*

| Principle | Status | Notes |
|---|---|---|
| I. Always-On Is Sovereign | ✅ **delivers it** | Persistent `orrery-ingester` + `orrery-server` user units, `Restart=always`, linger, `WantedBy=default.target`; poll timers in-process (no cloud cron); survives restart + reboot (SC-005). Only external deps are USGS/GDELT data sources. |
| II. Toto-Native Stack | ✅ pass | Bun + Next 16 + Upstash Redis. Prisma 6 intentionally unused (no history yet) — YAGNI, not deviation. New deps `@upstash/redis`, `fflate` are additive. |
| III. Fail Loud | ✅ pass | Ingester pollers log context+error before any recovery; self-scheduling timers; stale-after-threshold; no silent catch (research R8). Enforced in tasks. |
| IV. One Scene, WebGL-Light | ✅ pass | Layers mount on the existing Phase-1 viewer; capped counts; `PointPrimitiveCollection` fallback ready for swarms. |
| V. Gate, Verify Reality, CT | ✅ pass | Gate = real quakes/events appear + survive restart/reboot; cross-check a quake against the USGS site; displayed times in Central Time. |
| VI. Distinct Visual Craft | ✅ pass | Pulse-ring quakes + emissive accent events + glass control panel + entity card, per DESIGN-LANGUAGE. |

**Result**: PASS — no violations. Complexity Tracking not required.

## Project Structure

### Documentation (this feature)

```text
specs/002-always-on-layers/
├── spec.md · plan.md · research.md · data-model.md · quickstart.md
├── contracts/
│   ├── api-feeds.md          # GET /api/feeds/[source] response contract
│   └── ingester-contract.md  # per-poller behavioral guarantees
└── tasks.md                  # /speckit-tasks (next)
```

### Source Code (repository root)

```text
src/
├── domains/feeds/
│   ├── types.ts                    # Earthquake, WorldEvent, FeedSnapshot, FeedStatus
│   ├── usgs.ts                     # fetch + normalize M2.5+ quakes (GeoJSON → Earthquake[])
│   ├── gdelt.ts                    # lastupdate → unzip (fflate) → TSV → top-N WorldEvent[]
│   └── freshness.ts                # stale-threshold logic (shared client+server)
├── lib/redis.ts                    # @upstash/redis client + orrery: key helpers
├── scripts/ingest/
│   ├── index.ts                    # ingester entrypoint: registers pollers, runs forever
│   └── poller.ts                   # self-scheduling timer + fail-loud wrapper + meta write
├── app/api/feeds/[source]/route.ts # reads Redis snapshot+meta → JSON (no-store)
├── components/globe/
│   ├── layers/QuakeLayer.tsx       # useFeed('quakes') → pulse-ring + magnitude markers
│   ├── layers/EventLayer.tsx       # useFeed('events') → emissive accent markers
│   ├── ControlPanel.tsx            # glass: layer toggles + "updated X ago" + stale flag
│   └── EntityDetailCard.tsx        # glass HUD for the selected quake/event
├── hooks/useFeed.ts                # polls /api/feeds/[source] every 45s
└── lib/time/format.ts              # (extend) relative "X ago" + CT absolute

deploy/systemd/
├── orrery-ingester.service         # Bun ingester, Restart=always, WantedBy=default.target
├── orrery-server.service           # bun run start, same
└── install.sh                      # copies units to ~/.config/systemd/user, enable --now
```

**Structure Decision**: Web app + one background worker. Ingest logic lives in `domains/feeds`
(pure, unit-testable normalizers) shared by the ingester process and reused for types on the client;
the ingester (`scripts/ingest`) and the server (`app/api`) are separate runtimes that meet only at
Redis. Layers extend the existing `GlobeApp`/viewer — no new scene (Principle IV). Folder names match
the build spec so Phase 3+ slot in (`layers/`, more feeds).

## Post-Design Constitution Re-Check

Still PASS. The one architectural choice with weight — two processes instead of one — is *required* by
Principle I (decouple ingest lifetime from serving) and the build spec, not incidental complexity, so
Complexity Tracking stays empty. No Neon keeps the dependency surface minimal.

## Complexity Tracking

No constitution violations — table intentionally empty.
