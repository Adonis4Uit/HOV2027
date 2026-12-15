"use client";
import { useState } from "react";
import { cn } from "@/lib/cn";

/** A–Z glossary: letters to jump, a search, each term opens its definition. */
export function Glossary({ terms, placeholder }: { terms: [string, string][]; placeholder: string }) {
  const [q, setQ] = useState("");
  const [open, setOpen] = useState<string | null>(null);
  const sorted = [...terms].sort((a, b) => a[0].localeCompare(b[0]));
  const list = sorted.filter(([t, d]) => !q || `${t} ${d}`.toLowerCase().includes(q.toLowerCase()));
  const letters = [...new Set(sorted.map(([t]) => t[0]!.toUpperCase()))];
  return (
    <div>
      <div className="flex flex-wrap items-center gap-1">
        {letters.map((l) => (
          <button key={l} type="button" onClick={() => setQ(q === l ? "" : l)} className={cn("h-8 w-8 font-display text-lg transition", q === l ? "bg-ink text-bg" : "text-muted hover:text-ink")}>{l}</button>
        ))}
        <input value={q.length > 1 ? q : ""} onChange={(e) => setQ(e.target.value)} placeholder={placeholder} className="ml-auto h-9 w-full border-b border-hairline bg-transparent text-sm outline-none focus:border-ink sm:w-48" />
      </div>
      <dl className="mt-6 divide-y divide-hairline border-y border-hairline">
        {list.filter(([t]) => q.length !== 1 || t[0]!.toUpperCase() === q).map(([t, d]) => (
          <div key={t}>
            <dt>
              <button type="button" onClick={() => setOpen(open === t ? null : t)} aria-expanded={open === t} className="flex w-full items-center justify-between gap-4 py-4 text-left">
                <span className="font-display text-xl">{t}</span>
                <span className={cn("text-gold transition-transform duration-300", open === t && "rotate-45")}>+</span>
              </button>
            </dt>
            <dd className={cn("grid transition-[grid-template-rows] duration-500 ease-[var(--hov-ease)]", open === t ? "grid-rows-[1fr]" : "grid-rows-[0fr]")}>
              <p className="overflow-hidden text-sm leading-relaxed text-muted"><span className="block pb-4">{d}</span></p>
            </dd>
          </div>
        ))}
      </dl>
    </div>
  );
}
