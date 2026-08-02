import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: false,
  images: {
    unoptimized: true,
  },
  experimental: {
    serverActions: {
      // Admin image uploads go through Server Actions as multipart FormData;
      // the 1MB default is too small for real photo uploads.
      bodySizeLimit: "10mb",
    },
  },
};

export default nextConfig;
