import type { Viewer } from "cesium";
import { SCENE_TUNING } from "./config";

// Applies the Photoreal-Hybrid cinematic look to a live Cesium scene:
// real day/night terminator, atmospheric rim, HDR + bloom (AO stays OFF —
// upstream incompatibility, research R4). (FR-002/003/004/012)
export function applySceneFx(viewer: Viewer): void {
  const { scene } = viewer;
  const { globe } = scene;

  // Real Sun lighting → live day/night terminator, driven by the Cesium clock.
  globe.enableLighting = true;
  globe.dynamicAtmosphereLighting = true;
  globe.atmosphereBrightnessShift = SCENE_TUNING.atmosphereBrightnessShift;

  // Atmospheric limb glow.
  if (scene.skyAtmosphere) {
    scene.skyAtmosphere.show = true;
    scene.skyAtmosphere.brightnessShift = SCENE_TUNING.atmosphereBrightnessShift;
  }

  // Cinematic bloom — HDR is a prerequisite. Ambient occlusion left disabled.
  scene.highDynamicRange = true;
  const bloom = scene.postProcessStages.bloom;
  bloom.enabled = true;
  const u = bloom.uniforms as Record<string, number | boolean>;
  u.glowOnly = SCENE_TUNING.bloom.glowOnly;
  u.contrast = SCENE_TUNING.bloom.contrast;
  u.brightness = SCENE_TUNING.bloom.brightness;
  u.delta = SCENE_TUNING.bloom.delta;
  u.sigma = SCENE_TUNING.bloom.sigma;
  u.stepSize = SCENE_TUNING.bloom.stepSize;
}
