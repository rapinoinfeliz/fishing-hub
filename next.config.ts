import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "www.fishbase.us",
      },
      {
        protocol: "https",
        hostname: "www.fishbase.se",
      },
      {
        protocol: "http",
        hostname: "www.fishbase.org",
      },
      {
        protocol: "https",
        hostname: "www.fishbase.org",
      },
    ],
  },
};

export default nextConfig;
