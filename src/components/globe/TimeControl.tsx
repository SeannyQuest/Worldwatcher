"use client";

import { useEffect, useRef, useState } from "react";
import { ClockStep, JulianDate, type Viewer } from "cesium";
import { formatCentralTime } from "@/lib/time/format";

/**
 * Glass "command-deck" time control bound to the single Cesium clock (FR-006/007,
 * FR-013). Live by default (SYSTEM_CLOCK); scrubbing pins the clock to now±offset
 * and the terminator follows; NOW returns to live.
 */
export default function TimeControl({ viewer }: { viewer: Viewer }) {
  const [label, setLabel] = useState("");
  const [live, setLive] = useState(true);
  const [offsetHours, setOffsetHours] = useState(0);
  const rafRef = useRef<number | null>(null);
  const pendingRef = useRef<number | null>(null);

  // Refresh the readout ~10x/sec from the authoritative clock.
  useEffect(() => {
    const clock = viewer.clock;
    let last = 0;
    const onTick = () => {
      const now = performance.now();
      if (now - last < 100) return;
      last = now;
      setLabel(formatCentralTime(clock.currentTime));
    };
    clock.onTick.addEventListener(onTick);
    return () => {
      clock.onTick.removeEventListener(onTick);
    };
  }, [viewer]);

  // Coalesce rapid scrub writes to one clock update per frame so lighting stays
  // smooth under fast back-and-forth scrubbing (spec Edge Cases / G2).
  const applyScrub = (hours: number) => {
    pendingRef.current = hours;
    if (rafRef.current != null) return;
    rafRef.current = requestAnimationFrame(() => {
      rafRef.current = null;
      const h = pendingRef.current ?? 0;
      const t = JulianDate.addHours(JulianDate.now(), h, new JulianDate());
      viewer.clock.clockStep = ClockStep.TICK_DEPENDENT;
      viewer.clock.shouldAnimate = false;
      JulianDate.clone(t, viewer.clock.currentTime);
    });
  };

  const onScrub = (hours: number) => {
    setOffsetHours(hours);
    setLive(false);
    applyScrub(hours);
  };

  const goLive = () => {
    setOffsetHours(0);
    setLive(true);
    // SYSTEM_CLOCK re-pins currentTime to real now every tick.
    viewer.clock.clockStep = ClockStep.SYSTEM_CLOCK;
    viewer.clock.shouldAnimate = true;
  };

  return (
    <div className="time-control glass mono">
      <div className="time-readout">
        <span className={live ? "accent" : "time-scrubbed"}>
          {live ? "● LIVE" : "◐ SCRUBBED"}
        </span>
        <span className="time-value">{label}</span>
      </div>
      <input
        type="range"
        min={-24}
        max={24}
        step={0.25}
        value={offsetHours}
        onChange={(e) => onScrub(parseFloat(e.target.value))}
        className="time-slider"
        aria-label="Scrub time, hours from now"
      />
      <div className="time-row">
        <span className="time-hint">
          {offsetHours === 0
            ? "now"
            : `${offsetHours > 0 ? "+" : ""}${offsetHours.toFixed(2)} h`}
        </span>
        <button onClick={goLive} className="now-btn" disabled={live}>
          NOW
        </button>
      </div>
    </div>
  );
}
