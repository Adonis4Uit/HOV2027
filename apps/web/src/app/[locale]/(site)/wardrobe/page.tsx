import { pageMeta } from "@/lib/page-meta";
import { NextPages } from "@/components/ui/NextPages";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { AstroPalette, ElementSound, LightSim, ScentBar, type LightPiece } from "@/components/lab/LabSenses";
import { SolarReturn } from "@/components/lab/LabAccount";
import { VenusStory } from "@/components/lab/VenusStory";
import { WardrobeWheel } from "@/components/lab/WardrobeWheel";
import { Suitcase } from "@/components/shop/Suitcase";
import { PageHero } from "@/components/ui/PageHero";
import { PagePdfButton } from "@/components/ui/PagePdfButton";
import { available } from "@/lib/catalog";
import { categoryLabel, getCategories } from "@/lib/categories";
import { productImage } from "@/lib/media";
import { signNames } from "@/lib/i18n-helpers";
import { getSettings } from "@/lib/settings";
import { getUiMedia } from "@/lib/site-media";

export const revalidate = 300;

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "Lab" });
  return pageMeta(`${t("metaTitle")} · House of Venus`, t("heroLead"), locale);
}

/** The Venus Lab: the astral wardrobe and its experiments (wheel, tension, decans, scent, palette, sound, light, story). */
export default async function WardrobePage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const settings = await getSettings("wardrobe");
  const lab = settings.lab;
  const keys = (["wheel", "tension", "decans", "scent", "palette", "sound", "light", "story", "birthday"] as const).filter((k) => lab[k]);
  if (!keys.length) notFound();
  const [t, { signs }, ui, cats, products] = await Promise.all([getTranslations("Lab"), signNames(), getUiMedia(), getCategories(), settings.shopEnabled && lab.light ? available(locale) : Promise.resolve([])]);
  const catNames = Object.fromEntries(cats.map((c) => [c.slug, categoryLabel(c, c.slug, locale)]));
  const pieces: LightPiece[] = products.filter((p) => p.fabric && productImage(p)).slice(0, 10).map((p) => ({ slug: p.slug, title: p.title, fabric: p.fabric, image: productImage(p)! }));
  const wheelOn = lab.wheel || lab.tension || lab.decans;
  return (
    <>
      <PageHero page="wardrobe" image={ui["lab.wardrobe"]!} kicker={t("heroKicker")} title1={t("heroTitle1")} title2={t("heroTitle2")} lead={t("heroLead")} />
      <nav aria-label={t("heroKicker")} className="sticky top-[var(--hov-header-h)] z-20 border-b border-hairline bg-bg/85 backdrop-blur">
        <ul className="mx-auto flex max-w-[1440px] gap-1 overflow-x-auto hov-x py-2" data-lenis-prevent>
          {keys.map((k) => (
            <li key={k}><a href={`#${k}`} className="inline-flex h-10 items-center rounded-full px-4 text-[11px] tracking-[0.16em] whitespace-nowrap uppercase transition hover:bg-ink hover:text-bg">{t(`index.${k}`)}</a></li>
          ))}
        </ul>
      </nav>
      <div id="hov-wardrobe" className="mx-auto max-w-[1440px] space-y-24 hov-x py-16 md:py-24 [&_section]:scroll-mt-32">
        {wheelOn && <WardrobeWheel signs={signs} cats={catNames} shop={settings.shopEnabled} show={{ wheel: lab.wheel, tension: lab.tension, decans: lab.decans }} />}
        {lab.scent && <ScentBar signs={signs} />}
        {lab.palette && <AstroPalette signs={signs} shop={settings.shopEnabled} />}
        {lab.sound && <ElementSound signs={signs} />}
        {lab.light && pieces.length > 0 && <LightSim pieces={pieces} />}
        {lab.story && <VenusStory signs={signs} />}
        {settings.features.suitcase !== false && <div id="suitcase" className="scroll-mt-32" data-pdf-skip><Suitcase /></div>}
        {lab.birthday && <div id="birthday" className="scroll-mt-32"><SolarReturn signs={signs} shop={settings.shopEnabled} /></div>}
      </div>
      <div className="mx-auto flex max-w-[1440px] flex-col items-center gap-2 hov-x pb-20 text-center" data-pdf-skip>
        <p className="max-w-md text-sm text-muted">{({ pl: "Zapisz swoją astralną garderobę jako PDF: to, co widzisz teraz na stronie (Twój znak, kolory, zapach).", en: "Save your astral wardrobe as a PDF: what you see on the page right now (your sign, colours, scent).", it: "Salva il tuo guardaroba astrale in PDF: quello che vedi ora nella pagina (il tuo segno, i colori, il profumo)." } as Record<string, string>)[locale] ?? ""}</p>
        <PagePdfButton label={({ pl: "Moja garderoba w PDF", en: "My wardrobe as PDF", it: "Il mio guardaroba in PDF" } as Record<string, string>)[locale] ?? "PDF"} title={t("metaTitle")} kicker="House of Venus · Venus Lab" target="hov-wardrobe" lang={locale} file="house-of-venus-wardrobe" />
      </div>
      <NextPages page="wardrobe" here="/wardrobe" tight />
    </>
  );
}
