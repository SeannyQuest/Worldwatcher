"use client";

import { useEffect, useRef } from "react";
import {
  Cartesian3,
  Color,
  CallbackProperty,
  CustomDataSource,
  type JulianDate,
  type Viewer,
} from "cesium";
import type { WorldEvent } from "@/domains/feeds/types";

const ACCENT = Color.fromCssColorString("#3FE0D0");

// Size by salience (article count), log-compressed.
function eventSize(numArticles: number): number {
  return 3 + Math.min(11, Math.log2(1 + numArticles) * 1.7);
}

// Gentle alpha "breathing" so events animate too (Principle VI: motion mandatory).
function breathe(time: JulianDate, offset: number): number {
  const sec = (time?.secondsOfDay ?? 0) + offset;
  return 0.55 + 0.4 * Math.sin(sec * 1.5);
}

/**
 * Live GDELT world events as emissive accent markers sized by salience
 * (FR-003). Same single-instance datasource pattern as QuakeLayer (Cesium's
 * dataSources.add is async → guard against StrictMode double-add). Selecting a
 * marker sets viewer.selectedEntity for the detail card.
 */
export default function EventLayer({
  viewer,
  data,
  visible,
}: {
  viewer: Viewer;
  data: WorldEvent[];
  visible: boolean;
}) {
  const dsRef = useRef<CustomDataSource | undefined>(undefined);
  if (!dsRef.current) dsRef.current = new CustomDataSource("events");
  const addedRef = useRef(false);

  useEffect(() => {
    const ds = dsRef.current!;
    if (!addedRef.current) {
      viewer.dataSources.add(ds);
      addedRef.current = true;
    }
    ds.show = visible;
    ds.entities.removeAll();
    data.forEach((e, i) => {
      const offset = (i % 11) * 0.57;
      ds.entities.add({
        id: `event-${e.id}`,
        name: e.place || "event",
        position: Cartesian3.fromDegrees(e.lon, e.lat),
        point: {
          pixelSize: eventSize(e.numArticles),
          color: new CallbackProperty(
            (time) => ACCENT.withAlpha(breathe(time as JulianDate, offset)),
            false,
          ),
          outlineColor: ACCENT.withAlpha(0.3),
          outlineWidth: 1,
        },
        properties: { kind: "event", event: e },
      });
    });
  }, [viewer, data, visible]);

  return null;
}
