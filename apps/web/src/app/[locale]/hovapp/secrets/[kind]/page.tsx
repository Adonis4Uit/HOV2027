import { notFound } from "next/navigation";
import { setRequestLocale } from "next-intl/server";
import { SecretRoom } from "@/components/venus/Secrets";
import { secretTexts } from "@/lib/brain/style-read";
import { signNames } from "@/lib/i18n-helpers";
import { pageOn } from "@/lib/places";
import { isSecret, secretOn, SECRETS } from "@/lib/secrets";
import { getSettings } from "@/lib/settings";
import { sheetData } from "@/lib/venus-sheet";

export const revalidate = 3600;
export const generateStaticParams = () => SECRETS.map((kind) => ({ kind }));
export default async function AppSecret({ params }: { params: Promise<{ locale: string; kind: string }> }) {
  const { locale, kind } = await params;
  setRequestLocale(locale);
  if (!isSecret(kind)) notFound();
  const s = await getSettings(`app-secret-${kind}`), on = (k: (typeof SECRETS)[number]) => secretOn(k, s.features) && pageOn(`/hovapp/secrets/${k}`, s.features, s.placeOff);
  if (!on(kind)) notFound();
  const [names, d, texts] = await Promise.all([signNames(), sheetData(locale), secretTexts(kind, locale)]);
  return <SecretRoom app kind={kind} texts={texts} open={SECRETS.filter(on)} beauty={pageOn("/hovapp/venus/beauty", s.features, s.placeOff)} {...names} {...d} />;
}
