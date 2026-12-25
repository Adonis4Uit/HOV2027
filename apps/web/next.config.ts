import path from "node:path";
import type { NextConfig } from "next";
import createNextIntlPlugin from "next-intl/plugin";

const withNextIntl = createNextIntlPlugin("./src/i18n/request.ts");

const config: NextConfig = {
  // Self-contained server (server.js + traced node_modules) for Node hosting such as Hostinger.
  output: "standalone",
  // Monorepo: trace workspace packages from the repo root.
  outputFileTracingRoot: path.join(import.meta.dirname, "../.."),
  transpilePackages: ["@hov/ui", "@hov/api-client"],
  // Shared hosts (Hostinger) block loopback TCP between Turbopack and its PostCSS workers.
  // On the hosting the build shares the machine room with the live site: 47 helpers at once left the visitors with a «503» for minutes. Six are enough.
  experimental: { turbopackPluginRuntimeStrategy: process.env.HOV_LOCAL_BUILD ? "childProcesses" : "workerThreads", ...(process.cwd().includes("/hbuilds/") ? { cpus: 6 } : {}), ...(process.env.HOV_NO_DEV_CACHE ? { turbopackFileSystemCacheForDev: false } : {}) },
  // Browsers that once saw the site always go straight to https (no http step that some show as «not secure»).
  async headers() {
    return [
      { source: "/:path*", headers: [{ key: "Strict-Transport-Security", value: "max-age=31536000; includeSubDomains" }] },
      // The drawings of the logo carry a number in their name: a change gets a new file (components/brand/Logo.tsx).
      { source: "/brand/hov-logo-:n.svg", headers: [{ key: "Cache-Control", value: "public, max-age=31536000, immutable" }] },
    ];
  },
  // The short address for the Instagram profile (Admin › Social › entrance page). The words after «?» let the statistics tell where people come from.
  async redirects() {
    return [{ source: "/ig", destination: "/links?utm_source=instagram&utm_medium=bio", permanent: false }];
  },
  images: {
    // WebP only: AVIF takes many times longer to encode on a shared server, so first views waited on it.
    formats: ["image/webp"],
    // Optimised images are kept for a month (the sources are content-addressed or rarely change).
    minimumCacheTTL: 2678400,
    deviceSizes: [390, 640, 828, 1080, 1440, 1920],
    imageSizes: [64, 96, 128, 192, 256, 384],
    qualities: [40, 75, 85, 90],
    remotePatterns: [
      { protocol: "https", hostname: "kwtphyuywrnlxulanqsd.supabase.co", pathname: "/storage/v1/object/public/**" },
      // Files kept on the site server (Admin › File manager).
      { protocol: "https", hostname: "houseofvenus.pl", pathname: "/files/**" },
      // House pictures (/gen follows «Use the files from»).
      { protocol: "https", hostname: "houseofvenus.pl", pathname: "/gen/**" },
      // Public-domain tarot scans (Rider–Waite–Smith 1909).
      { protocol: "https", hostname: "upload.wikimedia.org", pathname: "/wikipedia/commons/**" },
    ],
  },
};

export default withNextIntl(config);
