import { getTranslations, setRequestLocale } from "next-intl/server";
import { Curtain } from "@/components/fitting/Curtain";
import { FittingRoom } from "@/components/fitting/FittingRoom";
import { Link } from "@/i18n/navigation";
import { getSettings } from "@/lib/settings";
import { getGarments } from "@/lib/tryon";

export const revalidate = 300;

/** HOV app › the 3D fitting room (same mannequin and pieces as the site). */
export default async function AppFitting({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const [t, ta, garments, { hovApp }] = await Promise.all([getTranslations("Fitting"), getTranslations("HovApp.scanner"), getGarments(), getSettings("app-fitting")]);
  return (
    <div className="space-y-8">
      {hovApp.curtain && <Curtain tone={hovApp.curtainTone} every={hovApp.curtainEvery} title={`${t("title1")} ${t("title2")}`} kicker="House of Venus" />}
      <Link href="/hovapp/scanner" className="inline-flex h-10 items-center gap-2 rounded-full border border-white/15 px-4 text-[11px] tracking-[0.16em] uppercase">← {ta("kicker")}</Link>
      <header className="text-center">
        <p className="text-[11px] tracking-[0.24em] text-[color:var(--app-gold)] uppercase">{t("kicker")}</p>
        <h1 className="mt-2 font-display text-[clamp(2.4rem,8vw,3.6rem)] leading-[0.95]">{t("title1")} {t("title2")}</h1>
      </header>
      <FittingRoom garments={garments} config={{ mannequin: hovApp.mannequin, ownPieces: hovApp.ownPieces, snapshots: hovApp.snapshots, photoCloth: hovApp.photoCloth, open: hovApp.fitOpen, advice: hovApp.advice, signLooks: hovApp.signLooks, scans: hovApp.scan ? { female: hovApp.scanFemale, male: hovApp.scanMale } : undefined }} />
    </div>
  );
}
