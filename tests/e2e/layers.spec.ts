import { test, expect } from "@playwright/test";

// T025 — live layers + control panel. Prod-compatible (DOM-based, no dev hook).
test("live layers and control panel render", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(`pageerror: ${e.message}`));
  page.on("console", (m) => {
    if (m.type() === "error") errors.push(`console: ${m.text()}`);
  });

  await page.goto("/");

  // control panel mounts once the viewer is ready
  await expect(page.locator(".control-panel")).toBeVisible({ timeout: 25_000 });

  // two layers, both labelled
  await expect(page.locator(".layer-row")).toHaveCount(2);
  await expect(page.getByText("Earthquakes")).toBeVisible();
  await expect(page.getByText("World Events")).toBeVisible();

  // counts are non-zero (data is flowing) and a freshness indicator per layer
  const counts = await page.locator(".layer-count").allInnerTexts();
  expect(counts.length).toBe(2);
  expect(counts.every((c) => parseInt(c, 10) > 0)).toBeTruthy();
  await expect(page.locator(".layer-fresh")).toHaveCount(2);

  // Phase-1 surfaces intact
  await expect(page.locator("canvas").first()).toBeVisible();
  await expect(page.locator(".time-control")).toBeVisible();

  // toggling a layer flips its checkbox state
  const eventsCb = page.locator(".control-panel input[type=checkbox]").nth(1);
  await eventsCb.uncheck();
  await expect(eventsCb).not.toBeChecked();

  expect(errors, `unexpected errors:\n${errors.join("\n")}`).toEqual([]);
});
