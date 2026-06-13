# Orrery Data Sources & Freshness

> How every layer stays current and where each datum comes from. Constitution Principles I
> (always-on) and III (fail loud) govern this. All sources are free-tier.

## Freshness model: two ingestion modes

**1. Streaming (push, sub-second → seconds).** Persistent connections; data arrives as it
changes. Auto-reconnect with backoff (Principle III). Toto only.
- **Ships** — `aisstream.io` websocket (needs `AISSTREAM_KEY`)
- **Flights** — `adsb.fi` / `airplanes.live` ADS-B (community)

**2. Polling (pull, on internal timers at each source's natural cadence).** No Vercel cron —
the always-on instance runs its own timers (Principle I).

| Layer | Source | Key? | Natural cadence | Notes |
|---|---|---|---|---|
| Events / news | GDELT 2.0 GEO/GKG | no | ~15 min | geolocated global events |
| Conflicts (optional upgrade) | ACLED | yes (free) | daily/weekly | what GlobalPulse uses; richer than GDELT for conflict |
| Earthquakes | USGS GeoJSON | no | ~1–5 min | feed updates continuously |
| Fires | NASA FIRMS | yes (`NASA_FIRMS_KEY`) | ~3 hr | tied to satellite overpasses |
| Weather alerts | NWS | no | minutes | US alerts |
| Radar | RainViewer tiles | no | ~10 min | precipitation tiles |
| Outages (optional) | Cloudflare Radar | yes (free) | minutes | internet disruption |
| Satellites / ISS | Celestrak TLE | no | TLE ~daily | **position computed live client-side every frame** |
| Planets / Moon / Sun | astronomy-engine | no | n/a | pure local compute, no network |

## Two classes of "freshness"

1. **Observed data** (events, flights, ships, quakes, fires, weather): freshness = how recently
   the ingester last pulled/received it. Bounded by the cadence column above.
2. **Computed bodies** (satellites, ISS, Moon, Sun, planets): never "stale" — recomputed from
   orbital math (SGP4 / ephemeris) every frame. This is why the time-scrubber moves them freely
   with no stored history. Only the TLE element set refreshes (~daily); the *position* is live.

## Storage split (the freshness backbone)

- **Redis (hot/latest):** the ingester writes the newest normalized snapshot per source the
  instant it arrives. The display reads Redis. Namespaced keys (shared trendlinev9 Upstash).
- **Neon (rolling ~24h history):** positions/events retained for the time-machine scrubber.
  Only observed data is stored; computed bodies are not.
- **SSE push to clients:** streaming feeds (flights/ships) push to the browser over
  `/api/feeds/[source]/stream` so the screen updates without polling.

## Why it actually stays current (not silently stale)

- 24/7 systemd `--user` services with `Restart=always` + linger, not fire-and-forget cron.
- **Stale-feed recovery:** if a feed goes quiet beyond its expected cadence, the ingester
  detects it, logs it (Principle III — no silent catch), and re-establishes the connection.
- **Per-layer freshness readout** surfaced in the UI ("updated 12s ago") so staleness is
  visible to the viewer, not hidden.

## Attribution / limits

- Respect each provider's rate limits and attribution terms (community ADS-B, NASA, USGS,
  GDELT, ACLED, Cloudflare). Free-tier keys live in `.env` (chmod 600, never committed).
- Some sources overlap (GDELT vs ACLED for conflict); pick per layer, don't double-render.
