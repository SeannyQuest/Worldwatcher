import { describe, it, expect } from "vitest";
import { normalizeQuakes } from "@/domains/feeds/usgs";
import { normalizeEvents } from "@/domains/feeds/gdelt";
import { isStale, agoLabel } from "@/domains/feeds/freshness";

describe("USGS normalize", () => {
  it("maps valid features and drops invalid ones", () => {
    const geo = {
      features: [
        { id: "a", geometry: { coordinates: [-120, 35, 10] }, properties: { mag: 4.2, place: "x", time: 1000, url: "u", sig: 200 } },
        { id: "b", geometry: { coordinates: [] }, properties: { mag: 3 } }, // no coords
        { id: "c", geometry: { coordinates: [1, 2, 3] }, properties: { place: "no mag" } }, // no mag
      ],
    };
    const out = normalizeQuakes(geo);
    expect(out).toHaveLength(1);
    expect(out[0]).toMatchObject({ id: "a", lat: 35, lon: -120, depthKm: 10, mag: 4.2 });
  });
  it("returns [] for junk input", () => {
    expect(normalizeQuakes(null)).toEqual([]);
    expect(normalizeQuakes({})).toEqual([]);
  });
});

// Build a 61-column GDELT export row.
function gdeltRow(o: { id: string; numArticles: string; place?: string; lat: string; lon: string }) {
  const a = Array(61).fill("");
  a[0] = o.id;
  a[33] = o.numArticles;
  a[52] = o.place ?? "";
  a[56] = o.lat;
  a[57] = o.lon;
  a[59] = "20260613120000";
  a[60] = "http://example.test";
  return a.join("\t");
}

describe("GDELT normalize", () => {
  it("returns [] for an empty/short export (R1)", () => {
    expect(normalizeEvents("")).toEqual([]);
    expect(normalizeEvents("too\tshort")).toEqual([]);
  });
  it("keeps geo rows, sorts by numArticles desc, drops 0/0", () => {
    const tsv = [
      gdeltRow({ id: "1", numArticles: "5", place: "Paris", lat: "48.85", lon: "2.35" }),
      gdeltRow({ id: "2", numArticles: "9", place: "Tokyo", lat: "35.6", lon: "139.7" }),
      gdeltRow({ id: "3", numArticles: "3", place: "Null", lat: "0", lon: "0" }), // dropped
    ].join("\n");
    const out = normalizeEvents(tsv);
    expect(out).toHaveLength(2);
    expect(out[0].id).toBe("2"); // highest salience first
    expect(out[0].place).toBe("Tokyo");
  });
});

describe("freshness (client-authoritative, I1)", () => {
  const now = 1_000_000_000_000;
  it("isStale", () => {
    expect(isStale(now, 75_000, now)).toBe(false);
    expect(isStale(now - 4 * 75_000, 75_000, now)).toBe(true);
    expect(isStale(null, 75_000, now)).toBe(true); // dead ingester / never updated
  });
  it("agoLabel", () => {
    expect(agoLabel(now - 5_000, now)).toMatch(/5s ago/);
    expect(agoLabel(now - 5 * 60_000, now)).toMatch(/5m ago/);
    expect(agoLabel(null, now)).toBe("no data");
  });
});
