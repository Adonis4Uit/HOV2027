import { pageMeta } from "@/lib/page-meta";
import { InnerHead } from "@/components/ui/InnerHead";
import { NextPages } from "@/components/ui/NextPages";
import { notFound } from "next/navigation";
import { getSettings } from "@/lib/settings";
import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Glossary, type Term } from "@/components/astrology/Glossary";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "Glossary" });
  return pageMeta(`${t("title")} · House of Venus`, t("lead"), locale);
}

/** The glossary of the sky: every word of astrology, matrix and numerology, with its symbol and the page where it lives. */
export default async function GlossaryPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  if (!(await getSettings()).plus.tools.glossary) notFound();
  const t = await getTranslations("Glossary");
  const raw = t.raw("terms") as Record<string, Omit<Term, "key">>;
  const terms: Term[] = Object.entries(raw).map(([key, v]) => ({ key, ...v }));
  const cats = t.raw("cats") as Record<string, string>;
  return (
    <div>
      <InnerHead pic="glossary"
        up={["astrology"]}
        kicker={t("kicker")}
        title={t("title")}
        lead={t("lead")}
        glow={{ light: "radial-gradient(50% 60% at 80% 30%, rgba(198,161,91,.2), transparent 70%), radial-gradient(40% 50% at 10% 90%, rgba(155,107,255,.18), transparent 70%)" }}
        extra={<div aria-hidden className="pointer-events-none absolute -right-10 -bottom-16 font-display text-[16rem] leading-none text-[#C6A15B]/10 select-none">☉☽♀{"\uFE0E"}</div>}
      />
      <div className="mx-auto max-w-[1440px] hov-x pt-8">
        <Glossary terms={terms} cats={cats} labels={{ search: t("search"), all: t("all"), none: t("none"), see: t("see"), count: t.raw("count") as string, random: t("random") }} />
      </div>
      <NextPages page="glossary" here="/astrology/glossary" />
    </div>
  );
}
