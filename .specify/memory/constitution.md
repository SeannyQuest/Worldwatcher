<!--
SYNC IMPACT REPORT
==================
Version change: 1.1.1 → 1.2.0
Bump rationale: MINOR — Phase 2 replaced the hot store from Upstash (cloud) to a **local Redis**
  on the always-on host (Docker container), to better serve Principle I (the wall display keeps
  serving the last snapshot through an internet outage). Stack pillar changed → amendment, not
  ad-hoc. (1.1.1 standardized the Ion token env + sanctioned Tailwind; 1.1.0 added Principle VI.)
Modified principles: II (Redis: Upstash → local Redis). VI added in 1.1.0.
Added sections: Core Principles VI; references to docs/DESIGN-LANGUAGE.md and docs/DATA-SOURCES.md.
Removed sections: none.
Templates requiring review for alignment:
  ✅ plan-template.md      — Constitution Check now also grades visual-craft compliance
  ✅ spec-template.md      — visual/experience requirements permitted as observable behavior
  ✅ tasks-template.md     — task categories unaffected
New reference docs: docs/DESIGN-LANGUAGE.md (visual identity), docs/DATA-SOURCES.md (sourcing+freshness).
Deferred TODOs: none.
-->

# Orrery Constitution

Orrery is an always-on, glanceable monitor of the living planet and an on-demand 3D
explorer, hosted authoritatively on Toto. These principles are non-negotiable and bind
every spec, plan, task, and line of code.

## Core Principles

### I. Always-On Is Sovereign (NON-NEGOTIABLE)
The always-on path MUST run continuously on Toto and MUST NOT depend on Vercel, any
cloud cron, or the public internet being reachable. Ingest, serve, and display each run
as `systemd --user` units with `Restart=always`, linger enabled, and
`WantedBy=default.target`, and MUST auto-recover after a process crash or a full reboot.
Vercel is an OPTIONAL public mirror that reads the same Redis/Neon; nothing in the
always-on path may break if the mirror is absent. **Rationale:** the product's single
defining property is that the wall display never goes dark.

### II. Toto-Native Stack Discipline
The stack is fixed: Next.js 16, **Bun** (never `npm`), **Prisma 6** (never 7 — url-in-schema
breaks on 7), **local Redis** on the always-on host (Docker container, `127.0.0.1:6379`, via
`ioredis`) as the hot store, TypeScript throughout, with **Tailwind CSS** as the styling utility
layer (the design language in `docs/DESIGN-LANGUAGE.md` — not framework defaults — dictates the
actual look). A dedicated Orrery Neon database arrives in Phase 6 for retention. Builds and
scripts MUST invoke `bun`. Replacing any of these requires a constitution amendment, not an
ad-hoc choice. **Rationale for local (not cloud) Redis:** Principle I — the hot store must not
depend on the public internet, so a network outage degrades gracefully (last snapshot still
served) instead of going dark. **Rationale:** a
known-good stack on this exact box removes a whole class of environment failures.

### III. Fail Loud in Ingesters (NON-NEGOTIABLE)
No silent `try/catch` in any ingester or worker loop. Every caught exception MUST be logged
(context + error) before any recovery or threshold logic. Streaming feeds MUST auto-reconnect
with backoff; pollers MUST run on internal timers with stale-feed recovery. **Rationale:** a
swallowed exception in a 24/7 loop is invisible data loss — this is a standing house rule for
this box, not a preference.

### IV. One Scene, Client-Side Determinism, WebGL-Light
The render path is a single Cesium scene (not separate scenes) driven by one Cesium `Clock`.
Deterministic bodies (satellites, Moon, Sun, planets) MUST be propagated client-side
(SGP4/ephemeris) off the main thread, so the time scrubber moves them with no stored history.
Large collections MUST render as primitive collections with LOD/culling, never per-entity.
The app MUST stay WebGL-light: no heavy GPU compute on Toto. **Rationale:** correctness of the
seamless zoom continuum and performance both depend on one scene; heavy GPU jobs OOM-kill
processes and reboot this box.

### V. Gate Every Phase, Verify Against Reality
Each build phase MUST pass its stated gate before the next begins. Live layers MUST be
cross-checked against external reality (a real USGS quake, the ISS where an external tracker
says it is, real flights overhead) — not merely "renders without error." Status reported to
the user MUST be in Central Time (America/Chicago); stored timestamps stay UTC. **Rationale:**
gates stop a wrong assumption from compounding across seven phases; reality-checks are the only
proof a live monitor is actually live.

### VI. Distinct Visual Craft (NON-NEGOTIABLE)
Orrery MUST look deliberately designed, not generically generated. Every surface MUST follow
`docs/DESIGN-LANGUAGE.md`: a photoreal Earth stage, the glowing intelligence-layer data
language (animated arcs and pulse rings, emissive markers — never static default dots),
cinematic post-processing (bloom + atmospheric rim), a tight palette built on a single accent
hue against deep blue-black, and a chosen non-default typeface. The "generic AI" tells are
banned: default framework greys, purple gradients, rainbow data colors, default fonts, emoji
icons, evenly-spaced card grids, and motionless layers. Live events MUST animate. **Rationale:**
the user's strongest stated requirement is that Orrery be visually striking and unlike the
sea of look-alike AI builds; this is a primary acceptance criterion, not polish deferred to
the end.

## Technology & Operations Constraints

- **Secrets:** `.env` is chmod 600 and never committed; `.gitignore` excludes it. The Cesium
  Ion token is browser-side but still never committed; because it is consumed in the browser it
  MUST carry Next's `NEXT_PUBLIC_` prefix. Required env: `NEXT_PUBLIC_CESIUM_ION_TOKEN`,
  `REDIS_URL` (local, e.g. `redis://127.0.0.1:6379`), and later `NASA_FIRMS_KEY`, `AISSTREAM_KEY`,
  `DATABASE_URL` + `DATABASE_URL_UNPOOLED` (Phase 6 retention).
- **Data sources:** free tier only — GDELT, adsb.fi/airplanes.live, aisstream.io, USGS, NWS +
  RainViewer, NASA FIRMS, Celestrak, astronomy-engine. Respect each provider's rate limits.
- **Persistence split:** Redis holds hot/latest snapshots; Neon holds a rolling ~24h history
  for the time-machine. Deterministic bodies are NOT stored — they are recomputed client-side.
- **Long work:** any task expected to exceed ~2 minutes runs as a transient
  `systemd-run --user` unit, never inline in a session.

## Development Workflow & Quality Gates

- Work proceeds one build phase at a time; a phase's gate is a hard stop, reviewed before
  the next phase's spec is written.
- Each feature is specified, planned, and broken into tasks before implementation
  (spec-driven development); the constitution is checked at plan time.
- Verification is behavioral: run `bun dev` / `bun run start` and the always-on units, then
  confirm against reality and survive a restart + reboot, before a phase is called done.

## Governance

This constitution supersedes ad-hoc practice. Any change to a locked decision (stack, hosting
model, the always-on guarantee) is an amendment: update this file, bump the version, and note
the rationale in the Sync Impact Report. Versioning is semantic — MAJOR for removing/redefining
a principle, MINOR for adding one or materially expanding guidance, PATCH for clarifications.
Every plan MUST pass its Constitution Check; unjustified complexity or stack deviation is
grounds to reject the plan.

**Version**: 1.2.0 | **Ratified**: 2026-06-13 | **Last Amended**: 2026-06-13
