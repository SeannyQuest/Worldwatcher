import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Cesium's static assets (Workers/Assets/Widgets/ThirdParty) are copied into
  // public/cesium by the `copy:cesium` (cpx2) script and served from
  // window.CESIUM_BASE_URL = '/cesium'. No webpack plugin is used because Next 16
  // defaults to Turbopack, which does not support webpack plugins (research R1).
  transpilePackages: ["resium"],
};

export default nextConfig;
