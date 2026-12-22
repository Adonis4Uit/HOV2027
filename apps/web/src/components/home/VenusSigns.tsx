import { ELEMENT_OF, SIGNS } from "@hov/astro";
import type { Sign } from "@hov/astro/zodiac";
import type { StaticImageData } from "next/image";
import { getTranslations } from "next-intl/server";
import { getSiteImages } from "@/lib/site-media";
import { LooksStrip } from "./LooksStrip";
import { SectionHead } from "./SectionHead";
import { VenusIndex } from "./VenusIndex";

export async function VenusSigns() {
  const t = await getTranslations("Home.signs");
  const s = await getTranslations("Signs");
  const d = await getTranslations("SignDNA");
  const st = await getTranslations("Style");
  const tl = await getTranslations("Home.looks");
  const img = await getSiteImages();
  const items = SIGNS.map((sign) => ({ sign, name: s(sign), dna: d(sign), element: ELEMENT_OF[sign], archetype: st(`${sign}.archetype`) }));
  const signs = Object.fromEntries(SIGNS.map((k) => [k, s(k)])) as Record<Sign, string>;
  const archetypes = Object.fromEntries(SIGNS.map((k) => [k, st(`${k}.archetype`)])) as Record<Sign, string>;
  return (
    <section className="pt-32">
      <div className="mx-auto max-w-[1440px] hov-x">
        <SectionHead kicker={t("kicker")} title={t("title")} href="/venus" cta={t("cta")} />
      </div>
      <LooksStrip looks={img.looks as Record<Sign, StaticImageData>} signs={signs} archetypes={archetypes} drag={tl("drag")} />
      <div className="mx-auto mt-16 max-w-[1440px] hov-x">
        <VenusIndex items={items} portraits={img.portraits} />
      </div>
    </section>
  );
}
