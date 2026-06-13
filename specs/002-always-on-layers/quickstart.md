# Phase 2 Quickstart & Verification

How to run the always-on backbone + layers and prove the gate. Implementation details in `tasks.md`.

## Prerequisites

- Phase 1 running. Bun 1.3.13.
- Add to `.env` (reuse the trendlinev9 Upstash instance): `UPSTASH_REDIS_REST_URL`,
  `UPSTASH_REDIS_REST_TOKEN`. No keys needed for USGS/GDELT. `chmod 600 .env`.

## Run (dev)

```bash
bun install                              # adds @upstash/redis, fflate
# terminal A — the ingester (writes Redis)
bun run src/scripts/ingest/index.ts      # logs: "poll quakes ok (287)", "poll events ok (300)"
# terminal B — the server
bun run dev                              # http://localhost:3000
```

## Run (always-on, the real target)

```bash
bash deploy/systemd/install.sh           # installs + enables --now both user units
systemctl --user status orrery-ingester orrery-server
journalctl --user -u orrery-ingester -f  # watch poll ticks + any errors
```

## Verification (maps to Success Criteria)

| # | Check | Maps to |
|---|---|---|
| 1 | Real earthquakes appear at correct epicenters within minutes; cross-check one against the USGS site | SC-001, FR-001 |
| 2 | Quakes differ by magnitude and **pulse** (expanding ring) — not static dots | SC-002, FR-002 |
| 3 | Real geolocated world events appear as accent-colored emissive markers | SC-003, FR-003 |
| 4 | Leave it open → new quakes/events appear with **no manual reload** | SC-004, FR-004/005 |
| 5 | Control panel toggles each layer off/on immediately | SC-007, FR-010 |
| 6 | Each layer shows "updated X ago"; stop the ingester → layer flags **stale** (not silently current) | SC-006, FR-009 |
| 7 | Select a quake/event → glass card shows magnitude/place/time (Central Time) | FR-011 |
| 8 | The layers read as glowing OSINT markers consistent with Phase 1 (no generic-AI tells) | SC-008, FR-002/003 |

## The always-on gate (SC-005 — the headline)

```bash
# restart both services — display recovers and data resumes:
systemctl --user restart orrery-ingester orrery-server
# full reboot test:
sudo reboot           # after boot, with linger on, both units come back enabled
```

**Phase 2 is done when** checks 1–8 pass AND, after `restart` and after a full `reboot`, the ingester
+ server come back automatically (no manual start) and current data re-appears within a few minutes —
`journalctl --user -u orrery-ingester` shows pollers ticking again.
