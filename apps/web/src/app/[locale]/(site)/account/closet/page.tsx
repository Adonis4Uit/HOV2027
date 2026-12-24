import { setRequestLocale } from "next-intl/server";
import { notFound } from "next/navigation";
import { Closet } from "@/components/closet/Closet";
import { signNames } from "@/lib/i18n-helpers";
import { getSettings } from "@/lib/settings";
import { venusNow } from "@/lib/sky";

/** Account › My wardrobe: outfit of the day, when each piece was worn, its care. */
export default async function ClosetPage({ params, searchParams }: { params: Promise<{ locale: string }>; searchParams: Promise<{ tab?: string }> }) {
  setRequestLocale((await params).locale);
  if ((await getSettings("acc-closet")).features.closet === false) notFound();
  return <Closet sky={venusNow().sign} signsIn={(await signNames()).signsIn} tab={(await searchParams).tab} />;
}
