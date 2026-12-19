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
  experimental: { turbopackPluginRuntimeStrategy: "workerThreads" },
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
