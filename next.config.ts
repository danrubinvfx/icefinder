import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  serverExternalPackages: ["@prisma/client", "prisma"],
  experimental: {
    fallbackNodePolyfills: false,
    optimizePackageImports: ["lucide-react", "date-fns", "date-fns-tz"],
  },
  async headers() {
    return [
      {
        source: "/assets/:path*",
        headers: [
          {
            key: "Cache-Control",
            value: "public, max-age=31536000, immutable",
          },
        ],
      },
      {
        source: "/:all*(svg|jpg|jpeg|png|gif|webp|avif|ico)",
        headers: [
          {
            key: "Cache-Control",
            value: "public, max-age=31536000, immutable",
          },
        ],
      },
    ];
  },
  async rewrites() {
    return [
      {
        source:
          "/:municipality(burnaby|vancouver|north-shore|new-west|richmond|coquitlam|delta|surrey|langley|maple-ridge)",
        destination: "/city/:municipality",
      },
    ];
  },
};

export default nextConfig;
