import { unzipSync, strFromU8 } from "fflate";
import type { WorldEvent } from "./types";

// GDELT 2.0 Events export, no key (research R2). 15-min cadence.
const LASTUPDATE = "http://data.gdeltproject.org/gdeltv2/lastupdate.txt";
const MAX_EVENTS = 300;

// GDELT 2.0 Events column indices (0-based, 61 cols).
const COL = {
  id: 0,
  eventCode: 26,
  goldstein: 30,
  numArticles: 33,
  avgTone: 34,
  actionFullName: 52,
  actionLat: 56,
  actionLong: 57,
  dateAdded: 59,
  sourceUrl: 60,
} as const;

export async function fetchEvents(): Promise<WorldEvent[]> {
  const lu = await fetch(LASTUPDATE);
  if (!lu.ok) throw new Error(`GDELT lastupdate HTTP ${lu.status}`);
  const exportLine = (await lu.text())
    .split("\n")
    .find((l) => l.includes(".export.CSV.zip"));
  const url = exportLine?.trim().split(/\s+/).pop();
  if (!url) throw new Error("GDELT lastupdate: no export url found");

  const zipRes = await fetch(url);
  if (!zipRes.ok) throw new Error(`GDELT export HTTP ${zipRes.status}`);
  const files = unzipSync(new Uint8Array(await zipRes.arrayBuffer()));
  const name = Object.keys(files)[0];
  const tsv = name ? strFromU8(files[name]) : "";
  return normalizeEvents(tsv);
}

// Pure — unit-tested. TSV → top-N WorldEvent[] by salience; drops non-geo / 0,0.
// Empty/short input → [] (never throws). (R1)
export function normalizeEvents(tsv: string): WorldEvent[] {
  if (!tsv) return [];
  const out: WorldEvent[] = [];
  for (const row of tsv.split("\n")) {
    if (!row) continue;
    const f = row.split("\t");
    if (f.length < 61) continue;
    const lat = parseFloat(f[COL.actionLat]);
    const lon = parseFloat(f[COL.actionLong]);
    if (!isFinite(lat) || !isFinite(lon) || (lat === 0 && lon === 0)) continue;
    out.push({
      id: f[COL.id],
      lat,
      lon,
      place: f[COL.actionFullName] ?? "",
      eventCode: f[COL.eventCode] ?? "",
      goldstein: parseFloat(f[COL.goldstein]) || 0,
      tone: parseFloat(f[COL.avgTone]) || 0,
      numArticles: parseInt(f[COL.numArticles], 10) || 0,
      time: parseGdeltDate(f[COL.dateAdded]),
      sourceUrl: f[COL.sourceUrl] ?? "",
    });
  }
  out.sort((a, b) => b.numArticles - a.numArticles);
  return out.slice(0, MAX_EVENTS);
}

// YYYYMMDDHHMMSS (UTC) → epoch ms.
function parseGdeltDate(s: string): number {
  if (!s || s.length < 14) return 0;
  return Date.UTC(
    +s.slice(0, 4),
    +s.slice(4, 6) - 1,
    +s.slice(6, 8),
    +s.slice(8, 10),
    +s.slice(10, 12),
    +s.slice(12, 14),
  );
}
