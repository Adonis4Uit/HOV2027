import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { NextPages } from "@/components/ui/NextPages";
import { SecretRoom } from "@/components/venus/Secrets";
import { secretTexts } from "@/lib/brain/style-read";
import { signNames } from "@/lib/i18n-helpers";
import { pageMeta } from "@/lib/page-meta";
import { pageOn } from "@/lib/places";
import { isSecret, secretOn, SECRETS } from "@/lib/secrets";
import { getSettings, sectionOn } from "@/lib/settings";
import { sheetData } from "@/lib/venus-sheet";

type P = { params: Promise<{ locale: string; kind: string }> };
export const generateStaticParams = () => SECRETS.map((kind) => ({ kind }));
export async function generateMetadata({ params }: P): Promise<Metadata> {
  const { locale, kind } = await params, t = await getTranslations({ locale, namespace: "Secrets" });
  return isSecret(kind) ? pageMeta(`${t(`k.${kind}.t`)} · House of Venus`, t(`k.${kind}.meta`), locale) : {};
}
/** /venus/secrets/<kind> (switches: Features › venusScent, venusJewels, venusWeather, forbiddenColour, venusFifty, venusWedding). */
export default async function SecretPage({ params }: P) {
  const { locale, kind } = await params;
  setRequestLocale(locale);
  if (!isSecret(kind)) notFound();
  const s = await getSettings(`venus-secret-${kind}`), on = (k: (typeof SECRETS)[number]) => secretOn(k, s.features) && pageOn(`/venus/secrets/${k}`, s.features, s.placeOff);
  if (!on(kind) || !(await sectionOn("venus"))) notFound();
  const [names, d, texts] = await Promise.all([signNames(), sheetData(locale), secretTexts(kind, locale)]);
  return <><div className="mx-auto max-w-[1200px] hov-x pt-6 md:pt-10"><SecretRoom kind={kind} texts={texts} open={SECRETS.filter(on)} beauty={pageOn("/venus/beauty", s.features, s.placeOff)} {...names} {...d} /></div><NextPages page="quiz" here={`/venus/secrets/${kind}`} /></>;
}
