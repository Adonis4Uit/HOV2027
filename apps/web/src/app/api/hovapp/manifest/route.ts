import { NextResponse } from "next/server";
import { getSettings } from "@/lib/settings";
import { say3 } from "@/lib/app-brand";
import { SKIN_SWATCH } from "@/lib/app-skins";

/** The installed HOV APP: name and icon set in Admin › HOV APP › Design (defaults: "HOV APP" and the house icon). */
export async function GET(req: Request) {
  const l = new URL(req.url).searchParams.get("l") ?? "en";
  const locale = ["pl", "en", "it"].includes(l) ? l : "en";
  const { appBrand, hovApp } = await getSettings();
  const name = say3(appBrand.name, locale) || "HOV APP";
  const bg = appBrand.colors.bg || SKIN_SWATCH[hovApp.skin]?.bg || "#04060C";
  const icons = appBrand.icon
    ? [{ src: appBrand.icon, sizes: "any", type: appBrand.icon.endsWith(".png") ? "image/png" : "image/webp", purpose: "any" }]
    : [
        { src: "/brand/icon-192.png", sizes: "192x192", type: "image/png" },
        { src: "/brand/icon-512.png", sizes: "512x512", type: "image/png" },
        { src: "/brand/icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
      ];
  return NextResponse.json(
    { id: "/hovapp", name, short_name: name, description: "House of Venus", start_url: `/${locale}/hovapp?source=app`, scope: `/${locale}/hovapp`, display: "standalone", orientation: "portrait", background_color: bg, theme_color: bg, icons },
    { headers: { "Content-Type": "application/manifest+json", "Cache-Control": "public, max-age=300" } },
  );
}
