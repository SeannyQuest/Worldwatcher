import type { Earthquake } from "./types";

// M2.5+ past day (research R1). Cached ~60s upstream → poll ~75s.
const USGS_URL =
  "https://earthquake.usgs.gov/earthquakes/feed/v1.0/summary/2.5_day.geojson";

export async function fetchQuakes(): Promise<Earthquake[]> {
  const res = await fetch(USGS_URL, {
    headers: { "user-agent": "orrery/0.1 (always-on living globe)" },
  });
  if (!res.ok) throw new Error(`USGS HTTP ${res.status}`);
  return normalizeQuakes(await res.json());
}

// Pure — unit-tested. GeoJSON FeatureCollection → Earthquake[]; drops invalid features.
export function normalizeQuakes(geojson: unknown): Earthquake[] {
  const features =
    (geojson as { features?: unknown[] })?.features ?? [];
  if (!Array.isArray(features)) return [];
  const out: Earthquake[] = [];
  for (const f of features as Array<Record<string, any>>) {
    const c = f?.geometry?.coordinates;
    const p = f?.properties;
    if (!Array.isArray(c) || c.length < 2) continue;
    const [lon, lat, depthKm] = c;
    if (typeof lon !== "number" || typeof lat !== "number") continue;
    if (typeof p?.mag !== "number") continue;
    out.push({
      id: String(f.id),
      lat,
      lon,
      depthKm: typeof depthKm === "number" ? depthKm : 0,
      mag: p.mag,
      place: p.place ?? "",
      time: typeof p.time === "number" ? p.time : 0,
      url: p.url ?? "",
      sig: typeof p.sig === "number" ? p.sig : 0,
    });
  }
  return out;
}
