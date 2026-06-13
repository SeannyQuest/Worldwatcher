"use client";

import dynamic from "next/dynamic";

// Cesium touches window/WebGL at import time, so the globe must never be
// server-rendered. ssr:false requires a Client Component parent (research R2).
// GlobeApp composes the viewer + glass chrome under one client-only boundary.
const GlobeApp = dynamic(() => import("@/components/globe/GlobeApp"), {
  ssr: false,
});

export default function GlobePage() {
  return (
    <main className="globe-root">
      <GlobeApp />
    </main>
  );
}
