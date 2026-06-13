"use client";

import { useEffect, useRef } from "react";
import {
  Cartesian3,
  Color,
  ColorMaterialProperty,
  CallbackProperty,
  CustomDataSource,
  type JulianDate,
  type Viewer,
} from "cesium";
import { useFeed } from "@/hooks/useFeed";
import type { Earthquake } from "@/domains/feeds/types";

// Cool→hot ramp by magnitude (emissive OSINT language, DESIGN-LANGUAGE).
function magColor(m: number): Color {
  if (m >= 6) return Color.fromCssColorString("#ff453a");
  if (m >= 5) return Color.fromCssColorString("#ff9f0a");
  if (m >= 4) return Color.fromCssColorString("#ffd60a");
  if (m >= 3) return Color.fromCssColorString("#5ac8fa");
  return Color.fromCssColorString("#64d2ff");
}

// 0..1 sawtooth (~2.6s) driven by the FRAME clock time so every property in a
// given frame sees the same value (a per-entity offset varies the phase). Using
// the frame time (not performance.now) keeps semiMajor === semiMinor exactly.
function pulse(time: JulianDate, offset: number): number {
  const sec = (time?.secondsOfDay ?? 0) + offset;
  return (sec % 2.6) / 2.6;
}

/**
 * Renders live earthquakes onto the existing scene as emissive points sized by
 * magnitude + an expanding pulse ring (FR-001/002). Non-visual component: it
 * manages a Cesium CustomDataSource imperatively (it lives outside the resium
 * <Viewer> tree). Selecting a marker sets viewer.selectedEntity for US3's card.
 */
export default function QuakeLayer({
  viewer,
  visible,
}: {
  viewer: Viewer;
  visible: boolean;
}) {
  const { data } = useFeed<Earthquake>("quakes", 45_000);
  // ONE datasource instance for this component's lifetime. Cesium's
  // dataSources.add() is ASYNC, so getByName() races under StrictMode and
  // orphans a second source — holding the instance in a ref + an added-guard
  // guarantees exactly one.
  const dsRef = useRef<CustomDataSource | undefined>(undefined);
  if (!dsRef.current) dsRef.current = new CustomDataSource("quakes");
  const addedRef = useRef(false);

  useEffect(() => {
    const ds = dsRef.current!;
    if (!addedRef.current) {
      viewer.dataSources.add(ds);
      addedRef.current = true;
    }
    ds.show = visible;
    ds.entities.removeAll();
    data.forEach((q, i) => {
      const color = magColor(q.mag);
      const offset = (i % 8) * 0.325; // stagger pulse phases
      const baseR = 30_000 + q.mag * 45_000; // ring radius in meters
      // ONE shared radius callback for both axes → semiMajor === semiMinor exactly.
      const radius = new CallbackProperty(
        (time) => baseR * (1 + 0.7 * pulse(time as JulianDate, offset)),
        false,
      );
      const ringColor = new ColorMaterialProperty(
        new CallbackProperty(
          (time) => color.withAlpha(0.22 * (1 - pulse(time as JulianDate, offset))),
          false,
        ),
      );
      ds.entities.add({
        id: `quake-${q.id}`,
        name: q.place,
        position: Cartesian3.fromDegrees(q.lon, q.lat),
        point: {
          pixelSize: 4 + q.mag * 2.2,
          color: color.withAlpha(0.95),
          outlineColor: color.withAlpha(0.4),
          outlineWidth: 1,
        },
        ellipse: {
          semiMajorAxis: radius,
          semiMinorAxis: radius,
          material: ringColor,
          height: 0,
        },
        // carried for the entity-detail card (US3)
        properties: { kind: "quake", quake: q },
      });
    });
  }, [viewer, data, visible]);

  return null;
}
