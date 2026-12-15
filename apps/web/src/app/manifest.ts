import type { MetadataRoute } from "next";

/** Installable web app: opens full screen like a native app, with shortcuts on a long press. */
export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: "House of Venus",
    short_name: "House of Venus",
    description: "Vintage & couture chosen by your Venus. Astrology, tarot, Destiny Matrix.",
    start_url: "/?source=app",
    scope: "/",
    display: "standalone",
    orientation: "portrait",
    background_color: "#0C0B0D",
    theme_color: "#0C0B0D",
    categories: ["shopping", "lifestyle", "fashion"],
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
