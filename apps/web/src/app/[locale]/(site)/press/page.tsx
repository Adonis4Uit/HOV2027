/* eslint-disable @next/next/no-img-element */
import { pageMeta } from "@/lib/page-meta";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { CopyText } from "@/components/about/CopyText";
import { ExtrasHead } from "@/components/extras/ExtrasHead";
import { Icon } from "@/components/icons/Icon";
import { getSettings } from "@/lib/settings";

export const revalidate = 300;

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "Press" });
  return pageMeta(`${t("title")} · House of Venus`, t("lead"), locale);
}

const LOGOS = [["logo.svg", "SVG", false], ["mark.svg", "SVG", false], ["logo-black.webp", "WebP", false], ["logo-white.webp", "WebP", true]] as const;
const WAYS = ["photo", "brand", "event", "story"] as const;

/** Press and collaborations: who we are in two lengths, the logos, how to work together, whom to write to. */
export default async function PressPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const s = await getSettings();
  if (s.features.pressPage === false) notFound();
  const t = await getTranslations("Press"), mail = s.contact.email, copy = { copy: t("copy"), done: t("copied") };
  return (
    <>
      <ExtrasHead pic="tile.press" up={["home"]} icon="journal" kicker={t("kicker")} title={t("title")} lead={t("lead")}>
        {mail && <a href={`mailto:${mail}?subject=${encodeURIComponent(t("subject"))}`} className="inline-flex min-h-12 items-center rounded-full bg-ink px-7 text-[15px] text-bg">{t("write")}</a>}
      </ExtrasHead>
      <div className="mx-auto max-w-[1200px] space-y-16 hov-x pb-24">
        <section className="grid gap-6 lg:grid-cols-2">
          <div><h2 className="mb-4 font-display text-3xl">{t("short")}</h2><CopyText text={t("shortText")} labels={copy} /></div>
          <div><h2 className="mb-4 font-display text-3xl">{t("long")}</h2><CopyText text={t("longText")} labels={copy} /></div>
        </section>
        <section>
          <h2 className="font-display text-3xl">{t("logos")}</h2>
          <p className="mt-2 max-w-xl text-[15px] leading-relaxed text-muted">{t("logosLead")}</p>
          <ul className="mt-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
            {LOGOS.map(([f, k, dark]) => (
              <li key={f}><a href={`/brand/${f}`} download className="group block overflow-hidden rounded-2xl border border-hairline">
                <span className={`flex h-36 items-center justify-center p-6 ${dark ? "bg-[#0C0B0D]" : "bg-[#FBF6EA]"}`}><img src={`/brand/${f}`} alt="House of Venus" loading="lazy" className="max-h-full max-w-full object-contain" /></span>
                <span className="flex min-h-12 items-center justify-between px-4 text-[15px]"><span>{k}</span><Icon name="upload" className="h-4 w-4 rotate-180 text-gold transition-transform group-hover:translate-y-0.5" /></span>
              </a></li>
            ))}
          </ul>
        </section>
        <section>
          <h2 className="font-display text-3xl">{t("together")}</h2>
          <dl className="mt-6 grid gap-x-10 md:grid-cols-2">
            {WAYS.map((w) => <div key={w} className="border-t border-hairline py-5"><dt className="font-display text-xl">{t(`way.${w}.t`)}</dt><dd className="mt-1.5 text-[15px] leading-relaxed text-muted">{t(`way.${w}.d`)}</dd></div>)}
          </dl>
          {mail && <p className="mt-6 text-[16px]">{t("contact")} <a href={`mailto:${mail}`} className="text-gold underline underline-offset-4">{mail}</a></p>}
        </section>
      </div>
    </>
  );
}
