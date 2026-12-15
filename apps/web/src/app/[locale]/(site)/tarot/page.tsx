import { sectionOn } from "@/lib/settings";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { TarotDeck } from "@/components/matrix/TarotDeck";
import { Link } from "@/i18n/navigation";
import { signNames } from "@/lib/i18n-helpers";
import { PageHero, heroBtn, heroBtnGhost } from "@/components/ui/PageHero";
import { getSiteImages } from "@/lib/site-media";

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
  const heroImg = (await getSiteImages()).pages;
  return (
    <>
      <PageHero image={heroImg.tarot} align="center" kicker={t("kicker")} title1={t("title1")} title2={t("title2")} lead={t("lead")} className="mb-16">
        <Link href="/matrix" className={heroBtnGhost}>{t("toMatrix")} →</Link>
      </PageHero>
      <TarotDeck signs={signs} />
    </>
  );
}
