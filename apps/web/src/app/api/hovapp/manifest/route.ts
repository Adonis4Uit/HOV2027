import { NextResponse } from "next/server";
import { getSettings } from "@/lib/settings";
import { say3 } from "@/lib/app-brand";
import { SKIN_SWATCH } from "@/lib/app-skins";
import { getTranslations } from "next-intl/server";
import { OPEN_WORDS } from "@/lib/opening";

/** The installed HOV APP: name and icon set in Admin › HOV APP › Design (defaults: "HOV APP" and the house icon). */
export async function GET(req: Request) {
  const l = new URL(req.url).searchParams.get("l") ?? "en";
  const locale = ["pl", "en", "it"].includes(l) ? l : "en";
  const { appBrand, hovApp, features } = await getSettings();
  const t = await getTranslations({ locale, namespace: "HovApp" });
  const icon192 = appBrand.icon || "/brand/hovapp-192.png";
  // Long-press shortcuts on Android (and desktop): «My Venus today» is the closest a web app gets to a widget.
  const shortcuts = features.homeWidget
    ? [
        { name: t("homeWidget.shortcut"), short_name: t("homeWidget.shortcut"), url: `/${locale}/hovapp/widget?source=shortcut`, icons: [{ src: icon192, sizes: "192x192" }] },
        { name: t("tabs.oracle"), url: `/${locale}/hovapp/oracle?source=shortcut`, icons: [{ src: icon192, sizes: "192x192" }] },
        { name: t("tabs.scanner"), url: `/${locale}/hovapp/scanner?source=shortcut`, icons: [{ src: icon192, sizes: "192x192" }] },
      ]
    : [];
  // The installed app is «HOV Venus App» with its own blue icon (Admin › HOV APP › Design › Opening and installed app).
  const name = say3(appBrand.opening.appName, locale) || "HOV Venus App";
  const bg = appBrand.colors.bg || SKIN_SWATCH[hovApp.skin]?.bg || "#04060C";
  // The phone's own splash uses background_color: the opening's colour, so it flows into the animation.
  const splash = appBrand.opening.installed === "none" ? bg : appBrand.opening.bg || OPEN_WORDS.app.bg;
  const icons = appBrand.icon
    ? [{ src: appBrand.icon, sizes: "any", type: appBrand.icon.endsWith(".png") ? "image/png" : "image/webp", purpose: "any" }]
    : [
        { src: "/brand/hovapp-192.png", sizes: "192x192", type: "image/png" },
        { src: "/brand/hovapp-512.png", sizes: "512x512", type: "image/png" },
        { src: "/brand/hovapp-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
      ];
  return NextResponse.json(
    { id: "/hovapp", name, short_name: name, description: "HOV Venus App · House of Venus", start_url: `/${locale}/hovapp?source=app`, scope: `/${locale}/hovapp`, display: "standalone", orientation: "portrait", background_color: splash, theme_color: bg, icons, shortcuts },
    { headers: { "Content-Type": "application/manifest+json", "Cache-Control": "public, max-age=300" } },
  );
}
