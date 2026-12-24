import { setRequestLocale } from "next-intl/server";
import { NoAccess } from "@/components/admin/NoAccess";
import { TextsEditor, type TextEntry } from "@/components/admin/TextsEditor";
import { TextSearch } from "@/components/admin/TextSearch";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/cn";
import { PageHead } from "@/components/admin/ui";
import { getAdmin } from "@/lib/admin";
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
  const tabs = ({ it: ["Tutti i testi", "Cerca ovunque"], en: ["All the texts", "Search everywhere"], pl: ["Wszystkie teksty", "Szukaj wszędzie"] } as Record<string, string[]>)[locale] ?? ["All the texts", "Search everywhere"];
  const bar = (
    <nav className="mb-6 flex gap-1 overflow-x-auto">
      {tabs.map((n, i) => <Link key={n} href={i ? "/admin/content?tab=search" : "/admin/content"} aria-current={(tab === "search") === !!i ? "page" : undefined} className={cn("shrink-0 rounded-full px-4 py-2 text-sm transition", (tab === "search") === !!i ? "bg-[#17151A] text-white dark:bg-[#C6A15B] dark:text-black" : "text-black/60 hover:bg-black/5 dark:text-white/60")}>{n}</Link>)}
    </nav>
  );
  if (tab === "search") return <><PageHead title={tabs[1]!} />{bar}<TextSearch lang={locale} start={q ?? ""} /></>;
  const base = { pl: flat(pl as unknown as Tree), en: flat(en as unknown as Tree), it: flat(it as unknown as Tree) };
  const { data } = await supabase.from("site_messages").select("locale, key, value");
  const edits: Record<string, Record<string, string>> = {};
  for (const r of data ?? []) (edits[r.key] ??= {})[r.locale] = r.value;
  const entries: TextEntry[] = Object.keys(base.en).map((key) => ({
    key,
    base: { pl: base.pl[key] ?? "", en: base.en[key] ?? "", it: base.it[key] ?? "" },
    edit: edits[key] ?? {},
  }));
  return (
    <>
      <PageHead title={d.content.title} lead={d.content.lead} />
      {bar}
      <TextsEditor key={q ?? ""} initialQ={q ?? ""} entries={entries} d={d} lang={locale} initialNs={ns && entries.some((e) => e.key.startsWith(`${ns}.`)) ? ns : "all"} />
    </>
  );
}
