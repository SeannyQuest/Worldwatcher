# Orrery

An always-on, photoreal **living globe** and on-demand space explorer, hosted authoritatively on
Toto/Dorothy. Ambient by default; interactive on demand. Built spec-first with
[spec-kit](https://github.com/github/spec-kit) — see `specs/` and `.specify/memory/constitution.md`.

> **Phase 1 — done:** cinematic lit globe (Ion imagery + terrain, day/night terminator, bloom,
> stars, ambient rotation, glass time-scrubber).
> **Phase 2 (current) — done:** always-on serving + first live layers — **USGS earthquakes**
> (pulse rings sized by magnitude) and **GDELT world events** (emissive accent markers), a glass
> layer panel with per-layer "updated X ago" + stale flagging, and an entity detail card. Runs as
> two always-on `systemd --user` services that survive restart + reboot. Flights/ships/satellites
> and the zoom-to-space continuum are later phases.

## Stack

TypeScript · **Bun** (never npm) · Next.js 16 (App Router; dev Turbopack, prod webpack) · CesiumJS
via **resium** · Tailwind v4 · **local Redis** (Docker `orrery-redis`, via `ioredis`) as the live-feed
hot store · `fflate` (GDELT unzip). No Neon/Prisma yet (retention is Phase 6).

## Live data backbone (Phase 2)

A standalone **Bun ingester** polls USGS (M2.5+/day, ~75 s) and GDELT (top-300 salient events,
15 min) and writes hot snapshots to local Redis; the Next server serves `/api/feeds/[source]`; the
client polls every 45–120 s. Local Redis (not cloud) so the wall display keeps serving the last
snapshot through an internet outage (Principle I).

```bash
# one-time: local Redis (Docker, no sudo) — or let install.sh do it
docker run -d --name orrery-redis --restart unless-stopped -p 127.0.0.1:6379:6379 \
  -v orrery-redis-data:/data redis:7-alpine redis-server --appendonly yes

# dev: ingester + server separately
bun run src/scripts/ingest/index.ts      # writes Redis; logs "poll quakes ok (N)"
bun run dev

# always-on (the real target): install + enable both user services
bash deploy/systemd/install.sh           # builds, installs orrery-ingester + orrery-server, enable --now
journalctl --user -u orrery-ingester -f  # watch poll ticks
```

## Run

```bash
cp .env.example .env          # paste NEXT_PUBLIC_CESIUM_ION_TOKEN, then: chmod 600 .env
bun install
bun run dev                   # http://localhost:3000  (predev copies Cesium assets via cpx2)

# production parity
bun run build && bun run start
```

Reachable on the tailnet at `http://dorothy:3000` (hosts allow-listed in `next.config.ts`).

### As an always-on user service (Toto)

```bash
systemd-run --user --unit=orrery-dev \
  --working-directory=$PWD \
  --setenv=PATH=$HOME/.bun/bin:/usr/bin:/bin \
  $HOME/.bun/bin/bun run dev
# stop:  systemctl --user stop orrery-dev
# logs:  journalctl --user -u orrery-dev
```

## Verify

```bash
bun run test        # vitest unit tests (Central Time, live/scrubbed)
bun run test:e2e    # playwright smoke test (server must be running)
node scripts/probe-rotation.mjs        # confirms ambient rotation moves the camera
node scripts/probe-timecontrol.mjs     # confirms scrub -> clock, NOW -> live
```

See `specs/001-globe-skeleton/quickstart.md` for the full visual verification checklist.

## Key docs

- `.specify/memory/constitution.md` — binding principles (always-on, Bun/Next/Prisma, fail-loud,
  one scene, gate+verify, **distinct visual craft**)
- `docs/DESIGN-LANGUAGE.md` — Photoreal-Hybrid visual identity (locked palette/fonts, motion, bloom)
- `docs/DATA-SOURCES.md` — sourcing + freshness architecture for the live layers (Phase 2+)
