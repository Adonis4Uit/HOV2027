import { sectionOn } from "@/lib/settings";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { TarotDeck } from "@/components/matrix/TarotDeck";
import { Link } from "@/i18n/navigation";
import { signNames } from "@/lib/i18n-helpers";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "Tarot" });
  return { title: `${t("metaTitle")} · House of Venus`, description: t("lead") };
}

export default async function TarotPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  if (!(await sectionOn("tarot"))) notFound();
  const t = await getTranslations("Tarot");
  const { signs } = await signNames();
  return (
    <>
      <header className="mx-auto max-w-[1100px] px-6 pt-16 pb-16 text-center md:pt-24">
        <p className="hov-rise text-[11px] tracking-[0.32em] text-muted uppercase">{t("kicker")}</p>
        <h1 className="mt-6 font-display text-[clamp(3rem,8vw,7.5rem)] leading-[0.88] tracking-[-0.03em]">
          <span className="hov-mask"><span>{t("title1")}</span></span>{" "}
          <span className="hov-mask [--d:160ms]"><em className="font-normal text-plum dark:text-gold">{t("title2")}</em></span>
        </h1>
        <p className="hov-rise mx-auto mt-8 max-w-2xl text-[16px] leading-relaxed text-muted [animation-delay:300ms]">{t("lead")}</p>
        <Link href="/matrix" className="hov-rise mt-8 inline-block border-b border-ink pb-1 text-[11px] tracking-[0.24em] uppercase [animation-delay:400ms]">{t("toMatrix")} →</Link>
      </header>
      <TarotDeck signs={signs} />
    </>
  );
}
