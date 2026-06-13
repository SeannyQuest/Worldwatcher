# Phase 1 Quickstart & Verification

How to run the Phase-1 globe and prove it meets the gate. Implementation details live in
`tasks.md` (next command) — this is the run/verify guide.

## Prerequisites

- Bun 1.3.13 (`~/.bun/bin/bun`) — never npm (Constitution Principle II).
- A Cesium Ion token in `.env` as `NEXT_PUBLIC_CESIUM_ION_TOKEN` (browser-side; gitignored).
  Copy `.env.example` → `.env`, paste the token, `chmod 600 .env`.

## Setup & run

```bash
cd ~/Projects/orrery
bun install
# predev copies Cesium static assets into public/cesium via cpx2 (research.md R1)
bun run dev          # http://localhost:3000
# production parity — build runs via webpack with minify off (research R10 #5):
bun run build && bun run start
```

If `public/cesium/` is empty, the asset-copy step did not run — re-run `bun run copy:cesium`
(the cpx2 script). Missing assets = Cesium worker/widget 404s and a blank canvas.

## Verification (maps to Success Criteria)

| # | Check | Maps to |
|---|---|---|
| 1 | A recognizable photoreal Earth (imagery + terrain) appears within ~10 s | SC-001, FR-001 |
| 2 | The day/night terminator position matches an external day/night map (e.g. timeanddate.com) for the current time | SC-002, FR-003/004 |
| 3 | Drag/scroll/pinch rotates, zooms, tilts smoothly with no stutter | SC-003, FR-005 |
| 4 | Move the time control to a past/future time → terminator moves correctly; press **NOW** → returns to live | SC-004, FR-006/007 |
| 5 | Resize the window / try a second resolution → globe fills screen, no stretch/letterbox | SC-005, FR-008 |
| 6 | A visible atmospheric halo + glow on bright elements + star backdrop on a blue-black field | SC-007, FR-011/012 |
| 7 | With no input, the globe gently auto-rotates; the time control is glass with the accent + chosen font (not framework default) | SC-008, FR-013/014 |
| 8 | Kill imagery (e.g. block the Ion host in devtools) → recognizable globe remains + an error is logged; restore → recovers | FR-010, Principle III |
| 9 | Leave it running a few hours → lighting still correct, no time drift | SC-006 |

The time readout in the control is shown in **Central Time**; confirm it matches America/Chicago.

## Gate

Phase 1 is done when checks 1–8 pass on the dev machine and the production (`bun run start`)
build renders identically. Always-on (systemd) and live data layers are **not** part of this
gate — they are Phase 2+.
