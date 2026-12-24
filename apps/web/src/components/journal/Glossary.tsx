"use client";
import { useState } from "react";
import { cn } from "@/lib/cn";
import { finder } from "@/lib/find";

/** A–Z glossary: letters to jump, a search, each term opens its definition. */
export function Glossary({ terms, placeholder, none }: { terms: [string, string][]; placeholder: string; none?: string }) {
  const [q, setQ] = useState("");
  const [letter, setLetter] = useState("");
  const [open, setOpen] = useState<string | null>(null);
  const sorted = [...terms].sort((a, b) => a[0].localeCompare(b[0]));
  const hit = finder(q);
  const list = sorted.filter(([t, d]) => (!letter || t[0]!.toUpperCase() === letter) && (!hit || hit(`${t} ${d}`)));
  const letters = [...new Set(sorted.map(([t]) => t[0]!.toUpperCase()))];
  return (
    <div>
      <div className="flex flex-wrap items-center gap-1">
        {letters.map((l) => (
          <button key={l} type="button" aria-pressed={letter === l} onClick={() => { setLetter(letter === l ? "" : l); setQ(""); }} className={cn("h-8 w-8 font-display text-lg transition", letter === l ? "bg-ink text-bg" : "text-muted hover:text-ink")}>{l}</button>
        ))}
        <input value={q} onChange={(e) => { setQ(e.target.value); setLetter(""); }} placeholder={placeholder} className="ml-auto h-9 w-full border-b border-hairline bg-transparent text-sm outline-none focus:border-ink sm:w-48" />
      </div>
      <dl className="mt-6 divide-y divide-hairline border-y border-hairline">
        {list.map(([t, d]) => (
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
      {!list.length && none && <p className="mt-6 text-sm text-muted">{none}</p>}
    </div>
  );
}
