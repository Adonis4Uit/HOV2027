import type { MetadataRoute } from "next";
import { getSettings } from "@/lib/settings";

/** The name can change from Admin › Theme › Opening and installed app: refreshed every few minutes. */
export const revalidate = 300;

/** Installable web app: opens full screen like a native app, with shortcuts on a long press. */
export default async function manifest(): Promise<MetadataRoute.Manifest> {
  const n = (await getSettings()).siteTheme.opening.appName;
  const name = n.en || n.pl || n.it || "House of Venus";
  return {
    id: "/",
    name,
    short_name: name,
    description: "Vintage & couture chosen by your Venus. Astrology, tarot, Destiny Matrix.",
    start_url: "/?source=app",
    scope: "/",
    display: "standalone",
    orientation: "portrait",
    background_color: "#0C0B0D",
    theme_color: "#0C0B0D",
    categories: ["shopping", "lifestyle", "fashion"],
    // Lets the site know (getInstalledRelatedApps) that it is already installed, so it stops offering it.
    related_applications: [{ platform: "webapp", url: "https://houseofvenus.pl/manifest.webmanifest" }],
    icons: [
      { src: "/brand/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/brand/icon-512.png", sizes: "512x512", type: "image/png" },
      { src: "/brand/icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
    shortcuts: [
      { name: "Shop", url: "/shop?source=app", icons: [{ src: "/brand/icon-192.png", sizes: "192x192" }] },
      { name: "Astrology", url: "/astrology?source=app", icons: [{ src: "/brand/icon-192.png", sizes: "192x192" }] },
      { name: "Venus calculator", url: "/calculator?source=app", icons: [{ src: "/brand/icon-192.png", sizes: "192x192" }] },
      { name: "Journal", url: "/journal?source=app", icons: [{ src: "/brand/icon-192.png", sizes: "192x192" }] },
      { name: "My account", url: "/account?source=app", icons: [{ src: "/brand/icon-192.png", sizes: "192x192" }] },
    ],
  };
}
