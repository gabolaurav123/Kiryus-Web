import type { NextConfig } from "next";

const config: NextConfig = {
  poweredByHeader: false,
  images: { formats: ["image/avif", "image/webp"], qualities: [75, 85], minimumCacheTTL: 86400 },
  async redirects() {
    return [
      ...(process.env.SITE_INDEXABLE === "true" && process.env.NEXT_PUBLIC_SITE_URL === "https://www.comunidadkiryus.org"
        ? [{
            source: "/:path*",
            has: [{ type: "host" as const, value: "comunidadkiryus.org" }],
            destination: "https://www.comunidadkiryus.org/:path*",
            permanent: true,
          }]
        : []),
      {
        source: "/recursos",
        destination: "/blog#recursos",
        permanent: false,
      },
      {
        source: "/eventos",
        destination: "/evento",
        permanent: true,
      },
      {
        source: "/kiryus-argentina",
        destination: "/aldeas/argentina",
        permanent: true,
      },
      {
        source: "/kiryus-colombia",
        destination: "/aldeas/colombia",
        permanent: true,
      },
      {
        source: "/kiryus-españa",
        destination: "/legado/espana",
        permanent: true,
      },
      {
        source: "/kiryus-espa%C3%B1a",
        destination: "/legado/espana",
        permanent: true,
      },
      {
        source: "/kiryus-espana",
        destination: "/legado/espana",
        permanent: true,
      },
      {
        source: "/aldeas/espana",
        destination: "/legado/espana",
        permanent: true,
      },
    ];
  },
  async headers() {
    return [
      {
        source: "/:path*",
        has: [{ type: "query", key: "vista", value: "borrador" }],
        headers: [
          { key: "X-Robots-Tag", value: "noindex, nofollow" },
          { key: "Cache-Control", value: "private, no-store" },
        ],
      },
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "X-Frame-Options", value: "SAMEORIGIN" },
          {
            key: "Permissions-Policy",
            value: "camera=(), microphone=(), geolocation=()",
          },
        ],
      },
    ];
  },
};
export default config;
