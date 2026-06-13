"use client";

// IMPORTANT: import config first — it sets CESIUM_BASE_URL + the Ion token
// before any Cesium asset/Worker loads (research R1/R6).
import { SCENE_TUNING } from "@/lib/cesium/config";

// Cesium's widget stylesheet — WITHOUT this the viewer container collapses to
// zero height and only the page background shows.
import "cesium/Build/Cesium/Widgets/widgets.css";

import { useEffect, useRef } from "react";
import { Viewer as ResiumViewer, type CesiumComponentRef } from "resium";
import {
  Cartesian3,
  ClockStep,
  Terrain,
  type Viewer as CesiumViewerInstance,
} from "cesium";
import { applySceneFx } from "@/lib/cesium/scene-fx";

/**
 * The single Cesium scene island (Constitution Principle IV). Owns lighting,
 * atmosphere, bloom, the star backdrop, and ambient auto-rotation. Later phases
 * extend THIS viewer rather than creating new scenes.
 */
export default function CesiumViewer({
  onReady,
}: {
  onReady?: (viewer: CesiumViewerInstance) => void;
}) {
  const ref = useRef<CesiumComponentRef<CesiumViewerInstance>>(null);
  const interacting = useRef(false);
  const idleTimer = useRef<number | null>(null);

  useEffect(() => {
    let raf = 0;
    let teardown: (() => void) | undefined;

    // resium populates ref.current.cesiumElement asynchronously — the first
    // effect run can see null. Poll a frame at a time until the viewer exists,
    // THEN wire everything up (otherwise setup silently no-ops).
    const waitForViewer = () => {
      const viewer = ref.current?.cesiumElement;
      if (!viewer || viewer.isDestroyed()) {
        raf = requestAnimationFrame(waitForViewer);
        return;
      }
      teardown = setupViewer(viewer);
    };

    const setupViewer = (viewer: CesiumViewerInstance): (() => void) => {
      console.info("[orrery] viewer ready — applying scene fx + ambient rotation");
      if (process.env.NODE_ENV !== "production") {
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        (window as any).__orreryViewer = viewer; // dev-only verification hook
      }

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

      // Keep the render loop continuous so ambient rotation animates every frame.
      viewer.scene.requestRenderMode = false;

      // Live by default: SYSTEM_CLOCK pins currentTime to real "now" every tick,
      // so the terminator always tracks the real Sun with zero drift (FR-004, SC-006).
      viewer.clock.clockStep = ClockStep.SYSTEM_CLOCK;

      // Camera controls (FR-005): keep Cesium's default ScreenSpaceCameraController
      // for rotate/zoom/tilt; clamp the zoom to the near-Earth band (data-model
      // View State). Phase 4 widens this for the space continuum.
      const ctrl = viewer.scene.screenSpaceCameraController;
      ctrl.minimumZoomDistance = 2_000; // ~2 km — close enough to study a region
      ctrl.maximumZoomDistance = 5.0e7; // ~50,000 km — keeps Earth in frame

      // Ambient auto-rotation while idle (FR-014). Paused during interaction.
      // rotate() about Earth's polar axis (UNIT_Z) ORBITS the globe — unlike
      // rotateRight(), which only pans the camera's own view. Time-based (dt)
      // so angular speed is frame-rate independent.
      let lastTime = performance.now();
      const onTick = () => {
        const now = performance.now();
        const dt = (now - lastTime) / 1000;
        lastTime = now;
        if (!interacting.current && !viewer.isDestroyed() && dt > 0 && dt < 1) {
          viewer.scene.camera.rotate(Cartesian3.UNIT_Z, SCENE_TUNING.autoRotateRadPerSec * dt);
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

      onReady?.(viewer);

      return () => {
        if (!viewer.isDestroyed()) viewer.clock.onTick.removeEventListener(onTick);
        canvas.removeEventListener("pointerdown", markInteract);
        canvas.removeEventListener("wheel", markInteract);
        window.removeEventListener("keydown", markInteract);
        if (idleTimer.current) window.clearTimeout(idleTimer.current);
      };
    };

    waitForViewer();

    return () => {
      cancelAnimationFrame(raf);
      teardown?.();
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
