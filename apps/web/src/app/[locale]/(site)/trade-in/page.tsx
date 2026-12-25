import { pageMeta } from "@/lib/page-meta";
import { NextPages } from "@/components/ui/NextPages";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Requests } from "@/components/lab/LabAccount";
import { PageHero } from "@/components/ui/PageHero";
import { getSettings } from "@/lib/settings";
import { getUiMedia } from "@/lib/site-media";

export const revalidate = 300;

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "Lab.tradein" });
  return pageMeta(`${t("metaTitle")} · House of Venus`, t("lead"), locale);
}

export default async function Page({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const settings = await getSettings();
  if (!settings.lab.tradein) notFound();
  const [t, ui] = await Promise.all([getTranslations("Lab.tradein"), getUiMedia()]);
  return (
    <>
      <PageHero page="trade-in" image={ui["lab.tradein"]!} kicker={t("kicker")} title1={t("title1")} title2={t("title2")} lead={t("lead")} />
      <div className="mx-auto max-w-[1440px] hov-x py-16 md:py-24">
        <ol className="mb-14 grid gap-4 md:grid-cols-3">
          {[1, 2, 3].map((n) => (
            <li key={n} className="rounded-3xl border border-hairline p-6">
              <p className="font-display text-5xl leading-none text-gold">{n}</p>
              <p className="mt-3 font-display text-2xl leading-tight">{t(`step${n}.title`)}</p>
              <p className="mt-2 text-sm leading-relaxed text-muted">{t(`step${n}.text`)}</p>
            </li>
          ))}
        </ol>
        <Requests kind="tradein" />
      </div>
      <NextPages page="tradein" here="/trade-in" tight />
    </>
  );
}
