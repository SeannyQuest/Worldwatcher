"use client";

import { useEffect, useState } from "react";
import type { FeedSource, FeedStatusValue } from "@/domains/feeds/types";

export interface FeedState<T> {
  data: T[];
  updatedAt: number | null;
  status: FeedStatusValue | "loading";
}

// Polls /api/feeds/<source> on a per-source interval (A1). The server `status` is
// advisory; freshness for display is recomputed from `updatedAt` (I1, see freshness.ts).
export function useFeed<T>(source: FeedSource, intervalMs: number): FeedState<T> {
  const [state, setState] = useState<FeedState<T>>({
    data: [],
    updatedAt: null,
    status: "loading",
  });

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      try {
        const res = await fetch(`/api/feeds/${source}`, { cache: "no-store" });
        const json = await res.json();
        if (!cancelled) {
          setState({
            data: json.data ?? [],
            updatedAt: json.updatedAt ?? null,
            status: json.status ?? "error",
          });
        }
      } catch (err) {
        console.error(`[orrery] useFeed ${source} failed`, err);
        if (!cancelled) setState((s) => ({ ...s, status: "error" }));
      }
    };
    load();
    const id = setInterval(load, intervalMs);
    return () => {
      cancelled = true;
      clearInterval(id);
    };
  }, [source, intervalMs]);

  return state;
}
