import { setRequestLocale } from "next-intl/server";
import { notFound } from "next/navigation";
import { SiteDeck } from "@/components/matrix/OracleProvider";
import { Saved } from "@/components/mine/Saved";
import { savedArticles } from "@/lib/saved-articles";
import { getSettings } from "@/lib/settings";

/** Idea 41 of N48: everything she kept, with folders. */
export default async function SavedPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  if ((await getSettings("acc-saved")).features.savedAll === false) notFound();
  return <SiteDeck><Saved articles={await savedArticles(locale)} /></SiteDeck>;
}
