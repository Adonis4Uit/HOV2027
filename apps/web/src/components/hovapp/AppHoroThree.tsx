"use client";
import type { Sign } from "@hov/astro/zodiac";
import { HoroThree } from "@/components/cycles/HoroThree";
import { useSiteLink } from "./SiteLink";

/** The three horoscopes (Sun, Ascendant, Venus) in the app: they open pages of the site, so they follow «Links to the site». */
export function AppHoroThree({ signs }: { signs: Record<Sign, string> }) {
  return useSiteLink()("/horoscope") ? <HoroThree app signs={signs} /> : null;
}
