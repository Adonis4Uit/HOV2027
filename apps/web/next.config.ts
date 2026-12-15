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
    formats: ["image/avif", "image/webp"],
    qualities: [75, 85, 90],
    remotePatterns: [
      { protocol: "https", hostname: "kwtphyuywrnlxulanqsd.supabase.co", pathname: "/storage/v1/object/public/**" },
      // Public-domain tarot scans (Rider–Waite–Smith 1909).
      { protocol: "https", hostname: "upload.wikimedia.org", pathname: "/wikipedia/commons/**" },
    ],
  },
};

export default withNextIntl(config);
