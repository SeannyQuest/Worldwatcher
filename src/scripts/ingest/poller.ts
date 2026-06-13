import { getRedis, feedKey, metaKey } from "@/lib/redis";
import type { FeedSource } from "@/domains/feeds/types";

interface PollerOpts<T> {
  source: FeedSource;
  cadenceMs: number;
  fetchFn: () => Promise<T[]>;
}

// Self-scheduling, fail-loud poller (ingester-contract). Never overlaps itself
// (setTimeout re-arms only after a run finishes); never swallows silently.
export function runPoller<T>({ source, cadenceMs, fetchFn }: PollerOpts<T>): void {
  const redis = getRedis();
  let lastOk = 0;

  const tick = async () => {
    try {
      const data = await fetchFn();
      lastOk = Date.now();
      await redis.set(feedKey(source), JSON.stringify(data));
      await redis.set(
        metaKey(source),
        JSON.stringify({ updatedAt: lastOk, status: "ok", count: data.length }),
      );
      console.log(`[orrery] poll ${source} ok (${data.length})`);
    } catch (err) {
      // Principle III — log context + error FIRST. Keep the last good snapshot.
      console.error(`[orrery] poll ${source} FAILED`, err);
      const status = !lastOk || Date.now() - lastOk > 3 * cadenceMs ? "stale" : "error";
      try {
        await redis.set(
          metaKey(source),
          JSON.stringify({ updatedAt: lastOk || null, status, count: 0 }),
        );
      } catch (metaErr) {
        console.error(`[orrery] poll ${source} meta write failed`, metaErr);
      }
    } finally {
      setTimeout(tick, cadenceMs);
    }
  };

  tick(); // run immediately on boot
}
