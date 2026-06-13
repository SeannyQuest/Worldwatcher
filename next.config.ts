import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Cesium's static assets (Workers/Assets/Widgets/ThirdParty) are copied into
  // public/cesium by the `copy:cesium` (cpx2) script and served from
  // window.CESIUM_BASE_URL = '/cesium'. No webpack plugin is used because Next 16
  // defaults to Turbopack, which does not support webpack plugins (research R1).
  // Transpile BOTH cesium and resium: in production the default minifier emits an
  // illegal octal escape inside a Cesium template string ("Octal escape sequences
  // are not allowed in template strings"), which crashes the page. Routing cesium
  // through Next's transpile pipeline normalizes it. (research R10)
  transpilePackages: ["resium", "cesium"],

  // Dev uses Turbopack; an empty config silences the "webpack config without turbopack
  // config" error so the webpack hook below applies ONLY to `next build --webpack`.
  turbopack: {},

  // The always-on instance is reached over Tailscale/LAN by hostname, so dev-mode
  // cross-origin protection must allow those origins or the client bundle is blocked.
  allowedDevOrigins: ["dorothy", "100.103.154.48", "192.168.1.179"],

  // PROD build runs via `next build --webpack`. We disable JS minification because
  // the SWC minifier converts a dependency's inlined-WASM string (`\0asm…`) into a
  // template literal, producing an illegal octal escape that crashes the page
  // ("Octal escape sequences are not allowed in template strings"). Unminified is
  // larger but correct; proper minification (e.g. excluding the wasm module) is a
  // Phase-7 perf task. Dev (Turbopack, unminified) is unaffected. (research R10)
  webpack: (config, { dev }) => {
    if (!dev) config.optimization.minimize = false;
    return config;
  },
};

export default nextConfig;
