// orrery-ingester entrypoint. Long-lived Bun process; owns no HTTP.
// Polls each source on its cadence and writes hot snapshots to local Redis.
import { assertRedisEnv } from "@/lib/redis";
import { runPoller } from "./poller";
import { fetchQuakes } from "@/domains/feeds/usgs";
import { fetchEvents } from "@/domains/feeds/gdelt";
import { CADENCE_MS } from "@/domains/feeds/freshness";

assertRedisEnv(); // fail loud before doing anything (U1)

// Never die silently — log, then exit non-zero so systemd Restart=always recovers.
process.on("uncaughtException", (err) => {
  console.error("[orrery] ingester uncaughtException", err);
  process.exit(1);
});
process.on("unhandledRejection", (err) => {
  console.error("[orrery] ingester unhandledRejection", err);
  process.exit(1);
});

console.log("[orrery] ingester starting — quakes + events");
runPoller({ source: "quakes", cadenceMs: CADENCE_MS.quakes, fetchFn: fetchQuakes });
runPoller({ source: "events", cadenceMs: CADENCE_MS.events, fetchFn: fetchEvents });
