"use client";
import { EmptyBox } from "@/components/ui/EmptyBox";
import Image, { type StaticImageData } from "next/image";
import { useMemo, useState } from "react";
import { Icon } from "@/components/icons/Icon";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/cn";
import { finder } from "@/lib/find";
import { useKept } from "@/lib/my-saved";

export type JournalItem = { slug: string; title: string; excerpt: string; category: string; catLabel: string; cover: StaticImageData | string | null; minutes: number; date: string };

/** All stories: live search, a chip per section, and a staggered grid that re-deals on every filter. */
export function JournalBrowser({ items, labels }: { items: JournalItem[]; labels: { search: string; all: string; minutes: string; noResults: string; saved?: string } }) {
  const [q, setQ] = useState("");
  const [cat, setCat] = useState<string | null>(null);
  // Articles kept with "Save": a chip of their own.
  const { items: kept } = useKept("article"), saved = useMemo(() => (kept ?? []).map((x) => x.ref).filter((r) => items.some((i) => i.slug === r)), [kept, items]);
  const cats = useMemo(() => {
    const m = new Map<string, { label: string; n: number }>();
    for (const i of items) m.set(i.category, { label: i.catLabel, n: (m.get(i.category)?.n ?? 0) + 1 });
    return [...m.entries()];
  }, [items]);
  const hit = finder(q);
  const list = items.filter((i) => (!cat || (cat === "__saved" ? saved.includes(i.slug) : i.category === cat)) && (!hit || hit(`${i.title} ${i.excerpt} ${i.catLabel}`)));
  return (
    <div>
      <div className="flex flex-col gap-4 border-y border-hairline py-4 md:flex-row md:items-center md:justify-between">
        <div className="hov-noscrollbar flex gap-2 overflow-x-auto">
          <button type="button" onClick={() => setCat(null)} className={cn("shrink-0 rounded-full border px-4 py-2 text-[11px] tracking-[0.16em] uppercase transition", !cat ? "border-ink bg-ink text-bg" : "border-hairline text-muted hover:text-ink")}>{labels.all} <span className="opacity-60">{items.length}</span></button>
          {saved.length > 0 && labels.saved && (
            <button type="button" onClick={() => setCat(cat === "__saved" ? null : "__saved")} className={cn("flex shrink-0 items-center gap-1.5 rounded-full border px-4 py-2 text-[11px] tracking-[0.16em] uppercase transition", cat === "__saved" ? "border-gold bg-gold/20" : "border-gold/50 text-ink hover:border-gold")}>
              <svg viewBox="0 0 24 24" className="h-3 w-3" fill="currentColor" aria-hidden><path d="M6 3h12v18l-6-4-6 4z" /></svg> {labels.saved} <span className="opacity-60">{saved.length}</span>
            </button>
          )}
          {cats.map(([c, v]) => (
            <button key={c} type="button" onClick={() => setCat(cat === c ? null : c)} className={cn("shrink-0 rounded-full border px-4 py-2 text-[11px] tracking-[0.16em] uppercase transition", cat === c ? "border-ink bg-ink text-bg" : "border-hairline text-muted hover:text-ink")}>
              {v.label} <span className="opacity-60">{v.n}</span>
            </button>
          ))}
        </div>
        <label className="relative w-full md:w-72">
          <Icon name="search" className="pointer-events-none absolute top-1/2 left-0 h-4 w-4 -translate-y-1/2 text-muted" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={labels.search} className="h-10 w-full border-b border-hairline bg-transparent pl-7 text-sm outline-none focus:border-ink" />
        </label>
      </div>
      {list.length === 0 ? (
        <EmptyBox className="my-12" icon="journal" title={labels.noResults} />
      ) : (
        <div key={`${cat}-${q}`} className="mt-14 grid grid-cols-1 gap-x-6 gap-y-16 sm:grid-cols-2 lg:grid-cols-3">
          {list.map((a, i) => (
            <Link href={`/journal/${a.slug}`} key={a.slug} className={cn("group block animate-[hov-card_0.8s_both]", i % 3 === 1 && "lg:translate-y-16")} style={{ animationDelay: `${Math.min(i, 8) * 70}ms` }}>
              <div className="relative aspect-[4/5] overflow-hidden bg-[#0C0B0D]">
                {a.cover && <Image src={a.cover} alt="" fill placeholder={typeof a.cover === "string" ? "empty" : "blur"} sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw" className="object-cover transition-transform duration-[1400ms] ease-[var(--hov-ease)] group-hover:scale-[1.05]" />}
                <span className="absolute top-3 left-3 bg-bg/90 px-2.5 py-1 font-mono text-[11px] tracking-[0.11em] uppercase">{labels.minutes.replace("{n}", String(a.minutes))}</span>
                <span className="absolute inset-x-0 bottom-0 translate-y-full bg-bg/92 p-4 text-sm leading-snug text-muted backdrop-blur-sm transition-transform duration-700 ease-[var(--hov-ease)] group-hover:translate-y-0">{a.excerpt}</span>
              </div>
              <p className="mt-5 flex items-center justify-between text-[11px] tracking-[0.28em] text-muted uppercase"><span>{a.catLabel}</span><span className="font-mono text-[11px] tracking-normal normal-case">{a.date}</span></p>
              <h3 className="mt-2 font-display text-2xl leading-snug decoration-1 underline-offset-4 group-hover:underline">{a.title}</h3>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
