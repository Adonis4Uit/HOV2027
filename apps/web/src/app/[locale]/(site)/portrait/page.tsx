import { pageMeta } from "@/lib/page-meta";
import { SIGNS } from "@hov/astro/zodiac";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { FindHour, Pillars } from "@/components/portrait/Pillars";
import { Portrait } from "@/components/portrait/Portrait";
import { NextPages } from "@/components/ui/NextPages";
import { SignGlyph } from "@/components/ui/SignGlyph";
import { Link } from "@/i18n/navigation";
import { signNames } from "@/lib/i18n-helpers";
import { lightImg } from "@/lib/light-img";
import { pageOn } from "@/lib/places";
import { getSettings } from "@/lib/settings";
import { sheetData } from "@/lib/venus-sheet";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params, t = await getTranslations({ locale, namespace: "Portrait" });
  return pageMeta(`${t("metaTitle")} · House of Venus`, t("metaDescription"), locale);
}

/** /portrait: Ascendant, Venus and Midheaven in one look, then the twelve Ascendants and the twelve Midheavens (switch: Features › portrait). */
export default async function PortraitPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const s = await getSettings("portrait");
  if (!pageOn("/portrait", s.features, s.placeOff)) notFound();
  const [t, tr, tm, { signs, signsIn }, d] = await Promise.all([getTranslations("Portrait"), getTranslations("Rising"), getTranslations("MidSky"), signNames(), sheetData(locale)]);
  const cap = (x: string) => x.charAt(0).toUpperCase() + x.slice(1);
  return (
    <>
      <div className="mx-auto max-w-[1200px] space-y-20 hov-x pt-6 md:space-y-28 md:pt-10">
        <Portrait data={{ signs, signsIn, traits: d.traits, pics: d.pics }} />
        <Pillars />
        <section id="rising" className="scroll-mt-32">
          <h2 className="font-display text-[clamp(2rem,5.6vw,3.2rem)] leading-[1]">{t("risingAll")}</h2>
          <p className="mt-4 max-w-2xl text-[17px] leading-relaxed opacity-80">{t("risingAllX")}</p>
          <ul className="mt-8 grid grid-cols-2 gap-x-4 gap-y-8 md:grid-cols-3 lg:grid-cols-4 lg:gap-x-6">{SIGNS.map((x) => (
            <li key={x}><Link href={`/portrait/rising/${x}`} className="group block"><span className="relative block overflow-hidden rounded-[20px] bg-current/[0.05]">{/* eslint-disable-next-line @next/next/no-img-element */}<img {...lightImg(d.pics[x].look, 414)} alt="" loading="lazy" className="aspect-[3/4] w-full object-cover object-top transition-transform duration-700 group-hover:scale-[1.04]" /></span><span className="mt-3 flex items-center gap-2.5 font-display text-[clamp(1.35rem,4vw,1.7rem)] leading-tight"><SignGlyph sign={x} variant="line" className="h-5 w-5 shrink-0 text-gold" />{signs[x]}</span><span className="mt-1.5 block text-[15px] leading-snug opacity-75">{cap(tr(`${x}.cut`))}</span></Link></li>
          ))}</ul>
        </section>
        <section id="midheaven" className="scroll-mt-32">
          <h2 className="font-display text-[clamp(2rem,5.6vw,3.2rem)] leading-[1]">{t("mcAll")}</h2>
          <p className="mt-4 max-w-2xl text-[17px] leading-relaxed opacity-80">{t("mcAllX")}</p>
          <ul className="mt-7 grid gap-x-12 md:grid-cols-2">{SIGNS.map((x) => (
            <li key={x} className="border-t border-hairline"><Link href={`/portrait/midheaven/${x}`} className="group grid h-full grid-cols-[2.25rem_minmax(0,1fr)_1rem] items-start gap-4 py-5"><SignGlyph sign={x} variant="line" className="mt-1 h-7 w-7 text-gold" /><span className="min-w-0"><span className="block font-display text-2xl leading-tight transition-colors group-hover:text-gold">{signs[x]}</span><span className="mt-1.5 block text-[16px] leading-relaxed opacity-80">{tm(`${x}.known`)}</span></span><span aria-hidden className="mt-2 opacity-50 transition-transform group-hover:translate-x-1">→</span></Link></li>
          ))}</ul>
        </section>
        <FindHour />
      </div>
      <NextPages page="quiz" here="/portrait" />
    </>
  );
}
