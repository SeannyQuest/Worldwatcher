// Dev verification probe: loads the globe, captures console, and samples the
// camera longitude twice to confirm ambient auto-rotation actually moves it.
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

// wait for the dev-only viewer hook
await page.waitForFunction(() => !!window.__orreryViewer, { timeout: 20000 }).catch(() => {});

const readLon = () =>
  page.evaluate(() => {
    const v = window.__orreryViewer;
    if (!v) return null;
    return v.camera.positionCartographic.longitude; // radians
  });

const lon1 = await readLon();
await page.waitForTimeout(3000);
const lon2 = await readLon();

const delta = lon1 != null && lon2 != null ? Math.abs(lon2 - lon1) : null;
console.log("=== ROTATION PROBE ===");
console.log("viewer hook present:", lon1 != null);
console.log("lon@t0:", lon1, "lon@t3s:", lon2);
console.log("delta(rad):", delta, "=>", delta && delta > 1e-4 ? "ROTATING ✓" : "NOT ROTATING ✗");
console.log("=== CONSOLE (orrery / errors) ===");
console.log(logs.filter((l) => /orrery|error|PAGEERROR/i.test(l)).slice(0, 20).join("\n") || "(none)");

await browser.close();
