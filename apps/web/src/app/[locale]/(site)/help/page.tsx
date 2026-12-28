import { HelpChat } from "@/components/help/HelpChat";
import { pageMeta } from "@/lib/page-meta";
import { NextPages } from "@/components/ui/NextPages";
import type { Metadata } from "next";
import { getSiteImages } from "@/lib/site-media";
import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { TourButton } from "@/components/layout/SiteTour";
import { HelpCentre } from "@/components/help/HelpCentre";
import { JsonLd } from "@/components/seo/JsonLd";
import { PageHero } from "@/components/ui/PageHero";
import { Link } from "@/i18n/navigation";
import { say } from "@/lib/help";
import { getHelp } from "@/lib/help-server";
import { getSeo } from "@/lib/seo-server";
import { getSettings, sectionOn } from "@/lib/settings";

export const revalidate = 300;

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "Help" });
  return pageMeta(`${t("metaTitle")} · House of Venus`, t("lead"), locale);
}

export default async function HelpPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  if (!(await sectionOn("help"))) notFound();
  const [t, help, settings, seo] = await Promise.all([getTranslations("Help"), getHelp(), getSettings(), getSeo()]);
  const cats = help.cats
    .filter((c) => c.on)
    .map((c) => ({ id: c.id, icon: c.icon, title: say(c.title, locale), items: c.items.filter((i) => i.on && say(i.q, locale)).map((i) => ({ id: i.id, q: say(i.q, locale), a: say(i.a, locale) })) }))
    .filter((c) => c.items.length);
  const mail = settings.contact.email;
  return (
    <>
      {seo.structured && (
        <JsonLd data={{ "@context": "https://schema.org", "@type": "FAQPage", mainEntity: cats.flatMap((c) => c.items.map((i) => ({ "@type": "Question", name: i.q, acceptedAnswer: { "@type": "Answer", text: i.a } }))) }} />
      )}
      <PageHero page="help" image={(await getSiteImages()).covers.help} kicker={t("kicker")} title1={t("title1")} title2={t("title2")} lead={say(help.intro, locale) || t("lead")} />
      <div className="mx-auto max-w-[1440px] hov-x py-14 md:py-20">
        {settings.features.siteTour !== false && <p className="mb-8 text-center"><TourButton className="min-h-12 rounded-full border border-gold px-7 text-[15px] transition-colors hover:bg-gold/15" /></p>}
        <HelpCentre
          cats={cats}
          labels={{ search: t("search"), all: t("all"), empty: t("empty"), helpful: t("helpful"), yes: t("yes"), no: t("no"), thanks: t("thanks"), copy: t("copy"), copied: t("copied"), results: t.raw("results") as string }}
        />
        {help.contact && (
          <div className="mx-auto mt-16 max-w-3xl rounded-2xl border border-current/10 p-8 text-center md:p-12">
            <p className="text-[11px] tracking-[0.3em] text-muted uppercase">{t("contactKicker")}</p>
            <h2 className="mt-3 font-display text-3xl md:text-4xl">{t("contactTitle")}</h2>
            <p className="mx-auto mt-3 max-w-xl text-muted">{t("contactLead")}</p>
            <div className="mt-6 flex flex-wrap justify-center gap-3">
              {mail && <a href={`mailto:${mail}`} className="inline-flex h-12 items-center rounded-full bg-[#7A1E4E] px-6 text-sm tracking-[0.12em] text-white uppercase">{mail}</a>}
              {settings.features.chatHelp !== false && <HelpChat cfg={settings.chatHelp} className="!h-12 !border-current/20 !px-6 !text-sm !tracking-[0.12em]" />}
              <Link href="/shipping" className="inline-flex h-12 items-center rounded-full border border-current/20 px-6 text-sm tracking-[0.12em] uppercase">{t("shipping")}</Link>
            </div>
          </div>
        )}
      </div>
      <NextPages page="help" here="/help" tight />
    </>
  );
}
