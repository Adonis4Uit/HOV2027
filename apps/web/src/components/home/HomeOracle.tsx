import { SIGNS, type Sign } from "@hov/astro/zodiac";
import type { StaticImageData } from "next/image";
import { getTranslations } from "next-intl/server";
import { signNames } from "@/lib/i18n-helpers";
import { getSiteImages } from "@/lib/site-media";
import { DailyOracle } from "./DailyOracle";

/** The day's card is the same for everyone on a given date (Warsaw time). */
export async function HomeOracle() {
  const t = await getTranslations("Home.oracle");
  const st = await getTranslations("Style");
  const { signs, signsIn } = await signNames();
  const day = new Date(new Date().toLocaleString("en-US", { timeZone: "Europe/Warsaw" }));
  const dayOfYear = Math.floor((day.getTime() - new Date(day.getFullYear(), 0, 0).getTime()) / 86_400_000);
  const daily = SIGNS[(dayOfYear * 7) % 12]!;
  const archetypes = Object.fromEntries(SIGNS.map((k) => [k, st(`${k}.archetype`)])) as Record<Sign, string>;
  return (
    <DailyOracle
      cards={(await getSiteImages()).oracle as Record<Sign, StaticImageData>}
      daily={daily}
      signs={signs}
      signsIn={signsIn}
      archetypes={archetypes}
      t={{ kicker: t("kicker"), title: t("title"), lead: t("lead"), draw: t("draw"), again: t("again"), shop: t.raw("shop") as string }}
    />
  );
}
