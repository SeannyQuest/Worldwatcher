"use client";

import { useEffect, useState } from "react";
import { agoLabel, isStale, CADENCE_MS } from "@/domains/feeds/freshness";
import type { FeedSource } from "@/domains/feeds/types";

export interface LayerInfo {
  source: FeedSource;
  label: string;
  updatedAt: number | null;
  count: number;
}

/**
 * Glass command-deck layer panel (FR-009/010). Toggles drive visibility; each
 * row shows "updated X ago" and flags STALE — recomputed client-side from
 * updatedAt (I1, authoritative: catches a dead ingester whose meta froze "ok").
 */
export default function ControlPanel({
  layers,
  visible,
  onToggle,
}: {
  layers: LayerInfo[];
  visible: Record<FeedSource, boolean>;
  onToggle: (s: FeedSource) => void;
}) {
  // Tick so "X ago" / stale update between feed polls.
  const [, setTick] = useState(0);
  useEffect(() => {
    const id = setInterval(() => setTick((t) => t + 1), 5000);
    return () => clearInterval(id);
  }, []);

  const now = Date.now();
  return (
    <div className="control-panel glass mono">
      <div className="panel-title accent">LAYERS</div>
      {layers.map((l) => {
        const stale = isStale(l.updatedAt, CADENCE_MS[l.source], now);
        return (
          <div key={l.source} className="layer-row">
            <label className="layer-toggle">
              <input
                type="checkbox"
                checked={visible[l.source]}
                onChange={() => onToggle(l.source)}
              />
              <span className="layer-label">{l.label}</span>
              <span className="layer-count">{l.count}</span>
            </label>
            <div className={`layer-fresh${stale ? " stale" : ""}`}>
              {stale ? "● stale" : agoLabel(l.updatedAt, now)}
            </div>
          </div>
        );
      })}
    </div>
  );
}
