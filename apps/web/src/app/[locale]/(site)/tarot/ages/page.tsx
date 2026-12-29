import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { SiteDeck } from "@/components/matrix/OracleProvider";
import { classicPatches, classicWith } from "@/lib/brain/tarot-read";
import { ThreeAges } from "@/components/tarot/ThreeAges";
import { NextPages } from "@/components/ui/NextPages";
import { pageMeta } from "@/lib/page-meta";
import { pageOn } from "@/lib/places";
import { getSettings, sectionOn } from "@/lib/settings";
import { pickLang } from "@/lib/tarot";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params, t = await getTranslations({ locale, namespace: "ThreeAges" });
  return pageMeta(`${t("metaTitle")} · House of Venus`, t("metaDescription"), locale);
}

/** /tarot/ages (switch: Features › threeAges). */
export default async function ThreeAgesPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const s = await getSettings("tarot-ages");
  if (!pageOn("/tarot/ages", s.features, s.placeOff) || !(await sectionOn("tarot"))) notFound();
  const lang = pickLang(locale), cp = await classicPatches(), now = Object.fromEntries(Array.from({ length: 22 }, (_, i) => [i + 1, classicWith(i + 1, lang, cp[String(i + 1)]).up]));
  return (
    <>
      <div className="mx-auto max-w-[1200px] hov-x pt-6 md:pt-10">
        <SiteDeck><ThreeAges now={now} /></SiteDeck>
      </div>
      <NextPages page="quiz" here="/tarot/ages" />
    </>
  );
}
