import { pageMeta } from "@/lib/page-meta";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { AspectExplorer } from "@/components/aspects/AspectExplorer";
import { HubTiles } from "@/components/ui/HubTiles";
import { InnerHead } from "@/components/ui/InnerHead";
import { Link } from "@/i18n/navigation";
import { aspectSlug, kindsOf, PAIRS } from "@/lib/aspects";
import { BODY, GLYPH, type PlanetSlug } from "@/lib/planets";
import { getSettings } from "@/lib/settings";
import { getUiMedia } from "@/lib/site-media";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params, t = await getTranslations({ locale, namespace: "Aspects" });
  return pageMeta(`${t("title")} · House of Venus`, t("lead"), locale);
}

/** All the aspects between planets: a pair chooser, then the list, Venus first (idea 21, switch «aspectPages»). */
export default async function AspectsPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const s = await getSettings();
  if (!s.sections.astrology || s.features.aspectPages === false) notFound();
  const [t, tb, ui] = await Promise.all([getTranslations("Aspects"), getTranslations("Astrology.bodies"), getUiMedia()]);
  const pics = Object.fromEntries((["sun", "moon", "mercury", "venus", "mars", "jupiter", "saturn"] as PlanetSlug[]).map((p) => [p, ui[`planet.${p}`]]).filter(([, v]) => v));
  const nm = (p: PlanetSlug) => tb(BODY[p] as "Sun");
  const list = (rows: typeof PAIRS[number][]) => (
    <ul className="mt-6 grid gap-x-10 md:grid-cols-2">
      {rows.map(([k, a, b]) => (
        <li key={k} className="border-t border-hairline py-6">
          <h3 className="font-display text-[1.7rem] leading-tight"><span aria-hidden className="mr-3 text-gold">{GLYPH[a]} {GLYPH[b]}</span>{nm(a)} – {nm(b)}</h3>
          <p className="mt-2 text-[15px] leading-relaxed text-muted">{t(`p.${k}.m` as "p.venusMars.m")}</p>
          <p className="mt-3 flex flex-wrap gap-2">{kindsOf(k).map((x) => <Link key={x} href={`/astrology/aspects/${aspectSlug(k, x)}`} className="inline-flex min-h-11 items-center rounded-full border border-hairline px-4 text-[14px] transition-colors hover:border-gold hover:text-gold">{t(`a.${x}.name`)}</Link>)}</p>
        </li>
      ))}
    </ul>
  );
  return (
    <div>
      <InnerHead pic="aspects" up={["astrology"]} kicker={t("kicker")} title={t("title")} lead={t("lead")} />
      <section className="mx-auto mt-10 max-w-[1440px] hov-x"><AspectExplorer pics={pics} /></section>
      <section className="mx-auto mt-16 max-w-[1440px] hov-x md:mt-24"><h2 className="font-display text-[clamp(2rem,4.5vw,3.4rem)] leading-none">{t("venusFirst")}</h2>{list(PAIRS.slice(0, 6))}</section>
      <section className="mx-auto mt-14 max-w-[1440px] hov-x md:mt-20"><h2 className="font-display text-[clamp(1.8rem,3.6vw,2.7rem)] leading-none">{t("others")}</h2>{list(PAIRS.slice(6))}</section>
      <HubTiles hub="sky" here="/astrology/aspects" />
    </div>
  );
}
