<!-- SPECKIT START -->
# Orrery — agent context

**Always-on photoreal globe + space explorer, hosted on Toto/Dorothy.** Spec-driven (spec-kit).

- **Constitution** (binding): `.specify/memory/constitution.md` — esp. Principle I (always-on,
  not Vercel), II (Bun/Next 16/Prisma 6), III (fail loud), IV (one Cesium scene, WebGL-light),
  V (gate + verify reality + Central Time), VI (distinct visual craft).
- **Visual identity** (binding): `docs/DESIGN-LANGUAGE.md` — Photoreal Hybrid; bloom + atmosphere,
  glass "command-deck" UI, cyan-teal accent, Space Grotesk + JetBrains Mono, the "generic AI"
  ban-list. Live data uses the OSINT glow language (arcs, pulse rings, emissive markers).
- **Data sourcing + freshness**: `docs/DATA-SOURCES.md`.

**Phase 1** (`specs/001-globe-skeleton/`) — DONE: cinematic lit photoreal globe + glass time
control. Prod builds via `next build --webpack` (minify off — Cesium inlined-WASM octal bug, research R10).

**Active feature**: `specs/002-always-on-layers/` — Phase 2, always-on serving + first live layers
(USGS quakes, GDELT events). Read its `plan.md` + `research.md`. Architecture: a standalone **Bun
ingester** (`src/scripts/ingest`) polls USGS (75 s) + GDELT Events export (15 min, unzip via `fflate`),
writes hot snapshots to **Upstash Redis** (`orrery:` namespace, reuse trendlinev9 instance); the Next
server serves `/api/feeds/[source]`; client layers poll every 45 s and render pulse-ring quakes +
emissive accent events on the existing scene. Two persistent `systemd --user` units
(`orrery-ingester` + `orrery-server`) — survive restart + reboot. **No Neon/Prisma yet** (retention is
Phase 6). New deps: `@upstash/redis`, `fflate`.
<!-- SPECKIT END -->
