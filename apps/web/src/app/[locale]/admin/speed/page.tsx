import { setRequestLocale } from "next-intl/server";
import { NoAccess } from "@/components/admin/NoAccess";
import { SpeedBoard } from "@/components/admin/SpeedBoard";
import { PageHead } from "@/components/admin/ui";
import { getSettings } from "@/lib/settings";
import { getAdmin } from "@/lib/admin";

export const dynamic = "force-dynamic";
const T: Record<string, string[]> = { pl: ["Szybkość stron", "Mierzy ją przeglądarka osób, które wchodzą na stronę, które zgodziły się na statystyki, bez nazwisk i bez ciasteczek. W poniedziałek rano dostajesz wiadomość, jeśli coś zwolniło."], en: ["How fast the pages are", "It is measured by the browsers of the visitors who agreed to statistics, with no names and no cookies. On Monday morning you get a notice if something has slowed down."], it: ["La velocità delle pagine", "La misurano i browser di chi visita il sito e ha accettato le statistiche, senza nomi e senza cookie. Il lunedì mattina arriva un avviso se qualcosa ha rallentato."] };
/** Admin › speed (N102, block H). */
export default async function Page({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params; setRequestLocale(locale);
  const { d, allowed } = await getAdmin(), t = T[locale] ?? T.en!;
  if (!allowed("stats") || (await getSettings()).features.speedWatch === false) return <NoAccess text={d.common.noAccess} />;
  return <><PageHead title={t[0]!} lead={t[1]!} /><SpeedBoard /></>;
}
