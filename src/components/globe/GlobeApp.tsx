"use client";

import { useState } from "react";
import type { Viewer } from "cesium";
import CesiumViewer from "./CesiumViewer";
import TimeControl from "./TimeControl";

/**
 * Client-only composition root for the globe. Holds the live Cesium viewer so
 * sibling chrome (TimeControl, and later ControlPanel/EntityHUD) can bind to the
 * same single scene. Loaded via dynamic(ssr:false) from the page.
 */
export default function GlobeApp() {
  const [viewer, setViewer] = useState<Viewer | null>(null);
  return (
    <>
      <CesiumViewer onReady={setViewer} />
      {viewer && <TimeControl viewer={viewer} />}
    </>
  );
}
