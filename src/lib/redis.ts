import Redis from "ioredis";
import type { FeedSource } from "@/domains/feeds/types";

// Fail loud (Principle III + U1): never silently run against an empty/missing store.
export function assertRedisEnv(): string {
  const url = process.env.REDIS_URL;
  if (!url) {
    throw new Error(
      "[orrery] REDIS_URL is not set — refusing to start with no hot store (Principle I/III).",
    );
  }
  return url;
}

let client: Redis | null = null;

export function getRedis(): Redis {
  if (!client) {
    client = new Redis(assertRedisEnv(), { maxRetriesPerRequest: 3 });
    client.on("error", (err) => console.error("[orrery] redis client error", err));
  }
  return client;
}

export const feedKey = (s: FeedSource) => `orrery:feed:${s}`;
export const metaKey = (s: FeedSource) => `orrery:feed:${s}:meta`;
