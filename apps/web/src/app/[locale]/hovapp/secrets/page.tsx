import { notFound } from "next/navigation";
import { setRequestLocale } from "next-intl/server";
import { SecretsIndex } from "@/components/venus/SecretsIndex";
import { pageOn } from "@/lib/places";
import { secretOn, SECRETS } from "@/lib/secrets";
import { getSettings } from "@/lib/settings";
import { sheetData } from "@/lib/venus-sheet";

export const revalidate = 3600;
export default async function AppSecrets({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const s = await getSettings("app-secrets"), open = SECRETS.filter((k) => secretOn(k, s.features) && pageOn(`/hovapp/secrets/${k}`, s.features, s.placeOff));
  if (!open.length || !pageOn("/hovapp/secrets", s.features, s.placeOff)) notFound();
  return <SecretsIndex app open={open} pics={(await sheetData(locale)).pics} />;
}
