import { setRequestLocale } from "next-intl/server";
import { NoAccess } from "@/components/admin/NoAccess";
import { Cabin } from "@/components/admin/studio/Cabin";
import { Checks } from "@/components/admin/studio/Checks";
import { DelicateTab } from "@/components/admin/studio/Delicate";
import { FiveTab } from "@/components/admin/studio/Five";
import { Ranking } from "@/components/admin/studio/Ranking";
import { Sheets } from "@/components/admin/studio/Sheets";
import { btnGhost, PageHead } from "@/components/admin/ui";
import { Icon } from "@/components/icons/Icon";
import { Link } from "@/i18n/navigation";
import { getAdmin } from "@/lib/admin";
import { normalizeFive } from "@/lib/brain-five";
import { normalizeRules } from "@/lib/brain-rules";
import { cn } from "@/lib/cn";
import { signNames } from "@/lib/i18n-helpers";
import { LIB_NAMES, libSheets } from "@/lib/library";
import { getSettings } from "@/lib/settings";
import { openSpreads } from "@/lib/tarot-rooms";

export const dynamic = "force-dynamic";
type L = "pl" | "en" | "it";
const w = (pl: string, en: string, it: string): Record<L, string> => ({ pl, en, it });
const T = {
  title: w("Pracownia czytań", "Studio of the readings", "Studio delle letture"), lead: w("Sprawdź czytanie jak klientka, znajdź źródło każdego zdania, popraw teksty w pliku.", "Try a reading as the customer, find the source of every sentence, correct the texts in a file.", "Prova una lettura come la cliente, trova la fonte di ogni frase, correggi i testi in un file."), back: w("Astro, Num, Matrix & Tarot", "Astro, Num, Matrix & Tarot", "Astro, Num, Matrix & Tarot"),
  try: w("Kabina prób", "Test cabin", "Cabina di prova"), check: w("Kontrola tekstów", "Check of the texts", "Controllo dei testi"), file: w("Teksty w pliku", "Texts in a file", "Testi in un file"), five: w("Zdania do zatwierdzenia", "Sentences to approve", "Frasi da approvare"), soft: w("Delikatne pytania", "Delicate questions", "Domande delicate"), rank: w("Klasyfikacja kart", "Ranking of the cards", "Classifica delle carte"), lib: w("Biblioteka", "Library", "Biblioteca"),
};
const TABS = ["try", "check", "file", "five", "soft", "rank"] as const;

/** Admin › Astro › Studio of the readings (N88: E1–E5, E17, E18, E27). ?tab=try|check|file|five|soft|rank. */
export default async function AdminWorkshop({ params, searchParams }: { params: Promise<{ locale: string }>; searchParams: Promise<{ tab?: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const { supabase, d, allowed } = await getAdmin();
  if (!allowed("oracle")) return <NoAccess text={d.common.noAccess} />;
  const L = (["pl", "en", "it"].includes(locale) ? locale : "en") as L, s = await searchParams, tab = TABS.find((x) => x === s.tab) ?? "try", groups = Object.fromEntries(Object.entries(LIB_NAMES).map(([k, v]) => [k, v[L]])) as Record<keyof typeof LIB_NAMES, string>;
  const [{ tarotRooms, delicate, features }, { signs }, { data }] = await Promise.all([getSettings(), signNames(), supabase.from("site_settings").select("key, value").in("key", ["brain_rules", "brain_five"])]), set = (k: string) => data?.find((r) => r.key === k)?.value, rules = normalizeRules(set("brain_rules")), five = normalizeFive(set("brain_five"));
  return (
    <>
      <PageHead title={T.title[L]} lead={T.lead[L]} action={<Link href="/admin/astro" className={btnGhost}><Icon name="arrow" className="h-4 w-4 rotate-180" /> {T.back[L]}</Link>} />
      <nav className="mb-6 flex flex-wrap gap-2">{TABS.map((k) => <Link key={k} href={`/admin/astro/workshop?tab=${k}`} aria-current={tab === k ? "page" : undefined} className={cn("inline-flex min-h-11 items-center gap-2 rounded-full border px-4 text-[15px]", tab === k ? "border-[#B08D57] bg-[#B08D57]/10" : "border-black/10 dark:border-white/15")}>{T[k][L]}{k === "five" && five.items.length > 0 && <span className="rounded-full bg-[#B08D57] px-2 text-[14px] text-white tabular-nums">{five.items.length}</span>}</Link>)}<Link href="/admin/astro/library" className="inline-flex min-h-11 items-center gap-2 px-3 text-[15px] underline underline-offset-4">{T.lib[L]} <Icon name="arrow" className="h-3.5 w-3.5" /></Link></nav>
      {tab === "check" ? <Checks groups={groups} rules={rules} /> : tab === "file" ? <Sheets groups={groups} /> : tab === "five" ? <FiveTab initial={five} groups={groups} rules={rules} /> : tab === "rank" ? <Ranking /> : tab === "soft" ? <DelicateTab initial={delicate} ai={(features as Record<string, boolean>).ai !== false} /> : (
        <Cabin groups={groups} ways={tarotRooms.classic.way} cards={libSheets(L, signs).filter((x) => x.group === "tarot").map((x) => x.name)} spreads={(["classic", "couture"] as const).flatMap((r) => (tarotRooms[r].on ? openSpreads(tarotRooms, r).map((x) => ({ id: x.id, room: r, name: x.name[L], pos: x.pos.map((p) => p.name[L]), duo: !!x.duo })) : []))} />
      )}
    </>
  );
}
