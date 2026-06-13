"use client";

import { useState } from "react";
import type { Viewer } from "cesium";
import type { FeedSource, Earthquake, WorldEvent } from "@/domains/feeds/types";
import { useFeed } from "@/hooks/useFeed";
import CesiumViewer from "./CesiumViewer";
import TimeControl from "./TimeControl";
import QuakeLayer from "./layers/QuakeLayer";
import EventLayer from "./layers/EventLayer";
import ControlPanel from "./ControlPanel";
import EntityDetailCard from "./EntityDetailCard";

/**
 * Client-only composition root. Holds the live viewer + the single feed polls,
 * passing data to the layers and freshness to the control panel (one poll per
 * source). Everything binds to the same single scene (Principle IV).
 */
export default function GlobeApp() {
  const [viewer, setViewer] = useState<Viewer | null>(null);
  const [visible, setVisible] = useState<Record<FeedSource, boolean>>({
    quakes: true,
    events: true,
  });

  // Per-source polling (A1): quakes 45s, events 120s.
  const quakes = useFeed<Earthquake>("quakes", 45_000);
  const events = useFeed<WorldEvent>("events", 120_000);
  const toggle = (s: FeedSource) => setVisible((v) => ({ ...v, [s]: !v[s] }));

  return (
    <>
      <CesiumViewer onReady={setViewer} />
      {viewer && (
        <>
          <QuakeLayer viewer={viewer} data={quakes.data} visible={visible.quakes} />
          <EventLayer viewer={viewer} data={events.data} visible={visible.events} />
          <TimeControl viewer={viewer} />
          <ControlPanel
            layers={[
              { source: "quakes", label: "Earthquakes", updatedAt: quakes.updatedAt, count: quakes.data.length },
              { source: "events", label: "World Events", updatedAt: events.updatedAt, count: events.data.length },
            ]}
            visible={visible}
            onToggle={toggle}
          />
          <EntityDetailCard viewer={viewer} />
        </>
      )}
    </>
  );
}
