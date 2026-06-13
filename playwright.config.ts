import { defineConfig } from "@playwright/test";

// Smoke tests run against an already-running server (the orrery-dev/-server unit
// on localhost:3000). Headless Chromium uses software GL on the Spark.
export default defineConfig({
  testDir: "./tests/e2e",
  timeout: 45_000,
  use: {
    baseURL: process.env.PROBE_URL ?? "http://localhost:3000",
    headless: true,
    launchOptions: {
      args: ["--no-sandbox", "--use-gl=swiftshader", "--enable-unsafe-swiftshader"],
    },
  },
});
