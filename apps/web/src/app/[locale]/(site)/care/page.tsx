import { FabricGlobe } from "@/components/play/FabricGlobe";
import { NextPages } from "@/components/ui/NextPages";
import { FabricPicker } from "@/components/shop/FabricStage";
import { FABRICS } from "@/lib/fabrics";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { TrueFalse } from "@/components/play/TrueFalse";
import { Loom } from "@/components/care/Loom";
import { CareToggle } from "@/components/extras/CareToggle";
import { ExtrasHead } from "@/components/extras/ExtrasHead";
import { Icon } from "@/components/icons/Icon";
import { getSettings } from "@/lib/settings";

export const revalidate = 300;

const SEASONS = ["spring", "summer", "autumn", "winter"] as const;
const ROWS = ["wash", "dry", "store", "press", "fix"] as const;

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "Extras.care" });
  return { title: `${t("pageTitle")} · House of Venus`, description: t("lead") };
}

/** How to keep vintage alive, fabric by fabric, with seasonal reminders for members. */
export default async function CarePage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const { features } = await getSettings("care");
  if (!features.careGuide) notFound();
  const tf = await getTranslations("Scenes.fabric");
  const t = await getTranslations("Extras.care");
  const month = new Date().getMonth();
  const season = month < 2 || month === 11 ? "winter" : month < 5 ? "spring" : month < 8 ? "summer" : "autumn";
  return (
    <>
    <div>
      <ExtrasHead up={["shop"]} icon="atelier" kicker={t("kicker")} title={t("pageTitle")} lead={t("lead")}>
        <CareToggle />
      </ExtrasHead>
      <section className="mx-auto max-w-[1200px] hov-x">
        <div className="rounded-3xl bg-[#0C0B0D] p-6 text-[#EDE6DA] md:p-8">
          <p className="text-[11px] tracking-[0.28em] text-[#C9A46A] uppercase">{t("nowTitle")}</p>
          <p className="mt-3 font-display text-2xl leading-snug md:text-3xl">{t(`season.${season}`)}</p>
        </div>
        {features.fabric3d !== false && (
          <div className="mt-12">
            <h2 className="font-display text-3xl md:text-4xl">{tf("title")}</h2>
            <p className="mt-2 mb-5 max-w-xl text-[15px] leading-relaxed text-muted">{tf("lead")}</p>
            <FabricPicker list={[...FABRICS]} names={Object.fromEntries(FABRICS.map((f) => [f, t(`f.${f}.name`)]))} labels={{ hint: tf("hint"), touch: tf("touch"), close: tf("close") }} />
          </div>
        )}
        {features.fabricGlobe !== false && <div id="globe" className="mt-12 scroll-mt-28"><FabricGlobe /></div>}
        {features.loom !== false && <div id="loom" className="mt-12 scroll-mt-28"><Loom /></div>}
        {features.trueFalse !== false && <div id="quiz" className="mt-12 scroll-mt-28"><TrueFalse /></div>}
        <nav className="mt-10 flex flex-wrap gap-2" aria-label={t("fabrics")}>
          {FABRICS.map((f) => (
            <a key={f} href={`#${f}`} className="rounded-full border border-hairline px-4 py-2 text-[11px] tracking-[0.16em] uppercase hover:border-gold">{t(`f.${f}.name`)}</a>
          ))}
        </nav>
        <div className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-2">
          {FABRICS.map((f) => (
            <article id={f} key={f} className="scroll-mt-28 rounded-3xl border border-hairline p-6" data-reveal="rise">
              <h2 className="font-display text-3xl">{t(`f.${f}.name`)}</h2>
              <p className="mt-2 text-sm text-muted">{t(`f.${f}.lead`)}</p>
              <dl className="mt-5 space-y-3">
                {ROWS.map((r) => (
                  <div key={r} className="grid grid-cols-[6.5rem_1fr] gap-3 text-sm">
                    <dt className="text-[10px] tracking-[0.2em] text-gold uppercase">{t(`row.${r}`)}</dt>
                    <dd className="leading-relaxed">{t(`f.${f}.${r}`)}</dd>
                  </div>
                ))}
              </dl>
            </article>
          ))}
        </div>
        <h2 className="mt-20 text-[11px] tracking-[0.28em] text-muted uppercase">{t("yearTitle")}</h2>
        <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {SEASONS.map((s) => (
            <div key={s} className={`rounded-3xl border p-5 ${s === season ? "border-gold bg-gold/[0.06]" : "border-hairline"}`}>
              <p className="flex items-center gap-2 text-[11px] tracking-[0.22em] uppercase"><Icon name={s === "summer" ? "sun" : s === "winter" ? "moon" : "star"} className="h-4 w-4 text-gold" /> {t(`seasonName.${s}`)}</p>
              <p className="mt-3 text-sm leading-relaxed">{t(`season.${s}`)}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
      <NextPages page="care" here="/care" />
    </>
  );
}
