// Must execute BEFORE any Cesium Worker/Widget asset loads. Imported first by
// CesiumViewer.tsx. Sets the base URL for the assets copied into public/cesium
// (research R1) and the browser-side Ion token (research R6).
import { Ion } from "cesium";

if (typeof window !== "undefined") {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  (window as any).CESIUM_BASE_URL = "/cesium";
}

const token = process.env.NEXT_PUBLIC_CESIUM_ION_TOKEN;
if (token) {
  Ion.defaultAccessToken = token;
} else if (typeof window !== "undefined") {
  // Principle III — fail loud, never silent.
  console.error(
    "[orrery] NEXT_PUBLIC_CESIUM_ION_TOKEN is not set — Ion imagery/terrain will fail to load.",
  );
}

// Scene-tuning constants (research R4/R7). Kept here so look + motion live in one place.
export const SCENE_TUNING = {
  // Cesium bloom uniforms — only the limb + emissive elements should glow (FR-012).
  bloom: { glowOnly: false, contrast: 128, brightness: -0.35, delta: 1, sigma: 2, stepSize: 1 },
  // Atmosphere limb brightness shift; 0 = neutral, negative lets space bleed at the edge.
  atmosphereBrightnessShift: 0.0,
  // Ambient idle auto-rotation rate, radians PER SECOND orbiting Earth's polar
  // axis. Time-based so the speed is identical at any frame rate. 0.05 rad/s
  // ≈ 2.9°/s (a full turn in ~125s — a slow, ambient drift). (FR-014)
  autoRotateRadPerSec: 0.05,
  idleResumeMs: 10_000, // idle-resume delay (A3)
} as const;
