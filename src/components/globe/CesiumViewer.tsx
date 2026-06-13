"use client";

// IMPORTANT: import config first — it sets CESIUM_BASE_URL + the Ion token
// before any Cesium asset/Worker loads (research R1/R6).
import { SCENE_TUNING } from "@/lib/cesium/config";

// Cesium's widget stylesheet — WITHOUT this the viewer container collapses to
// zero height and only the page background shows.
import "cesium/Build/Cesium/Widgets/widgets.css";

import { useEffect, useRef } from "react";
import { Viewer as ResiumViewer, type CesiumComponentRef } from "resium";
import { Terrain, type Viewer as CesiumViewerInstance } from "cesium";
import { applySceneFx } from "@/lib/cesium/scene-fx";

/**
 * The single Cesium scene island (Constitution Principle IV). Owns lighting,
 * atmosphere, bloom, the star backdrop, and ambient auto-rotation. Later phases
 * extend THIS viewer rather than creating new scenes.
 */
export default function CesiumViewer() {
  const ref = useRef<CesiumComponentRef<CesiumViewerInstance>>(null);
  const interacting = useRef(false);
  const idleTimer = useRef<number | null>(null);

  useEffect(() => {
    const viewer = ref.current?.cesiumElement;
    if (!viewer) return;

    // World terrain (default Ion world imagery is already the base layer).
    try {
      viewer.scene.setTerrain(Terrain.fromWorldTerrain());
    } catch (err) {
      // Principle III + FR-010: log, then degrade to the ellipsoid globe.
      console.error("[orrery] world terrain failed to load; continuing on ellipsoid", err);
    }

    // Cinematic look (FR-002/003/004/011/012).
    try {
      applySceneFx(viewer);
    } catch (err) {
      console.error("[orrery] applySceneFx failed", err);
    }

    // Surface any imagery tile errors instead of failing silently (FR-010).
    const imageryErr = (provider: unknown, err?: unknown) =>
      console.error("[orrery] imagery tile load error", err ?? provider);
    viewer.scene.imageryLayers.layerAdded?.addEventListener?.(() => {});
    viewer.imageryLayers
      .get(0)
      ?.imageryProvider?.errorEvent?.addEventListener?.(imageryErr);

    // Ambient auto-rotation while idle (FR-014). Paused during interaction.
    const onTick = () => {
      if (!interacting.current && !viewer.isDestroyed()) {
        viewer.scene.camera.rotateRight(SCENE_TUNING.autoRotateRadiansPerSec / 60);
      }
    };
    viewer.clock.onTick.addEventListener(onTick);

    // Any input pauses rotation; it resumes after a 10s idle window (A3).
    const markInteract = () => {
      interacting.current = true;
      if (idleTimer.current) window.clearTimeout(idleTimer.current);
      idleTimer.current = window.setTimeout(() => {
        interacting.current = false;
      }, SCENE_TUNING.idleResumeMs);
    };
    const canvas = viewer.canvas;
    canvas.addEventListener("pointerdown", markInteract);
    canvas.addEventListener("wheel", markInteract, { passive: true });
    window.addEventListener("keydown", markInteract);

    return () => {
      if (!viewer.isDestroyed()) viewer.clock.onTick.removeEventListener(onTick);
      canvas.removeEventListener("pointerdown", markInteract);
      canvas.removeEventListener("wheel", markInteract);
      window.removeEventListener("keydown", markInteract);
      if (idleTimer.current) window.clearTimeout(idleTimer.current);
    };
  }, []);

  return (
    <ResiumViewer
      ref={ref}
      full
      // All stock chrome disabled — we supply glass controls (FR-013, contract).
      timeline={false}
      animation={false}
      baseLayerPicker={false}
      geocoder={false}
      homeButton={false}
      sceneModePicker={false}
      navigationHelpButton={false}
      fullscreenButton={false}
      selectionIndicator={false}
      infoBox={false}
      creditContainer={undefined}
    />
  );
}
