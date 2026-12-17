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
  return { title: `${t("metaTitle")} · House of Venus`, description: t("lead") };
}

/** The 3D fitting room: the house mannequin wears the pieces set up in Admin › Fitting room. */
export default async function FittingPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  if (!(await sectionOn("fitting"))) notFound();
  const [t, garments, { hovApp }] = await Promise.all([getTranslations("Fitting"), getGarments(), getSettings()]);
  return (
    <div className="mx-auto max-w-[1440px] px-6 pt-12 pb-24 md:pt-20">
      {hovApp.curtain && <Curtain tone={hovApp.curtainTone} every={hovApp.curtainEvery} title={`${t("title1")} ${t("title2")}`} kicker="House of Venus" />}
      <header className="max-w-3xl">
        <p className="hov-rise text-[11px] tracking-[0.32em] text-gold uppercase">{t("kicker")}</p>
        <h1 className="mt-5 font-display text-[clamp(2.8rem,7vw,6rem)] leading-[0.92] tracking-[-0.02em]">
          <span className="hov-mask"><span>{t("title1")}</span></span>{" "}
          <span className="hov-mask [--d:160ms]"><em className="font-normal text-gold">{t("title2")}</em></span>
        </h1>
        <p className="hov-rise mt-6 max-w-xl text-[16px] leading-relaxed text-muted [animation-delay:260ms]">{t("lead")}</p>
      </header>
      <div className="mt-12 md:mt-16">
        <FittingRoom garments={garments} config={{ mannequin: hovApp.mannequin, ownPieces: hovApp.ownPieces, snapshots: hovApp.snapshots, photoCloth: hovApp.photoCloth, open: hovApp.fitOpen, advice: hovApp.advice, signLooks: hovApp.signLooks, scans: hovApp.scan ? { female: hovApp.scanFemale, male: hovApp.scanMale } : undefined }} />
      </div>
    </div>
  );
}
