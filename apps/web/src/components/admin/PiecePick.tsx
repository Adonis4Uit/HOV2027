"use client";
import Image from "next/image";
import { useLocale } from "next-intl";
import { useMemo, useState } from "react";
import { cn } from "@/lib/cn";
import { finder } from "@/lib/find";
import type { PickPiece } from "@/lib/plan";
import { inputClass } from "./ui";

const T = {
  pl: { find: "Szukaj rzeczy…", none: "Nie ma takiej rzeczy.", left: "Wybrane: {n}", full: "Najwyżej {n}", more: "Pokaż więcej", all: "Zaznacz widoczne", clear: "Odznacz wszystkie" },
  en: { find: "Search a piece…", none: "There is no such piece.", left: "Chosen: {n}", full: "At most {n}", more: "Show more", all: "Tick the ones shown", clear: "Untick all" },
  it: { find: "Cerca un capo…", none: "Non c'è un capo così.", left: "Scelti: {n}", full: "Al massimo {n}", more: "Mostra altri", all: "Seleziona quelli mostrati", clear: "Togli tutti" },
};
/** Choosing garments by their picture: a search box, small cards, a tick. */
export function PiecePick({ pieces, value, onChange, max = 200 }: { pieces: PickPiece[]; value: string[]; onChange: (v: string[]) => void; max?: number }) {
  const t = T[useLocale() as "it"] ?? T.en, [q, setQ] = useState(""), [n, setN] = useState(12);
  const list = useMemo(() => { const f = finder(q), on = new Set(value); return pieces.filter((p) => !f || f(`${p.title} ${p.category}`)).sort((a, b) => Number(on.has(b.id)) - Number(on.has(a.id))); }, [pieces, q]); // eslint-disable-line react-hooks/exhaustive-deps
  const flip = (id: string) => onChange(value.includes(id) ? value.filter((x) => x !== id) : value.length < max ? [...value, id] : value);
  const shown = list.slice(0, n), link = "inline-flex h-10 items-center text-sm underline decoration-[#B08D57] underline-offset-4";
  return (
    <div>
      <input type="search" value={q} onChange={(e) => { setQ(e.target.value); setN(12); }} placeholder={t.find} aria-label={t.find} className={inputClass} />
      <div className="mt-1.5 flex flex-wrap items-center gap-x-5 text-[13px] text-black/60 dark:text-white/60">
        <span role="status">{(value.length >= max ? t.full.replace("{n}", String(max)) : t.left.replace("{n}", String(value.length)))}</span>
        {max > 20 && shown.some((p) => !value.includes(p.id)) && <button type="button" className={link} onClick={() => onChange([...new Set([...value, ...shown.map((p) => p.id)])].slice(0, max))}>{t.all}</button>}
        {value.length > 1 && <button type="button" className={link} onClick={() => onChange([])}>{t.clear}</button>}
      </div>
      {!list.length ? <p className="mt-3 text-[15px]">{t.none}</p> : (
        <ul className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4">
          {shown.map((p) => { const on = value.includes(p.id); return (
            <li key={p.id}>
              <button type="button" aria-pressed={on} onClick={() => flip(p.id)} className={cn("flex w-full items-center gap-2.5 rounded-lg border p-1.5 text-left transition", on ? "border-[#B08D57] bg-[#B08D57]/12" : "border-black/10 hover:border-[#B08D57] dark:border-white/15")}>
                <span className="relative h-14 w-11 shrink-0 overflow-hidden rounded bg-black/5 dark:bg-white/10">{p.image && <Image src={p.image} alt="" fill sizes="44px" className="object-cover" />}</span>
                <span className="min-w-0 text-[13px] leading-snug"><span className="line-clamp-3">{p.title}</span><span className="mt-0.5 block text-black/55 dark:text-white/55">{on ? "✓ " : ""}{Math.round(p.sale ?? p.price)} zł</span></span>
              </button>
            </li>
          ); })}
        </ul>
      )}
      {list.length > n && <button type="button" className={cn(link, "mt-2")} onClick={() => setN(n + 24)}>{t.more}</button>}
    </div>
  );
}
