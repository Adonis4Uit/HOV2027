import { setRequestLocale } from "next-intl/server";
import { LibraryMore, LibraryNotes, LibrarySheet } from "@/components/admin/LibraryTools";
import { NoAccess } from "@/components/admin/NoAccess";
import { btnGhost, btnPrimary, Empty, inputClass, PageHead } from "@/components/admin/ui";
import { Icon } from "@/components/icons/Icon";
import { Link } from "@/i18n/navigation";
import { getAdmin } from "@/lib/admin";
import { normalizeMore } from "@/lib/brain-more";
import { cn } from "@/lib/cn";
import { signNames } from "@/lib/i18n-helpers";
import { LIB_GROUPS, libFind, libSheets, type LibGroup, type LibPatch } from "@/lib/library";

export const dynamic = "force-dynamic";
type L = "pl" | "en" | "it";
const w = (pl: string, en: string, it: string): Record<L, string> => ({ pl, en, it });
const T = {
  title: w("Biblioteka czytań", "Library of the readings", "Biblioteca delle letture"),
  lead: w("Wszystkie karty, z których korzystają czytania, raporty i AI: znajdź słowo, popraw tekst, dodaj własną kartę.", "Every sheet used by the readings, the reports and the AI: find a word, correct a text, add a sheet of your own.", "Tutte le schede usate da letture, report e IA: trova una parola, correggi un testo, aggiungi una scheda tua."),
  back: w("Astro, Num, Matrix & Tarot", "Astro, Num, Matrix & Tarot", "Astro, Num, Matrix & Tarot"), all: w("Wszystkie karty", "All the sheets", "Tutte le schede"), mine: w("Własne karty", "Your own sheets", "Schede tue"), ai: w("Co dostaje AI", "What the AI receives", "Che cosa riceve l'IA"),
  find: w("Szukaj w tekstach: jedwab, odwaga, Skorpion…", "Search in the texts: silk, courage, Scorpio…", "Cerca nei testi: seta, coraggio, Scorpione…"), go: w("Szukaj", "Search", "Cerca"), every: w("Wszystko", "Everything", "Tutto"), only: w("Tylko zmienione", "Only changed", "Solo modificate"), none: w("Nic nie pasuje. Spróbuj innego słowa albo innej grupy.", "Nothing matches. Try another word or another group.", "Nessun risultato. Prova con un'altra parola o un altro gruppo."),
  n: w("kart", "sheets", "schede"), more: w("Pokaż więcej", "Show more", "Mostra altre"), list: w("Wróć do listy", "Back to the list", "Torna all'elenco"),
};
const G: Record<LibGroup, Record<L, string>> = {
  sky: w("Niebo: domy, znaki, gwiazdy", "Sky: houses, signs, stars", "Cielo: case, segni, stelle"), secret: w("Sekrety Wenus", "Secrets of Venus", "Segreti di Venere"), number: w("Liczby", "Numbers", "Numeri"), matrix: w("Arkana Matrycy", "Arcana of the Matrix", "Arcani della Matrice"), energy: w("Energie", "Energies", "Energie"), tarot: w("Tarot klasyczny", "Classic tarot", "Tarocchi classici"), couture: w("Tarot Couture", "Couture tarot", "Tarocchi Couture"),
};

/** Admin › Astro › Library of the readings (D47). ?tab=all|mine|ai, ?q=, ?g=<group>, ?only=1, ?id=<sheet>, ?n=<how many>. */
export default async function AdminLibrary({ params, searchParams }: { params: Promise<{ locale: string }>; searchParams: Promise<Record<string, string | undefined>> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const { supabase, d, allowed } = await getAdmin();
  if (!allowed("oracle")) return <NoAccess text={d.common.noAccess} />;
  const L = (["pl", "en", "it"].includes(locale) ? locale : "en") as L, s = await searchParams, tab = s.tab === "mine" || s.tab === "ai" ? s.tab : "all", { signs } = await signNames(), all = libSheets(L, signs), here = "/admin/astro/library";
  const q = (s.q ?? "").trim().slice(0, 80), group = LIB_GROUPS.includes(s.g as LibGroup) ? s.g! : "", only = s.only === "1", many = Math.min(400, Math.max(12, Number(s.n) || 12));
  const to = (x: Record<string, string>) => { const p = new URLSearchParams(Object.entries({ q, g: group, only: only ? "1" : "", ...x }).filter(([, v]) => v)); return `${here}${p.size ? `?${p}` : ""}`; };
  const chip = (on: boolean) => cn("inline-flex min-h-11 items-center rounded-full border px-4 text-[15px]", on ? "border-[#B08D57] bg-[#B08D57]/10" : "border-black/10 dark:border-white/15");

  let body: React.ReactNode;
  if (tab === "mine") {
    const { data } = await supabase.from("site_settings").select("value").eq("key", "brain_more").maybeSingle();
    body = <LibraryMore initial={normalizeMore(data?.value)} signs={signs} cards={all.filter((x) => x.group === "tarot").map((x) => x.name)} />;
  } else if (tab === "ai") body = <LibraryNotes />;
  else {
    const { data } = await supabase.from("site_content").select("key, value"), patches = Object.fromEntries((data ?? []).map((r) => [r.key, r.value as LibPatch])), one = s.id ? all.find((x) => x.id === s.id) : null;
    const hits = one ? [] : libFind(all, patches, { q, group, only });
    body = one ? (
      <><Link href={to({})} className={cn(btnGhost, "mb-4")}><Icon name="arrow" className="h-4 w-4 rotate-180" /> {T.list[L]}</Link><LibrarySheet key={one.id} open hit={libFind([one], patches, { q: "", group: "", only: false })[0]!} q="" group={G[one.group][L]} /></>
    ) : (
      <>
        <form action={`/${locale}${here}`} className="flex flex-wrap gap-2">{group && <input type="hidden" name="g" value={group} />}{only && <input type="hidden" name="only" value="1" />}<input type="search" name="q" defaultValue={q} placeholder={T.find[L]} aria-label={T.go[L]} className={cn(inputClass, "w-auto min-w-0 flex-1 basis-64 text-[16px]")} /><button className={btnPrimary}>{T.go[L]}</button></form>
        <nav className="mt-4 flex flex-wrap gap-2">
          <Link href={to({ g: "" })} aria-current={!group ? "true" : undefined} className={chip(!group)}>{T.every[L]}</Link>
          {LIB_GROUPS.map((g) => <Link key={g} href={to({ g })} aria-current={group === g ? "true" : undefined} className={chip(group === g)}>{G[g][L]}</Link>)}
          <Link href={to({ only: only ? "" : "1" })} aria-current={only ? "true" : undefined} className={chip(only)}>{T.only[L]}</Link>
        </nav>
        <p className="mt-5 mb-3 text-[15px] text-black/60 dark:text-white/60" role="status">{hits.length} {T.n[L]}</p>
        {!hits.length ? <Empty>{T.none[L]}</Empty> : q || only ? (
          <div className="space-y-4">{hits.slice(0, many).map((h) => <LibrarySheet key={`${h.sheet.id}-${q}`} hit={h} q={q} group={G[h.sheet.group][L]} />)}{hits.length > many && <Link href={to({ n: String(many + 24) })} scroll={false} className={btnGhost}>{T.more[L]} ({hits.length - many})</Link>}</div>
        ) : (
          LIB_GROUPS.filter((g) => hits.some((h) => h.sheet.group === g)).map((g) => (
            <section key={g} className="mt-8 first-of-type:mt-0"><h2 className="font-display text-[1.7rem] leading-tight">{G[g][L]}</h2>
              <ul className="mt-3 grid gap-x-6 sm:grid-cols-2 xl:grid-cols-3">{hits.filter((h) => h.sheet.group === g).map((h) => <li key={h.sheet.id} className="border-b border-black/[0.07] dark:border-white/10"><Link href={to({ id: h.sheet.id })} className="flex min-h-12 items-center justify-between gap-3 py-2 text-[16px] leading-snug hover:text-[#8A6A33] dark:hover:text-[#C6A15B]"><span>{h.sheet.name}</span>{h.changed > 0 && <span className="shrink-0 rounded-full bg-[#B08D57]/15 px-2.5 py-0.5 text-[14px]">{h.changed}</span>}</Link></li>)}</ul>
            </section>
          ))
        )}
      </>
    );
  }
  return (
    <>
      <PageHead title={T.title[L]} lead={T.lead[L]} action={<Link href="/admin/astro" className={btnGhost}><Icon name="arrow" className="h-4 w-4 rotate-180" /> {T.back[L]}</Link>} />
      <nav className="mb-6 flex flex-wrap gap-2">{(["all", "mine", "ai"] as const).map((k) => <Link key={k} href={k === "all" ? here : `${here}?tab=${k}`} aria-current={tab === k ? "page" : undefined} className={chip(tab === k)}>{T[k][L]}</Link>)}</nav>
      {body}
    </>
  );
}
