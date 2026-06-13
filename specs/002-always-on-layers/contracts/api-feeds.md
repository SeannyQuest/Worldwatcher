# Contract: `GET /api/feeds/[source]`

The only HTTP surface this phase adds. The display reads it; the ingester never serves.

## Request

```
GET /api/feeds/quakes
GET /api/feeds/events
```

- `source` ∈ { `quakes`, `events` }. Any other value → **404**.

## Response (200)

```jsonc
{
  "source": "quakes",
  "updatedAt": 1781370814123,        // epoch ms of last successful ingest (null if never)
  "status": "ok" | "stale" | "error",
  "count": 287,
  "data": [ /* Earthquake[] or WorldEvent[] — see data-model.md */ ]
}
```

- Read straight from Redis (`orrery:feed:<source>` + `:meta`); the route does **no** upstream fetching.
- `Cache-Control: no-store` (always-fresh; the client polls every 45 s).
- If the snapshot key is missing (ingester hasn't run yet): `200` with `data: []`,
  `updatedAt: null`, `status: "error"` — never a 500 for "no data yet".
- Times in the payload stay epoch ms (UTC); the client renders Central Time.

## Guarantees

1. Pure read — no side effects, no upstream calls, fast (single Redis round-trip).
2. Shape is stable regardless of `status`; `data` is always an array.
3. Unknown `source` → 404; known source with no data → 200 + empty.

## Observable (tests)

- `GET /api/feeds/quakes` after an ingest → `status:"ok"`, `count>0`, `data[0]` has `mag`,`lat`,`lon`.
- `GET /api/feeds/nope` → 404.
- With Redis empty → 200, `data:[]`, `status:"error"` (not a crash).

## Out of scope (Phase 3)

- `GET /api/feeds/[source]/stream` (SSE) — deferred to real-time flights/ships.
