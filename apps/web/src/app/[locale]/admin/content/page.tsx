import { getDrafts } from "@/lib/drafts";
import { setRequestLocale } from "next-intl/server";
import { NoAccess } from "@/components/admin/NoAccess";
import { TextsEditor, type TextEntry } from "@/components/admin/TextsEditor";
import { ReviewList } from "@/components/admin/ReviewList";
import { StaleTexts } from "@/components/admin/StaleTexts";
import { TextSearch } from "@/components/admin/TextSearch";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/cn";
import { PageHead } from "@/components/admin/ui";
import { getAdmin } from "@/lib/admin";
import { getSettings } from "@/lib/settings";
import { textWhere } from "@/lib/text-where";
import { STALE_LEAD, staleItems, type StaleRow } from "@/lib/stale-texts";
import en from "../../../../../messages/en.json";
import it from "../../../../../messages/it.json";
import pl from "../../../../../messages/pl.json";

type Tree = { [k: string]: string | Tree };
function flat(t: Tree, p = "", out: Record<string, string> = {}) {
  for (const [k, v] of Object.entries(t)) typeof v === "string" ? (out[p + k] = v) : flat(v as Tree, `${p}${k}.`, out);
  return out;
}

export const dynamic = "force-dynamic";

export default async function AdminContent({ params, searchParams }: { params: Promise<{ locale: string }>; searchParams: Promise<{ ns?: string; tab?: string; q?: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const { supabase, d, allowed } = await getAdmin();
  if (!allowed("content")) return <NoAccess text={d.common.noAccess} />;
  const { ns, tab, q } = await searchParams;
  const names = ({ it: ["Tutti i testi", "Cerca ovunque", "Da rivedere", "Lista del traduttore"], en: ["All the texts", "Search everywhere", "To review", "The translator's list"], pl: ["Wszystkie teksty", "Szukaj wszędzie", "Do sprawdzenia", "Lista tłumaczki"] } as Record<string, string[]>)[locale] ?? ["All the texts", "Search everywhere", "To review"];
  const ft = (await getSettings()).features, review = ft.staleTexts !== false, reader = ft.textReview !== false, now = tab === "search" ? 1 : tab === "stale" && review ? 2 : tab === "read" && reader ? 3 : 0;
  const { data: left } = review ? await supabase.rpc("stale_texts" as never) : { data: null }, rows = (left ?? []) as unknown as StaleRow[];
  const bar = (
    <nav className="hov-tabs mb-6 flex gap-1 overflow-x-auto">
      {names.map((n, i) => (i === 2 && !review) || (i === 3 && !reader) ? null : <Link key={n} href={["/admin/content", "/admin/content?tab=search", "/admin/content?tab=stale", "/admin/content?tab=read"][i]!} aria-current={now === i ? "page" : undefined} className={cn("inline-flex shrink-0 items-center gap-2 rounded-full px-4 py-2 text-sm transition", now === i ? "bg-[#17151A] text-white dark:bg-[#C6A15B] dark:text-black" : "text-black/60 hover:bg-black/5 dark:text-white/60")}>{n}{i === 2 && rows.length > 0 && <span className="grid h-5 min-w-5 place-items-center rounded-full bg-[#B08D57] px-1.5 font-mono text-[11px] text-white">{rows.length}</span>}</Link>)}
    </nav>
  );
  if (now === 1) return <><PageHead title={names[1]!} />{bar}<TextSearch lang={locale} start={q ?? ""} /></>;
  if (now === 3) return <><PageHead title={names[3]!} lead={({ pl: "Teksty, których nikt jeszcze nie przeczytał w tym języku, od najczęściej widzianych. Popraw albo odhacz; gdy tekst się zmieni, wróci na listę.", it: "I testi che nessuno ha ancora riletto in quella lingua, dai più visti. Correggi o spunta; se un testo cambia, torna nella lista." } as Record<string, string>)[locale] ?? "The texts nobody has read yet in that language, the most seen first. Correct or tick; if a text changes it comes back to the list."} />{bar}<ReviewList /></>;
  const base = { pl: flat(pl as unknown as Tree), en: flat(en as unknown as Tree), it: flat(it as unknown as Tree) };
  if (now === 2) return <><PageHead title={names[2]!} lead={STALE_LEAD[locale as "it"] ?? STALE_LEAD.en} />{bar}<StaleTexts items={await staleItems(supabase, rows.map((r) => ({ ...r, lang: String(r.lang).trim() as "it", newer: String(r.newer).trim() as "it" })), base)} /></>;
  const { data } = await supabase.from("site_messages").select("locale, key, value");
  const edits: Record<string, Record<string, string>> = {};
  for (const r of data ?? []) (edits[r.key] ??= {})[r.locale] = r.value;
  const dr = await getDrafts();
  for (const [lg, o] of Object.entries(dr?.text ?? {})) for (const [k, v] of Object.entries(o)) { if (v) (edits[k] ??= {})[lg] = v; else if (edits[k]) delete edits[k]![lg]; }
  const entries: TextEntry[] = Object.keys(base.en).map((key) => ({
    key,
    base: { pl: base.pl[key] ?? "", en: base.en[key] ?? "", it: base.it[key] ?? "" },
    edit: edits[key] ?? {},
  }));
  return (
    <>
      <PageHead title={d.content.title} lead={d.content.lead} />
      {bar}
      <TextsEditor key={q ?? ""} initialQ={q ?? ""} entries={entries} where={textWhere((["pl", "en", "it"].includes(locale) ? locale : "en") as "it")} d={d} lang={locale} initialNs={ns && entries.some((e) => e.key.startsWith(`${ns}.`)) ? ns : "all"} />
    </>
  );
}
