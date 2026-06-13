"use client";

import { useState } from "react";
import type { Viewer } from "cesium";
import type { FeedSource } from "@/domains/feeds/types";
import CesiumViewer from "./CesiumViewer";
import TimeControl from "./TimeControl";
import QuakeLayer from "./layers/QuakeLayer";

/**
 * Client-only composition root for the globe. Holds the live Cesium viewer so
 * sibling chrome + layers bind to the same single scene (Principle IV).
 * Loaded via dynamic(ssr:false) from the page.
 */
export default function GlobeApp() {
  const [viewer, setViewer] = useState<Viewer | null>(null);
  // Layer visibility (the ControlPanel will drive this in US3).
  const [visible] = useState<Record<FeedSource, boolean>>({ quakes: true, events: true });

  return (
    <>
      <CesiumViewer onReady={setViewer} />
      {viewer && (
        <>
          <QuakeLayer viewer={viewer} visible={visible.quakes} />
          <TimeControl viewer={viewer} />
        </>
      )}
    </>
  );
}
