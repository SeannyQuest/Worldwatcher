# Phase 2 Data Model

No relational database this phase (retention is Phase 6). The "model" is the **normalized shapes**
written to Redis by the ingester and read by the API, plus the Redis key schema.

## Entity: Earthquake (normalized)

| Field | Type | From (USGS) |
|---|---|---|
| id | string | feature `id` |
| lat, lon | number | `geometry.coordinates[1], [0]` |
| depthKm | number | `geometry.coordinates[2]` |
| mag | number | `properties.mag` |
| place | string | `properties.place` |
| time | number (epoch ms) | `properties.time` |
| url | string | `properties.url` |
| sig | number | `properties.sig` (significance, for sizing/sort) |

- **Identity**: USGS `id` (stable). Snapshot replaces wholesale each poll (idempotent).
- **Validation**: drop features missing coordinates or `mag`.

## Entity: WorldEvent (normalized)

| Field | Type | From (GDELT export TSV) |
|---|---|---|
| id | string | `GLOBALEVENTID` |
| lat, lon | number | `ActionGeo_Lat`, `ActionGeo_Long` |
| place | string | `ActionGeo_FullName` |
| eventCode | string | `EventCode` (CAMEO) |
| tone | number | `AvgTone` |
| goldstein | number | `GoldsteinScale` |
| numArticles | number | `NumArticles` (salience → ranking + sizing) |
| time | number (epoch ms) | `DATEADDED` (YYYYMMDDHHMMSS → ms) |
| sourceUrl | string | `SOURCEURL` |

- **Identity**: `GLOBALEVENTID`. **Selection**: valid geo only, sort by `numArticles` desc, take top
  ≤300. Snapshot replaced wholesale each cycle.
- **Validation**: drop rows with `ActionGeo_Lat/Long` empty or `0/0` placeholder.

## Entity: FeedSnapshot (what the API returns)

```jsonc
{ "source": "quakes" | "events",
  "updatedAt": 1781370814123,   // epoch ms of last successful ingest
  "status": "ok" | "stale" | "error",
  "count": 287,
  "data": [ /* Earthquake[] | WorldEvent[] */ ] }
```

## Entity: FeedStatus / Layer (client-side)

| Field | Type | Notes |
|---|---|---|
| source | string | "quakes" / "events" |
| visible | boolean | toggle state (default on) |
| updatedAt | number | from the snapshot meta |
| status | "ok"\|"stale"\|"error" | **client recompute is authoritative** for display: stale if `now-updatedAt > 3×cadence` (catches a dead ingester whose `meta.status` froze at "ok"). Server `meta.status` is advisory only. |

## Redis key schema (Upstash, `orrery:` namespace)

| Key | Value |
|---|---|
| `orrery:feed:quakes` | JSON `Earthquake[]` (the snapshot) |
| `orrery:feed:quakes:meta` | JSON `{ updatedAt, status, count }` |
| `orrery:feed:events` | JSON `WorldEvent[]` |
| `orrery:feed:events:meta` | JSON `{ updatedAt, status, count }` |

- Writes are **whole-snapshot replace** (idempotent; no partial state). Namespaced so it coexists with
  trendlinev9 keys in the shared Upstash instance.

## Out of scope (Phase 6)

- Any persisted/rolling ~24h history, time-series tables, Neon/Prisma schema, time-scrubbing of layers.
