// Normalized shapes written to Redis by the ingester and read by /api/feeds.

export type FeedSource = "quakes" | "events";

export interface Earthquake {
  id: string;
  lat: number;
  lon: number;
  depthKm: number;
  mag: number;
  place: string;
  time: number; // epoch ms
  url: string;
  sig: number; // USGS significance
}

export interface WorldEvent {
  id: string;
  lat: number;
  lon: number;
  place: string;
  eventCode: string;
  tone: number;
  goldstein: number;
  numArticles: number; // salience → ranking + sizing
  time: number; // epoch ms
  sourceUrl: string;
}

export type FeedStatusValue = "ok" | "stale" | "error";

export interface FeedMeta {
  updatedAt: number | null; // epoch ms of last successful ingest
  status: FeedStatusValue; // advisory; client recompute from updatedAt is authoritative (I1)
  count: number;
}

export interface FeedSnapshot<T = Earthquake | WorldEvent> {
  source: FeedSource;
  updatedAt: number | null;
  status: FeedStatusValue;
  count: number;
  data: T[];
}
