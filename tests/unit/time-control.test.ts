import { describe, it, expect } from "vitest";
import {
  formatCentralTimeFromDate,
  isLiveFromDate,
} from "@/lib/time/format";

describe("Central Time formatting (Principle V)", () => {
  it("renders a UTC instant in America/Chicago with a CT suffix", () => {
    // 2026-06-13T12:00:00Z is during CDT (UTC-5) → 07:00 local.
    const d = new Date("2026-06-13T12:00:00Z");
    const s = formatCentralTimeFromDate(d);
    expect(s).toContain("07:00");
    expect(s).toMatch(/CT$/);
  });

  it("respects standard time offset in winter (CST, UTC-6)", () => {
    // 2026-01-15T12:00:00Z during CST → 06:00 local.
    const d = new Date("2026-01-15T12:00:00Z");
    expect(formatCentralTimeFromDate(d)).toContain("06:00");
  });
});

describe("live vs scrubbed detection (FR-004/007)", () => {
  const now = Date.parse("2026-06-13T18:00:00Z");

  it("is LIVE within the tolerance of now", () => {
    expect(isLiveFromDate(new Date(now), now)).toBe(true);
    expect(isLiveFromDate(new Date(now - 1500), now)).toBe(true); // 1.5s ago
  });

  it("is SCRUBBED when pinned away from now", () => {
    expect(isLiveFromDate(new Date(now - 60 * 60 * 1000), now)).toBe(false); // 1h ago
    expect(isLiveFromDate(new Date(now + 3 * 60 * 60 * 1000), now)).toBe(false); // +3h
  });
});
