# Contract: the ingester pollers

`orrery-ingester` runs forever and owns no HTTP. Each source registers one **poller** with these
behavioral guarantees (research R8 / Constitution Principle III).

## Per-poller guarantees

For a poller with cadence `T` (USGS 75 s, GDELT 15 min):

1. **Self-scheduling**: uses `setTimeout` that re-arms only *after* the previous run finishes — a slow
   fetch can never overlap itself or drift into a tight loop.
2. **Fetch → normalize → write**: fetches the source, normalizes via the pure `domains/feeds` function,
   and writes the **whole snapshot** to `orrery:feed:<source>` plus `:meta`
   `{ updatedAt: <now ms>, status: "ok", count }`. Writes are idempotent (full replace).
3. **Fail loud, never silent** (Principle III): any fetch/parse error is **logged with context + the
   error** first; the poller then keeps the last good snapshot, writes `:meta.status` toward
   `"stale"`/`"error"`, and re-schedules. It never throws out of the loop or swallows.
4. **Stale marking**: if no successful fetch within `3 × T`, `:meta.status = "stale"`.
5. **Graceful partial data**: rows/features missing coordinates or key fields are dropped, not fatal.
6. **Startup**: on boot, each poller runs once immediately, then on its cadence.

## Process guarantees

- On uncaught exception / unhandled rejection: log, then exit non-zero so `systemd Restart=always`
  restarts it (no silent zombie). Because writes are whole-snapshot idempotent, a restart mid-cycle is
  safe.
- No dependency on any cloud cron or scheduler — the timers live in this process (Principle I).

## Observable (tests / verification)

- Unit: `usgs.normalize(sampleGeoJSON)` → `Earthquake[]` with correct lat/lon/mag; drops a
  coordinate-less feature. `gdelt.normalize(sampleTSV)` → top-N `WorldEvent[]` sorted by `numArticles`,
  drops `0/0`-geo rows.
- Integration: after one tick, `orrery:feed:quakes` is non-empty and `:meta.status === "ok"`.
- Resilience: kill + restart the unit → it resumes and re-publishes within one cadence
  (`journalctl --user -u orrery-ingester` shows the poll ticks and any errors).
