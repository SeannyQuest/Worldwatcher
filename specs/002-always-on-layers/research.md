# Phase 0 Research: Always-On Serving + First Live Layers

Resolves the technical unknowns for Phase 2. Format: Decision / Rationale / Alternatives.

## R1. USGS earthquakes feed

**Decision**: Poll `https://earthquake.usgs.gov/earthquakes/feed/v1.0/summary/2.5_day.geojson`
every **75 s**. It's a GeoJSON `FeatureCollection`; per feature: `geometry.coordinates =
[lon, lat, depthKm]`, `properties.{mag, place, time, updated, url, sig, magType, status, tsunami}`.
`time`/`updated` are **epoch milliseconds** (not seconds, not ISO).

**Rationale**: Matches the clarified scope (M2.5+, past day). USGS caches the hour/day/week summary
feeds for **60 s**, so ~75 s polling always gets fresh data without hammering. No API key. A few
hundred quakes — within the marker budget.

**Alternatives**: FDSN `query` API (more flexible, heavier, rate-limited) — unnecessary; the static
summary feed is purpose-built for exactly this.

## R2. GDELT world events feed

**Decision**: Use the **GDELT 2.0 Events export**, not the GEO/DOC APIs. Every 15 min:
1. GET `http://data.gdeltproject.org/gdeltv2/lastupdate.txt` → last line group points at the latest
   `*.export.CSV.zip`.
2. Download + unzip (with **`fflate`**) → tab-separated rows (~61 columns, no header).
3. Keep rows with a valid `ActionGeo_Lat`/`ActionGeo_Long`; sort by `NumArticles` desc; take the
   **top ~300**. Fields used: `GLOBALEVENTID`, `EventCode`, `GoldsteinScale`, `NumMentions`,
   `NumArticles`, `AvgTone`, `ActionGeo_FullName/Lat/Long`, `DATEADDED`, `SOURCEURL`.

**Rationale**: The clarified scope is "top-salient, **no topic restriction**." GDELT's GEO 2.0 and
DOC 2.0 APIs are **keyword-driven** — they require a query and can't return "everything," so they
can't satisfy "no topic restriction." The raw Events export is the only keyless source that yields
all geolocated events, from which we pick the most-covered. 15-min cadence, no key.

**Alternatives**: GEO 2.0 API (keyword, GeoJSON — clean but topic-bound; revisit for *themed* layers
later) · BigQuery GDELT (needs GCP creds) — rejected, not keyless.

## R3. Hot store — local Redis only (no Neon this phase)

**Decision** *(amended 2026-06-13 — was Upstash)*: Use a **local Redis** on the always-on host — a
Docker container `orrery-redis` (`redis:7-alpine`, `--appendonly yes`, named volume,
`--restart unless-stopped`, bound to `127.0.0.1:6379`) — reached via **`ioredis`** (`REDIS_URL`).
Keys: `orrery:feed:<source>` (JSON snapshot) + `orrery:feed:<source>:meta` (`{updatedAt,status,count}`).
**No Neon/Prisma in Phase 2** — no persisted history; the ~24h retention + time-machine is Phase 6.

**Rationale**: **Principle I** — the always-on hot store must not depend on the public internet.
Upstash (cloud) would go dark in a network outage; a local Redis keeps serving the last snapshot
(graceful degradation), which is the whole point of the wall display. Docker needs no sudo (user is
in the `docker` group) and the daemon restarts the container on boot. `ioredis` is a small,
swap-in-one-file client (`src/lib/redis.ts`); no creds needed for a localhost-only bind.

**Alternatives**: Upstash cloud REST (`@upstash/redis`) — rejected: adds an internet dependency to
the always-on store + needs creds not present on the box. The optional **Vercel mirror** (later) will
need its *own* Redis (it can't reach Toto's localhost) — a Phase-7 concern, not now. Neon now —
rejected (no Phase-2 history requirement).

## R4. Two-process always-on topology (the backbone)

**Decision**: Two long-lived `systemd --user` units (persistent unit files in `deploy/systemd/`,
`enable`d, `Restart=always`, linger already on, `WantedBy=default.target`):
- **`orrery-ingester`** — a Bun process (`src/scripts/ingest/index.ts`) running per-source pollers on
  timers; writes snapshots + meta to Redis. Owns NO HTTP.
- **`orrery-server`** — the Next production server (`bun run start`); reads Redis via `/api/feeds`.
The Phase-1 transient `orrery-dev`/`orrery-prod` units become this pair (server) plus the new ingester.

**Rationale**: Constitution Principle I — always-on must survive process restart AND full reboot with
no cloud cron. Persistent enabled user units with linger do exactly that. Separating ingest from serve
means a server redeploy doesn't interrupt ingestion and vice-versa, and prefigures the Phase-5 kiosk
unit. This is the phase that *is* the always-on guarantee (SC-005).

**Env loading (U1):** both units MUST get the Redis creds. Set `EnvironmentFile=%h/Projects/orrery/.env`
in each unit (explicit — do not rely on Bun auto-loading `.env`, which is cwd-dependent and surprising
under systemd). A boot-time check should fail loud if `UPSTASH_REDIS_REST_URL`/`_TOKEN` are missing,
rather than silently reading an empty store.

**Alternatives**: run ingestion inside the Next server (Next instrumentation/background task) —
rejected: couples ingest lifetime to the web server, and Next isn't built for long-lived timers; the
build spec explicitly calls for separate ingester + server roles.

## R5. Client update mechanism — polling

**Decision**: Each layer polls `GET /api/feeds/<source>` on a **per-source interval** (a small
`useFeed(source, intervalMs)` hook): **quakes 45 s**, **events 120 s** — matched to each feed's real
cadence (USGS ~75 s, GDELT 15 min) so events aren't re-fetched ~20× per change. The route returns
`{ source, updatedAt, status, count, data }` read from Redis, with `Cache-Control: no-store`.

**Rationale**: Clarified decision — feeds change every 1–15 min, so 45 s polling is "live enough" and
far simpler than SSE. SSE push is **deferred to Phase 3** (real-time flights/ships), where sub-minute
updates actually matter. The ingester→Redis write is continuous regardless; only display→server is pull.

**Alternatives**: SSE now (`/api/feeds/<source>/stream`) — deferred; over-engineered for minute-scale
data.

## R6. Rendering the layers on the existing scene (Principle IV, VI)

**Decision**: Add `QuakeLayer` and `EventLayer` client components that consume `useFeed` and render
onto the **existing Phase-1 viewer** (passed down from `GlobeApp`):
- **Quakes**: an emissive point sized by magnitude **+ an expanding pulse ring** (Cesium entity
  `ellipse`/`PointGraphics` with a `CallbackProperty`-driven radius/alpha that loops). Color ramps
  cool→hot by magnitude.
- **Events**: emissive **accent-colored** points (`#3FE0D0`) sized by salience.
- Both capped (quakes ≈ feed size; events ≤ 300) and rendered so the globe stays responsive
  (WebGL-light, Principle IV). Selecting a marker sets `viewer.selectedEntity` → the glass
  `EntityDetailCard`.

**Rationale**: Reuses the single scene (Principle IV); pulse rings + emissive markers are the OSINT
glow language (Principle VI / DESIGN-LANGUAGE). Entity-level is fine at these counts; if a swarm
pushes counts up, switch quakes to a `PointPrimitiveCollection` (noted for tasks).

**Alternatives**: per-frame primitive collections from the start — premature; entities are simpler and
sufficient at Phase-2 counts.

## R7. Freshness + stale detection (FR-009, SC-006)

**Decision**: The **client recompute is the display source of truth**: a layer is shown **stale** when
`now - meta.updatedAt > 3 ×` that source's cadence (quakes >~4 min, events >~45 min). The ingester's
`meta.status` is **advisory only** (a hint about the *last* poll). The client shows "updated Xs ago"
(relative) per layer; absolute times shown to the user are Central Time (Principle V); relative "ago"
is tz-agnostic.

**Rationale**: There are two possible stale signals and they must not contradict. The decisive case is
when the **ingester process dies entirely** — it then can't update its own `meta.status`, which would
freeze at `"ok"` and make a dead feed *look live forever* (exactly what FR-009 forbids). Only a client
recompute from `updatedAt` catches that, so the client recompute wins; `meta.status` is a secondary
hint. This keeps staleness visible rather than silent (pairs with Principle III on the ingest side).

## R8. Fail-loud ingester loop (Principle III)

**Decision**: Every poller wraps its fetch/parse in try/catch that **logs context + error first**,
keeps the last good snapshot, and marks the feed stale after the threshold; it never throws out of the
loop or swallows silently. Timers use a self-scheduling `setTimeout` (not `setInterval`) so a slow
fetch can't overlap itself. On unhandled rejection/uncaught, log and let systemd `Restart=always`
recover (with stale-job-safe idempotent writes).

**Rationale**: Standing house rule (`feedback_swallowed_catches`) + Constitution Principle III. A 24/7
loop that swallows errors is invisible data loss.

## Open risks carried into tasks

- GDELT export occasionally lags or returns an empty/short file — handle as a stale cycle (log, keep
  last), don't crash. **A task MUST explicitly test the empty/short-export path** (`gdelt.normalize("")`
  → `[]`, poller keeps last snapshot + logs, no throw).
- Cesium entity count during an earthquake swarm — monitor; have the `PointPrimitiveCollection`
  fallback ready if perf dips (Principle IV).
- Upstash REST rate/size: snapshots are small JSON (≤ a few hundred KB) — well within limits.
