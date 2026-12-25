import { pageMeta } from "@/lib/page-meta";
import { PageTitle } from "@/components/ui/InnerHead";
import { NextPages } from "@/components/ui/NextPages";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Curtain } from "@/components/fitting/Curtain";
import { FittingRoom } from "@/components/fitting/FittingRoom";
import { getSettings, sectionOn } from "@/lib/settings";
import { getGarments } from "@/lib/tryon";

export const revalidate = 300;

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "Fitting" });
  return pageMeta(`${t("metaTitle")} · House of Venus`, t("lead"), locale);
}

/** The 3D fitting room: the house mannequin wears the pieces set up in Admin › Fitting room. */
export default async function FittingPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  if (!(await sectionOn("fitting"))) notFound();
  const [t, garments, { hovApp }] = await Promise.all([getTranslations("Fitting"), getGarments(), getSettings("fitting")]);
  return (
    <>
    <div className="mx-auto max-w-[1440px] hov-x pt-6 md:pt-8">
      {hovApp.curtain && <Curtain tone={hovApp.curtainTone} every={hovApp.curtainEvery} title={`${t("title1")} ${t("title2")}`} kicker="House of Venus" />}
      <PageTitle up={["extra"]} kicker={t("kicker")} title={<>{t("title1")} <em className="font-normal text-gold">{t("title2")}</em></>} lead={t("lead")} />
      <div className="mt-10 md:mt-14">
        <FittingRoom garments={garments} config={{ mannequin: hovApp.mannequin, ownPieces: hovApp.ownPieces, snapshots: hovApp.snapshots, photoCloth: hovApp.photoCloth, open: hovApp.fitOpen, advice: hovApp.advice, signLooks: hovApp.signLooks, scans: hovApp.scan ? { female: hovApp.scanFemale, male: hovApp.scanMale } : undefined }} />
      </div>
    </div>
      <NextPages page="fitting" here="/fitting" />
    </>
  );
}
