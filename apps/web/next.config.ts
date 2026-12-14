import type { NextConfig } from "next";
import createNextIntlPlugin from "next-intl/plugin";

const withNextIntl = createNextIntlPlugin("./src/i18n/request.ts");

const config: NextConfig = {
  transpilePackages: ["@hov/ui", "@hov/api-client"],
  images: {
    formats: ["image/avif", "image/webp"],
    // Higgsfield CDN, temporary until the media live in public/media or our own CDN.
    remotePatterns: [{ protocol: "https", hostname: "d8j0ntlcm91z4.cloudfront.net", pathname: "/user_3HVmAU1eEvf24zQzw9xAybCkpbq/**" }],
  },
};

export default withNextIntl(config);
