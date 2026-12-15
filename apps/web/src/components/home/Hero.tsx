import { SIGNS, type Sign } from "@hov/astro";
import { getTranslations } from "next-intl/server";
import { venusNow } from "@/lib/transit";
import { getSettings } from "@/lib/settings";
import { getSiteImages } from "@/lib/site-media";
import { HeroInteractive } from "./HeroInteractive";

export async function Hero() {
  const t = await getTranslations("Home.hero");
  const tHome = await getTranslations("Home");
  const s = await getTranslations("Signs");
  const sIn = await getTranslations("SignsIn");
  const d = await getTranslations("SignDNA");
  const v = venusNow();
  const [img, { heroVideo }] = await Promise.all([getSiteImages(), getSettings()]);
  const video = typeof img.hero === "string" || heroVideo === "none" ? undefined : heroVideo === "halo" ? "/media/hero/hero-loop-halo.mp4" : "/media/hero/hero-loop.mp4";
  const labels = Object.fromEntries(SIGNS.map((k) => [k, s(k)])) as Record<Sign, string>;
  const inLabels = Object.fromEntries(SIGNS.map((k) => [k, sIn(k)])) as Record<Sign, string>;
  const dna = Object.fromEntries(SIGNS.map((k) => [k, d(k)])) as Record<Sign, string>;
  const keys = [
    "kicker", "title1", "title2", "lead", "cta", "secondary", "finderLabel",
    "finderSubmit", "resultKicker", "resultTitle", "resultCta", "resultPassport", "reset", "skyNow",
  ] as const;
  // Raw strings with {sign} placeholders are filled on the client.
  const strings = Object.fromEntries(keys.map((k) => [k, t.raw(k) as string])) as Record<(typeof keys)[number], string>;
  const more = tHome.raw("heroMore") as React.ComponentProps<typeof HeroInteractive>["more"];
  return (
    <HeroInteractive
      image={{ src: img.hero, alt: img.heroAlt, video }}
      more={more}
      t={strings}
      labels={labels}
      inLabels={inLabels}
      dna={dna}
      now={{ longitude: v.longitude, sign: v.sign, degree: v.degree, minutes: v.minutes }}
    />
  );
}
