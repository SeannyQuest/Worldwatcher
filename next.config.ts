import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Cesium's static assets (Workers/Assets/Widgets/ThirdParty) are copied into
  // public/cesium by the `copy:cesium` (cpx2) script and served from
  // window.CESIUM_BASE_URL = '/cesium'. No webpack plugin is used because Next 16
  // defaults to Turbopack, which does not support webpack plugins (research R1).
  transpilePackages: ["resium"],

  // The always-on instance is reached over Tailscale/LAN by hostname, so dev-mode
  // cross-origin protection must allow those origins or the client bundle is blocked.
  allowedDevOrigins: ["dorothy", "100.103.154.48", "192.168.1.179"],
};

export default nextConfig;
