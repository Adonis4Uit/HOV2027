import { setRequestLocale } from "next-intl/server";
import { NoAccess } from "@/components/admin/NoAccess";
import { PageHead } from "@/components/admin/ui";
import { PodcastManager } from "@/components/admin/PodcastManager";
import { getAdmin } from "@/lib/admin";
import { getSettings } from "@/lib/settings";

export const dynamic = "force-dynamic";

const LEAD = {
  pl: "Sekcja audio strony (/podcast): horoskop miesiąca czytany na głos i rozmowy. Włącz ją, dodaj odcinki (plik audio, tytuł i opis w 3 językach) i publikuj.",
  en: "The audio section of the site (/podcast): the horoscope of the month read aloud and talks. Switch it on, add episodes (audio file, title and text in 3 languages) and publish.",
  it: "La sezione audio del sito (/podcast): l’oroscopo del mese letto ad alta voce e chiacchierate. Accendila, aggiungi le puntate (file audio, titolo e testo in 3 lingue) e pubblica.",
} as const;

export default async function AdminPodcast({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const { d, allowed } = await getAdmin();
  if (!allowed("podcast")) return <NoAccess text={d.common.noAccess} />;
  const s = await getSettings();
  return (
    <>
      <PageHead title={d.nav.podcast ?? "Podcast"} lead={LEAD[(locale in LEAD ? locale : "en") as keyof typeof LEAD]} />
      <PodcastManager initial={s.podcast} />
    </>
  );
}
