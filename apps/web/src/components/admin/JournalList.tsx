"use client";
import { SourceBadge } from "@/components/admin/SourceBadge";
import Image from "next/image";
import { useLocale } from "next-intl";
import { useEffect, useMemo, useState } from "react";
import { StatusBadge } from "@/components/account/ui";
import { Icon } from "@/components/icons/Icon";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/cn";
import { Empty, inputClass } from "./ui";

export type JournalRow = { id: string; slug: string; category: string; cover: string | null; title: Record<string, string>; status: string; published_at: string | null };
type View = "large" | "list" | "details";
const VIEWS: View[] = ["large", "list", "details"];
const L = {
  pl: { large: "Duże", list: "Lista", details: "Szczegóły", search: "Szukaj tytułu lub kategorii…", all: "Wszystkie", draft: "Szkice", published: "Opublikowane", scheduled: "Zaplanowane", title: "Tytuł", category: "Kategoria", status: "Status", langs: "Języki", date: "Data", none: "Brak wpisów.", newest: "Najnowsze", oldest: "Najstarsze", az: "A–Z", shown: "Widoczne" },
  en: { large: "Large", list: "List", details: "Details", search: "Search a title or a category…", all: "All", draft: "Drafts", published: "Published", scheduled: "Scheduled", title: "Title", category: "Category", status: "Status", langs: "Languages", date: "Date", none: "Nothing here.", newest: "Newest", oldest: "Oldest", az: "A–Z", shown: "Shown" },
  it: { large: "Grande", list: "Elenco", details: "Dettagli", search: "Cerca un titolo o una categoria…", all: "Tutti", draft: "Bozze", published: "Pubblicati", scheduled: "Programmati", title: "Titolo", category: "Categoria", status: "Stato", langs: "Lingue", date: "Data", none: "Niente qui.", newest: "Più recenti", oldest: "Più vecchi", az: "A–Z", shown: "Visibili" },
} as const;

/** The Journal in the admin: three ways to look at the posts (large cards, compact list, table with details), search, filter, order. */
export function JournalList({ rows, covers, statusLabels }: { rows: JournalRow[]; covers: Record<string, string>; statusLabels: Record<string, string> }) {
  const loc = useLocale();
  const t = L[(loc in L ? loc : "en") as keyof typeof L];
  const [view, setView] = useState<View>("large");
  const [q, setQ] = useState("");
  const [status, setStatus] = useState<"all" | "draft" | "published" | "scheduled">("all");
  const [sort, setSort] = useState<"newest" | "oldest" | "az">("newest");
  const [now] = useState(() => Date.now());
  useEffect(() => {
    const v = localStorage.getItem("hov.admin.journalView") as View | null;
    if (v && VIEWS.includes(v)) setView(v);
  }, []);
  const pick = (v: View) => {
    setView(v);
    try { localStorage.setItem("hov.admin.journalView", v); } catch {}
  };
  const fmt = useMemo(() => new Intl.DateTimeFormat(loc, { dateStyle: "medium" }), [loc]);
  const name = (a: JournalRow) => a.title[loc] || a.title.en || a.title.pl || a.title.it || a.slug;
  const stateOf = (a: JournalRow) => (a.status === "published" && a.published_at && new Date(a.published_at).getTime() > now ? "scheduled" : a.status);
  const list = useMemo(() => {
    const s = q.trim().toLowerCase();
    const out = rows.filter((a) => (status === "all" || stateOf(a) === status) && (!s || name(a).toLowerCase().includes(s) || a.category.toLowerCase().includes(s) || a.slug.includes(s)));
    const time = (a: JournalRow) => (a.published_at ? new Date(a.published_at).getTime() : Infinity);
    if (sort === "az") out.sort((a, b) => name(a).localeCompare(name(b), loc));
    else out.sort((a, b) => (sort === "newest" ? time(b) - time(a) : time(a) - time(b)));
    return out;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rows, q, status, sort, loc, now]);
  const badge = (a: JournalRow) => {
    const st = stateOf(a);
    return <StatusBadge status={st === "scheduled" ? "pending" : a.status} label={st === "scheduled" ? `⏱ ${t.scheduled}` : (statusLabels[a.status] ?? a.status)} />;
  };
  const langs = (a: JournalRow) => (
    <span className="flex gap-1.5 text-[10px] uppercase">
      {["pl", "en", "it"].map((l) => <span key={l} className={a.title[l] ? "text-black/60 dark:text-white/60" : "text-black/20 line-through dark:text-white/20"}>{l}</span>)}
    </span>
  );
  const icon: Record<View, React.ReactNode> = {
    large: <svg viewBox="0 0 20 20" className="h-4 w-4" fill="currentColor"><rect x="2" y="2" width="7" height="7" rx="1.5" /><rect x="11" y="2" width="7" height="7" rx="1.5" /><rect x="2" y="11" width="7" height="7" rx="1.5" /><rect x="11" y="11" width="7" height="7" rx="1.5" /></svg>,
    list: <svg viewBox="0 0 20 20" className="h-4 w-4" fill="currentColor"><rect x="2" y="3" width="4" height="4" rx="1" /><rect x="8" y="4" width="10" height="2" rx="1" /><rect x="2" y="9" width="4" height="4" rx="1" /><rect x="8" y="10" width="10" height="2" rx="1" /><rect x="2" y="15" width="4" height="3" rx="1" /><rect x="8" y="15.5" width="10" height="2" rx="1" /></svg>,
    details: <svg viewBox="0 0 20 20" className="h-4 w-4" fill="currentColor"><rect x="2" y="3" width="16" height="2" rx="1" /><rect x="2" y="7.5" width="16" height="2" rx="1" /><rect x="2" y="12" width="16" height="2" rx="1" /><rect x="2" y="16" width="10" height="2" rx="1" /></svg>,
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <div className="relative min-w-[12rem] flex-1">
          <Icon name="search" className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-black/40" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={t.search} className={cn(inputClass, "pl-9")} />
        </div>
        <select value={status} onChange={(e) => setStatus(e.target.value as typeof status)} className={cn(inputClass, "w-auto")} aria-label={t.status}>
          {(["all", "published", "scheduled", "draft"] as const).map((s) => <option key={s} value={s}>{t[s]}</option>)}
        </select>
        <select value={sort} onChange={(e) => setSort(e.target.value as typeof sort)} className={cn(inputClass, "w-auto")} aria-label={t.date}>
          {(["newest", "oldest", "az"] as const).map((s) => <option key={s} value={s}>{t[s]}</option>)}
        </select>
        <div className="flex gap-1 rounded-lg bg-black/5 p-1 dark:bg-white/10" role="group">
          {VIEWS.map((v) => (
            <button key={v} type="button" aria-pressed={view === v} onClick={() => pick(v)} title={t[v]} className={cn("flex h-9 items-center gap-2 rounded-md px-3 text-xs transition", view === v ? "bg-white shadow-sm dark:bg-[#2A272E]" : "text-black/55 dark:text-white/55")}>
              {icon[v]} <span className="hidden sm:inline">{t[v]}</span>
            </button>
          ))}
        </div>
      </div>
      <p className="text-xs text-black/45 dark:text-white/45">{t.shown}: {list.length} / {rows.length}</p>

      {!list.length ? (
        <Empty>{t.none}</Empty>
      ) : view === "large" ? (
        <ul className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {list.map((a) => (
            <li key={a.id}>
              <Link href={`/admin/journal/${a.id}`} className="group block overflow-hidden rounded-xl border border-black/[0.06] bg-white transition hover:-translate-y-0.5 hover:shadow-md dark:border-white/10 dark:bg-white/[0.03]">
                <div className="relative aspect-[16/10] bg-[#0C0B0D]">{covers[a.id] && <><Image src={covers[a.id]!} alt="" fill sizes="400px" className="object-cover" /><SourceBadge src={covers[a.id]} /></>}</div>
                <div className="p-4">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-[10px] tracking-[0.2em] text-black/45 uppercase dark:text-white/45">{a.category}</p>
                    {badge(a)}
                  </div>
                  <p className="mt-2 font-display text-xl leading-snug group-hover:text-[#8A6A33]">{name(a)}</p>
                  <div className="mt-2 flex items-center gap-2">
                    {langs(a)}
                    {a.published_at && <span className="ml-auto text-[11px] text-black/45 dark:text-white/45">{fmt.format(new Date(a.published_at))}</span>}
                  </div>
                </div>
              </Link>
            </li>
          ))}
        </ul>
      ) : view === "list" ? (
        <ul className="divide-y divide-black/5 overflow-hidden rounded-xl border border-black/[0.06] bg-white dark:divide-white/10 dark:border-white/10 dark:bg-white/[0.03]">
          {list.map((a) => (
            <li key={a.id}>
              <Link href={`/admin/journal/${a.id}`} className="flex items-center gap-3 px-3 py-2.5 hover:bg-black/[0.03] dark:hover:bg-white/[0.04]">
                <span className="relative h-12 w-16 shrink-0 overflow-hidden rounded-md bg-[#0C0B0D]">{covers[a.id] && <Image src={covers[a.id]!} alt="" fill sizes="64px" className="object-cover" />}</span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-medium">{name(a)}</span>
                  <span className="block truncate text-[11px] text-black/45 dark:text-white/45">{a.category}{a.published_at ? ` · ${fmt.format(new Date(a.published_at))}` : ""}</span>
                </span>
                {badge(a)}
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        <div className="overflow-x-auto rounded-xl border border-black/[0.06] bg-white dark:border-white/10 dark:bg-white/[0.03]" data-lenis-prevent>
          <table className="w-full min-w-[640px] text-left text-sm">
            <thead className="text-[10px] tracking-[0.14em] text-black/45 uppercase dark:text-white/45">
              <tr className="border-b border-black/5 dark:border-white/10">{[t.title, t.category, t.status, t.langs, t.date].map((h) => <th key={h} className="px-4 py-3 font-medium">{h}</th>)}</tr>
            </thead>
            <tbody className="divide-y divide-black/5 dark:divide-white/10">
              {list.map((a) => (
                <tr key={a.id} className="hover:bg-black/[0.02] dark:hover:bg-white/[0.03]">
                  <td className="max-w-[22rem] px-4 py-2.5"><Link href={`/admin/journal/${a.id}`} className="block truncate font-medium hover:text-[#8A6A33]">{name(a)}</Link><span className="block truncate font-mono text-[10px] text-black/40 dark:text-white/40">/{a.slug}</span></td>
                  <td className="px-4 py-2.5 text-black/65 dark:text-white/65">{a.category}</td>
                  <td className="px-4 py-2.5">{badge(a)}</td>
                  <td className="px-4 py-2.5">{langs(a)}</td>
                  <td className="px-4 py-2.5 whitespace-nowrap text-black/55 dark:text-white/55">{a.published_at ? fmt.format(new Date(a.published_at)) : "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
