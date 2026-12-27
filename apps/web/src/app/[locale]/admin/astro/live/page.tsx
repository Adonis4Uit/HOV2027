import { setRequestLocale } from "next-intl/server";
import { NoAccess } from "@/components/admin/NoAccess";
import { LiveAdmin } from "@/components/admin/LiveAdmin";
import { LivePhrasesAdmin } from "@/components/admin/LivePhrasesAdmin";
import { btnGhost, PageHead } from "@/components/admin/ui";
import { Icon } from "@/components/icons/Icon";
import { Link } from "@/i18n/navigation";
import { getAdmin } from "@/lib/admin";
import { getSettings } from "@/lib/settings";

export const dynamic = "force-dynamic";
const T = {
  pl: { title: "Stół na żywo", lead: "Tło, czas, dni i godziny, o które można prosić.", back: "Astro, Num, Matrix & Tarot", go: "Panel Astrologii", team: "Kto siada przy stole" },
  en: { title: "The live table", lead: "Background, time, the days and hours that can be asked for.", back: "Astro, Num, Matrix & Tarot", go: "Astrology panel", team: "Who sits at the table" },
  it: { title: "Il tavolo dal vivo", lead: "Sfondo, tempo, giorni e ore che si possono chiedere.", back: "Astro, Num, Matrix & Tarot", go: "Pannello Astrologia", team: "Chi si siede al tavolo" },
};
/** Admin › Astro › The live table (N93). */
export default async function AdminLiveTable({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const { d, allowed } = await getAdmin();
  if (!allowed("readings")) return <NoAccess text={d.common.noAccess} />;
  const t = T[(locale in T ? locale : "en") as "en"], s = await getSettings();
  return (
    <>
      <PageHead title={t.title} lead={t.lead} action={<div className="flex flex-wrap gap-2"><Link href="/admin/desks" className={btnGhost}>{t.team}</Link><Link href="/desk/reader/live" className={btnGhost}>{t.go}</Link><Link href="/admin/astro" className={btnGhost}><Icon name="arrow" className="h-4 w-4 rotate-180" /> {t.back}</Link></div>} />
      <LiveAdmin cfg={s.live} after={s.after} />
      <LivePhrasesAdmin cfg={s.livePhrases} />
    </>
  );
}
