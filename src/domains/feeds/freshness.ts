import type { FeedSource } from "./types";

// Per-source ingest cadence (research R1/R2). Client recompute uses these (I1).
export const CADENCE_MS: Record<FeedSource, number> = {
  quakes: 75_000,
  events: 15 * 60_000,
};

// Authoritative stale check (I1): catches a dead ingester whose meta froze at "ok".
export function isStale(
  updatedAt: number | null,
  cadenceMs: number,
  now: number = Date.now(),
): boolean {
  if (updatedAt == null) return true;
  return now - updatedAt > 3 * cadenceMs;
}

export function agoLabel(updatedAt: number | null, now: number = Date.now()): string {
  if (updatedAt == null) return "no data";
  const s = Math.max(0, Math.round((now - updatedAt) / 1000));
  if (s < 60) return `updated ${s}s ago`;
  const m = Math.round(s / 60);
  if (m < 60) return `updated ${m}m ago`;
  return `updated ${Math.round(m / 60)}h ago`;
}
