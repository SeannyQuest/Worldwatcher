import { test, expect } from "@playwright/test";

// T010 — foundational smoke test (contract observables). Works in dev OR prod:
// the glass .time-control only mounts after the viewer's onReady fires, so its
// presence proves the scene island came up.
test("globe boots cleanly", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(`pageerror: ${e.message}`));
  page.on("console", (m) => {
    if (m.type() === "error") errors.push(`console: ${m.text()}`);
  });

  await page.goto("/");

  // viewer mounted (chrome renders only once the scene is ready)
  await expect(page.locator(".time-control")).toBeVisible({ timeout: 25_000 });

  // a WebGL canvas is present
  await expect(page.locator("canvas").first()).toBeVisible();

  // stock Cesium chrome is disabled (we supply our own glass UI)
  await expect(page.locator(".cesium-timeline-main")).toHaveCount(0);
  await expect(page.locator(".cesium-animation-themeNormal")).toHaveCount(0);
  await expect(page.locator(".cesium-baseLayerPicker-dropDown")).toHaveCount(0);

  // no uncaught errors on boot
  expect(errors, `unexpected errors:\n${errors.join("\n")}`).toEqual([]);
});
