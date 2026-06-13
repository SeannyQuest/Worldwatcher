import { JulianDate } from "cesium";

// All display is Central Time (Constitution Principle V); storage/clock stays UTC.
const CT_FORMAT = new Intl.DateTimeFormat("en-US", {
  timeZone: "America/Chicago",
  month: "short",
  day: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
  second: "2-digit",
  hour12: false,
});

// --- Pure (Date-based) core — unit-tested without importing Cesium/WebGL ---

export function formatCentralTimeFromDate(d: Date): string {
  return `${CT_FORMAT.format(d)} CT`;
}

export function isLiveFromDate(d: Date, now = Date.now(), toleranceSec = 2): boolean {
  return Math.abs(now - d.getTime()) / 1000 <= toleranceSec;
}

// --- Cesium edges — thin wrappers used by the UI ---

export function formatCentralTime(t: JulianDate): string {
  return formatCentralTimeFromDate(JulianDate.toDate(t));
}

export function isLive(t: JulianDate, toleranceSec = 2): boolean {
  return isLiveFromDate(JulianDate.toDate(t), Date.now(), toleranceSec);
}
