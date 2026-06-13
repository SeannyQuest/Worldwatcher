# Orrery

An always-on, photoreal **living globe** and on-demand space explorer, hosted authoritatively on
Toto/Dorothy. Ambient by default; interactive on demand. Built spec-first with
[spec-kit](https://github.com/github/spec-kit) — see `specs/` and `.specify/memory/constitution.md`.

> **Phase 1 (current): the cinematic lit globe.** Photoreal Earth (Cesium Ion imagery + terrain),
> real day/night terminator, atmospheric rim + bloom, star backdrop, ambient auto-rotation, and a
> glass time-scrubber. Live data layers and the zoom-to-space continuum are later phases.

## Stack

TypeScript · **Bun** (never npm) · Next.js 16 (App Router, Turbopack) · CesiumJS via **resium** ·
Tailwind v4. No DB/Redis yet (arrives in Phase 2 with live feeds).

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
