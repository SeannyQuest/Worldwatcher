import { NextResponse } from "next/server";
import { getRedis, feedKey, metaKey } from "@/lib/redis";
import type { FeedSource, FeedMeta } from "@/domains/feeds/types";

export const runtime = "nodejs"; // ioredis needs the Node runtime, not edge
export const dynamic = "force-dynamic";

const SOURCES: FeedSource[] = ["quakes", "events"];

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ source: string }> },
) {
  const { source } = await params;
  if (!SOURCES.includes(source as FeedSource)) {
    return NextResponse.json({ error: "unknown source" }, { status: 404 });
  }
  const src = source as FeedSource;

  try {
    const redis = getRedis();
    const [rawData, rawMeta] = await redis.mget(feedKey(src), metaKey(src));
    const data: unknown[] = rawData ? JSON.parse(rawData) : [];
    const meta: FeedMeta = rawMeta
      ? JSON.parse(rawMeta)
      : { updatedAt: null, status: "error", count: 0 };
    // count from the snapshot itself, not meta (meta.count is advisory).
    return NextResponse.json(
      { source: src, updatedAt: meta.updatedAt, status: meta.status, count: data.length, data },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch (err) {
    // U3 — surface a missing/broken store clearly (logged), never a cryptic 500.
    console.error(`[orrery] /api/feeds/${src} read failed`, err);
    return NextResponse.json(
      { source: src, updatedAt: null, status: "error", count: 0, data: [] },
      { status: 200, headers: { "Cache-Control": "no-store" } },
    );
  }
}
