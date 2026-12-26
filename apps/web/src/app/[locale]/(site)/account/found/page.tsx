import { setRequestLocale } from "next-intl/server";
import { notFound } from "next/navigation";
import { FoundAll } from "@/components/found/FoundAll";
import { SiteDeck } from "@/components/matrix/OracleProvider";
import { getSettings } from "@/lib/settings";

/** F49: everything she found out, in one list by date. */
export default async function FoundPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  if ((await getSettings("acc-found")).features.foundAll === false) notFound();
  return <SiteDeck><FoundAll /></SiteDeck>;
}
