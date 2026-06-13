"use client";

import { useEffect, useState } from "react";
import { JulianDate, type Entity, type Viewer } from "cesium";
import { formatCentralTimeFromDate } from "@/lib/time/format";
import type { Earthquake, WorldEvent } from "@/domains/feeds/types";

type Bag =
  | { kind: "quake"; quake: Earthquake }
  | { kind: "event"; event: WorldEvent }
  | null;

/**
 * Glass HUD for the selected quake/event (FR-011). Times in Central Time
 * (Principle V). Reads the entity's property bag set by the layers.
 */
export default function EntityDetailCard({ viewer }: { viewer: Viewer }) {
  const [bag, setBag] = useState<Bag>(null);

  useEffect(() => {
    const handler = (e?: Entity) => {
      const value = e?.properties?.getValue(JulianDate.now()) as Bag;
      setBag(value ?? null);
    };
    viewer.selectedEntityChanged.addEventListener(handler);
    return () => {
      viewer.selectedEntityChanged.removeEventListener(handler);
    };
  }, [viewer]);

  if (!bag) return null;
  const close = () => {
    viewer.selectedEntity = undefined;
  };

  if (bag.kind === "quake") {
    const q = bag.quake;
    return (
      <div className="entity-card glass mono">
        <button className="entity-close" onClick={close} aria-label="close">×</button>
        <div className="entity-tag accent">EARTHQUAKE</div>
        <div className="entity-title">
          M{q.mag.toFixed(1)} · {q.place}
        </div>
        <div className="entity-row">depth {Math.round(q.depthKm)} km</div>
        <div className="entity-row">{formatCentralTimeFromDate(new Date(q.time))}</div>
        {q.url && (
          <a className="entity-link accent" href={q.url} target="_blank" rel="noreferrer">
            USGS detail →
          </a>
        )}
      </div>
    );
  }

  const e = bag.event;
  return (
    <div className="entity-card glass mono">
      <button className="entity-close" onClick={close} aria-label="close">×</button>
      <div className="entity-tag accent">WORLD EVENT</div>
      <div className="entity-title">{e.place || "Unknown location"}</div>
      <div className="entity-row">
        {e.numArticles} articles · tone {e.tone.toFixed(1)}
      </div>
      <div className="entity-row">{formatCentralTimeFromDate(new Date(e.time))}</div>
      {e.sourceUrl && (
        <a className="entity-link accent" href={e.sourceUrl} target="_blank" rel="noreferrer">
          source →
        </a>
      )}
    </div>
  );
}
