import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { SiteDeck } from "@/components/matrix/OracleProvider";
import { classicPatches, classicWith, tarotFaces } from "@/lib/brain/tarot-read";
import { DeskCard } from "@/components/tarot/DeskCard";
import { NextPages } from "@/components/ui/NextPages";
import { pageMeta } from "@/lib/page-meta";
import { pageOn } from "@/lib/places";
import { getSettings, sectionOn } from "@/lib/settings";
import { pickLang } from "@/lib/tarot";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params, t = await getTranslations({ locale, namespace: "DeskCard" });
  return pageMeta(`${t("metaTitle")} · House of Venus`, t("metaDescription"), locale);
}

/** /tarot/desk-card (switch: Features › deskCard). */
export default async function DeskCardPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const s = await getSettings("tarot-desk-card");
  if (!pageOn("/tarot/desk-card", s.features, s.placeOff) || !(await sectionOn("tarot"))) notFound();
  const lang = pickLang(locale), [cp, faces] = await Promise.all([classicPatches(), tarotFaces("classic", "venus", lang)]), names = faces.map((x) => x.name), texts = faces.map((x) => classicWith(x.n, lang, cp[String(x.n)]).tip);
  return (
    <>
      <div className="mx-auto max-w-[1200px] hov-x pt-6 md:pt-10">
        <SiteDeck><DeskCard texts={texts} names={names} /></SiteDeck>
      </div>
      <NextPages page="quiz" here="/tarot/desk-card" />
    </>
  );
}
