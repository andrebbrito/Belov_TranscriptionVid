import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  devIndicators: false,
  serverExternalPackages: ["fluent-ffmpeg", "ffmpeg-static", "yt-dlp-wrap"],
};

export default nextConfig;
