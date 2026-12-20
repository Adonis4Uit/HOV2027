import { SIGNS, type Sign } from "@hov/astro";
import { getTranslations } from "next-intl/server";
import { venusNow } from "@/lib/transit";
import { getSettings } from "@/lib/settings";
import { getSiteImages } from "@/lib/site-media";
import { pickHeroVideo, videoForPlace } from "@/lib/hero-videos";
import { HeroInteractive } from "./HeroInteractive";

export async function Hero() {
  const t = await getTranslations("Home.hero");
  const tHome = await getTranslations("Home");
  const s = await getTranslations("Signs");
  const sIn = await getTranslations("SignsIn");
  const d = await getTranslations("SignDNA");
  const v = venusNow();
  const [img, { heroVideo, videoSet }] = await Promise.all([getSiteImages(), getSettings()]);
  const setOn = videoSet !== "custom";
  const hv = pickHeroVideo(setOn && heroVideo !== "random" ? videoForPlace(videoSet, heroVideo, "home") : heroVideo);
  // A photo the owner uploaded always wins (custom videos); with a video set chosen, the set's loop plays.
  // The new loops bring their own first frame.
  const own = !setOn && typeof img.hero === "string";
  const video = own || !hv.src ? undefined : hv.src;
  const src = !own && hv.poster ? hv.poster : img.hero;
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
      image={{ src, alt: img.heroAlt, video, focus: hv.poster && !own ? hv.focus : undefined }}
      more={more}
      t={strings}
      labels={labels}
      inLabels={inLabels}
      dna={dna}
      now={{ longitude: v.longitude, sign: v.sign, degree: v.degree, minutes: v.minutes }}
    />
  );
}
