import { ELEMENT_OF, SIGNS } from "@hov/astro";
import { getTranslations } from "next-intl/server";
import { SectionHead } from "./SectionHead";
import { VenusIndex } from "./VenusIndex";

export async function VenusSigns() {
  const t = await getTranslations("Home.signs");
  const s = await getTranslations("Signs");
  const d = await getTranslations("SignDNA");
  const items = SIGNS.map((sign) => ({ sign, name: s(sign), dna: d(sign), element: ELEMENT_OF[sign] }));
  return (
    <section className="mx-auto max-w-[1440px] px-6 pt-32">
      <SectionHead kicker={t("kicker")} title={t("title")} href="/venus" cta={t("cta")} />
      <VenusIndex items={items} />
    </section>
  );
}
