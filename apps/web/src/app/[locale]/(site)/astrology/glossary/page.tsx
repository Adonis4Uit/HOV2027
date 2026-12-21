import { notFound } from "next/navigation";
import { getSettings } from "@/lib/settings";
import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Glossary, type Term } from "@/components/astrology/Glossary";
import { Link } from "@/i18n/navigation";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "Glossary" });
  return { title: `${t("title")} · House of Venus`, description: t("lead") };
}

/** The glossary of the sky: every word of astrology, matrix and numerology, with its symbol and the page where it lives. */
export default async function GlossaryPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  if (!(await getSettings()).plus.tools.glossary) notFound();
  const [t, ta] = await Promise.all([getTranslations("Glossary"), getTranslations("Astrology")]);
  const raw = t.raw("terms") as Record<string, Omit<Term, "key">>;
  const terms: Term[] = Object.entries(raw).map(([key, v]) => ({ key, ...v }));
  const cats = t.raw("cats") as Record<string, string>;
  return (
    <div className="pb-20">
      <section className="relative overflow-hidden bg-[#07060A] text-[#F3ECE0]">
        <div aria-hidden className="absolute inset-0 opacity-60" style={{ background: "radial-gradient(50% 60% at 80% 30%, rgba(198,161,91,.2), transparent 70%), radial-gradient(40% 50% at 10% 90%, rgba(155,107,255,.18), transparent 70%)" }} />
        <div aria-hidden className="pointer-events-none absolute -right-10 -bottom-16 font-display text-[16rem] leading-none text-[#C6A15B]/10 select-none">☉☽♀</div>
        <div className="relative mx-auto max-w-[1440px] px-4 py-14 sm:px-6 md:py-20">
          <Link href="/astrology" className="text-[10px] tracking-[0.28em] text-[#C6A15B] uppercase hover:underline">← {ta("kicker")}</Link>
          <p className="mt-6 text-[11px] tracking-[0.32em] text-white/60 uppercase">{t("kicker")}</p>
          <h1 className="mt-3 font-display text-[clamp(2.4rem,6vw,4.4rem)] leading-[0.95]">{t("title")}</h1>
          <p className="mt-5 max-w-xl text-[15px] leading-relaxed text-white/75">{t("lead")}</p>
        </div>
      </section>
      <div className="mx-auto max-w-[1440px] px-4 pt-8 sm:px-6">
        <Glossary terms={terms} cats={cats} labels={{ search: t("search"), all: t("all"), none: t("none"), see: t("see"), count: t.raw("count") as string, random: t("random") }} />
      </div>
    </div>
  );
}
