import type { NextConfig } from "next";

// In production Caddy sends /api to the engine; in development the rewrite does
const engineUrl = process.env.ENGINE_URL ?? "http://192.168.20.188:3031";

const nextConfig: NextConfig = {
  output: "standalone",
  allowedDevOrigins: ["10.*.*.*", "192.168.*.*", "172.*.*.*", "*.local"],
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  async rewrites() {
    return [{ source: "/api/:path*", destination: `${engineUrl}/:path*` }];
  },
};

export default nextConfig;
