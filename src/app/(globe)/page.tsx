"use client";

import dynamic from "next/dynamic";

// Cesium touches window/WebGL at import time, so the viewer must never be
// server-rendered. ssr:false requires a Client Component parent (research R2).
const CesiumViewer = dynamic(() => import("@/components/globe/CesiumViewer"), {
  ssr: false,
});

export default function GlobePage() {
  return (
    <main className="globe-root">
      <CesiumViewer />
    </main>
  );
}
