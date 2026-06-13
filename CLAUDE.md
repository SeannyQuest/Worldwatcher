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

**Active feature**: `specs/001-globe-skeleton/` — Phase 1, the cinematic lit photoreal globe.
Read its `plan.md` (+ `research.md` for the Next 16 / Turbopack Cesium-asset gotcha) before
implementing. Stack: TypeScript on **Bun** (never npm), Next.js 16 (App Router, Turbopack),
`cesium` + `resium`, `cpx2` for assets. No DB/Redis until Phase 2.
<!-- SPECKIT END -->
