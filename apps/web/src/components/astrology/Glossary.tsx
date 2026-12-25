"use client";
import { EmptyBox } from "@/components/ui/EmptyBox";
import { useMemo, useState } from "react";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/cn";
import { GlossGlyph } from "./GlossGlyph";
import { finder } from "@/lib/find";

export type Term = { key: string; cat: string; glyph: string; href: string; title: string; text: string };

/** The interactive glossary: search, categories, cards that open on tap, a random word. */
export function Glossary({ terms, cats, labels }: { terms: Term[]; cats: Record<string, string>; labels: { search: string; all: string; none: string; see: string; count: string; random: string } }) {
  const [q, setQ] = useState("");
  const [cat, setCat] = useState<string | null>(null);
  const [open, setOpen] = useState<string | null>(null);
  const list = useMemo(() => {
    const hit = finder(q);
    return terms.filter((t) => (!cat || t.cat === cat) && (!hit || hit(`${t.title} ${t.text}`))).sort((a, b) => a.title.localeCompare(b.title));
  }, [terms, q, cat]);
  const random = () => {
    const t = terms[Math.floor(Math.random() * terms.length)]!;
    setCat(null); setQ(""); setOpen(t.key);
    requestAnimationFrame(() => document.getElementById(`g-${t.key}`)?.scrollIntoView({ behavior: "smooth", block: "center" }));
  };
  return (
    <div>
      <div className="sticky top-[var(--hov-header-h)] z-20 hov-bleed hov-x border-b border-hairline bg-bg/90 py-3 backdrop-blur sm:mx-0 sm:rounded-2xl sm:border sm:px-4">
        <div className="flex gap-2">
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={labels.search} className="h-11 min-w-0 flex-1 rounded-full border border-hairline bg-transparent px-4 text-[15px] focus:border-ink focus:outline-none" />
          <button type="button" onClick={random} className="h-11 shrink-0 rounded-full border border-hairline px-4 text-[11px] tracking-[0.16em] uppercase hover:border-gold">✦ <span className="hidden sm:inline">{labels.random}</span></button>
        </div>
        <div className="hov-noscrollbar mt-2 flex gap-1.5 overflow-x-auto">
          {[null, ...Object.keys(cats)].map((c) => (
            <button key={c ?? "all"} type="button" onClick={() => setCat(c)} aria-pressed={cat === c} className={cn("h-9 shrink-0 rounded-full border px-3 text-[11px] whitespace-nowrap transition", cat === c ? "border-ink bg-ink text-bg" : "border-hairline hover:border-ink")}>{c ? cats[c] : labels.all}</button>
          ))}
        </div>
      </div>
      <p className="mt-4 text-[11px] tracking-[0.2em] text-muted uppercase">{labels.count.replace("{n}", String(list.length))}</p>
      {list.length === 0 ? <EmptyBox className="mt-6" icon="search" title={labels.none} /> : (
        <ul className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {list.map((t) => {
            const on = open === t.key;
            return (
              <li key={t.key} id={`g-${t.key}`} className="scroll-mt-48">
                <button type="button" onClick={() => setOpen(on ? null : t.key)} aria-expanded={on} className={cn("group flex w-full flex-col rounded-[22px] border p-5 text-left transition duration-500", on ? "border-gold bg-[#0F0C16] text-[#F3ECE0] shadow-[0_24px_50px_-30px_rgba(198,161,91,.8)]" : "border-hairline hover:-translate-y-0.5 hover:border-gold")}>
                  <span className="flex items-center gap-4">
                    <span className={cn("flex h-14 w-14 shrink-0 items-center justify-center rounded-full border font-display text-2xl transition-transform duration-700", on ? "rotate-[360deg] border-[#C6A15B] text-[#C6A15B]" : "border-hairline text-gold group-hover:rotate-12")}><GlossGlyph k={t.key} className="h-7 w-7" /></span>
                    <span className="min-w-0">
                      <span className={cn("block text-[11px] tracking-[0.13em] uppercase", on ? "text-[#C6A15B]" : "text-muted")}>{cats[t.cat]}</span>
                      <span className="block font-display text-xl leading-tight">{t.title}</span>
                    </span>
                  </span>
                  <span className={cn("grid transition-[grid-template-rows] duration-500", on ? "grid-rows-[1fr]" : "grid-rows-[0fr]")}>
                    <span className="overflow-hidden">
                      <span className="mt-4 block text-[15px] leading-relaxed text-white/80">{t.text}</span>
                    </span>
                  </span>
                </button>
                {on && <Link href={t.href} className="mt-2 inline-flex min-h-10 items-center px-2 text-[11px] tracking-[0.18em] uppercase hover:text-gold">{labels.see} →</Link>}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
