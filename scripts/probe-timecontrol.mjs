// Dev verification: confirms the glass time control renders and drives the clock.
import { chromium } from "playwright";

const URL = process.env.PROBE_URL ?? "http://localhost:3000/";
const browser = await chromium.launch({
  args: ["--no-sandbox", "--use-gl=swiftshader", "--enable-unsafe-swiftshader"],
});
const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
const logs = [];
page.on("console", (m) => logs.push(`${m.type()}: ${m.text()}`));
page.on("pageerror", (e) => logs.push(`PAGEERROR: ${e.message}`));

await page.goto(URL, { waitUntil: "load", timeout: 30000 });
await page.waitForFunction(() => !!window.__orreryViewer, { timeout: 20000 });

const clockState = () =>
  page.evaluate(() => {
    const c = window.__orreryViewer.clock;
    return { step: c.clockStep, iso: window.Cesium?.JulianDate
      ? undefined
      : c.currentTime.toString() };
  });

const hasControl = await page.locator(".time-control").count();
const liveLabel = await page.locator(".time-control").innerText().catch(() => "");
const before = await clockState();

// Drag the scrub slider to -12h
await page.evaluate(() => {
  const s = document.querySelector(".time-slider");
  const set = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, "value").set;
  set.call(s, "-12");
  s.dispatchEvent(new Event("input", { bubbles: true }));
  s.dispatchEvent(new Event("change", { bubbles: true }));
});
await page.waitForTimeout(300);
const scrubbed = await page.evaluate(() => ({
  step: window.__orreryViewer.clock.clockStep,
  label: document.querySelector(".time-control")?.innerText ?? "",
}));

// Click NOW
await page.locator(".now-btn").click();
await page.waitForTimeout(200);
const afterNow = await page.evaluate(() => window.__orreryViewer.clock.clockStep);

console.log("=== TIME CONTROL PROBE ===");
console.log("control rendered:", hasControl === 1);
console.log("shows LIVE on load:", /LIVE/.test(liveLabel));
console.log("clockStep before (2=SYSTEM_CLOCK):", before.step);
console.log("after scrub  -> step (0=TICK_DEPENDENT):", scrubbed.step, "| label has SCRUBBED:", /SCRUBBED/.test(scrubbed.label));
console.log("after NOW    -> step (2=SYSTEM_CLOCK):", afterNow);
console.log("VERDICT:", hasControl === 1 && /LIVE/.test(liveLabel) && scrubbed.step === 0 && afterNow === 2 ? "PASS ✓" : "CHECK ✗");
console.log("=== errors ===");
console.log(logs.filter((l) => /error|PAGEERROR/i.test(l)).slice(0, 10).join("\n") || "(none)");
await browser.close();
