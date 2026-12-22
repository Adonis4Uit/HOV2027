"use client";
// New idea 64 (22/12): the member's reports as gilded books on a shelf. A tap pulls one out, a second tap opens it.
import { useState } from "react";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/cn";

export type ShelfBook = { id: string; title: string; when: string };
const LEATHER = [["#4a1629", "#7a2a45"], ["#16274a", "#2c4880"], ["#1d3a2c", "#35664d"], ["#3a2350", "#64408a"], ["#5a3314", "#93602c"], ["#1c1b24", "#3f3d50"]] as const;
const seed = (s: string) => { let h = 7; for (const c of s) h = (h * 31 + c.charCodeAt(0)) >>> 0; return h; };

export function ReportShelf({ books, labels: t }: { books: ShelfBook[]; labels: { title: string; hint: string; open: string } }) {
  const [out, setOut] = useState<string | null>(null);
  const cur = books.find((b) => b.id === out);
  return (
    <section className="mb-8 overflow-hidden rounded-[22px] bg-[linear-gradient(#1b1119,#2a1a1e)] text-[#EDE6DA]">
      <div className="px-5 pt-6 md:px-8"><h2 className="font-display text-2xl">{t.title}</h2><p className="mt-1 text-[14px] text-white/65">{t.hint}</p></div>
      <div className="overflow-x-auto [scrollbar-width:thin]">
        <ul className="flex min-w-full items-end gap-[3px] px-6 pt-16 [perspective:1100px] md:px-10">
          {books.map((b) => {
            const h = seed(b.id), [d, l] = LEATHER[h % LEATHER.length]!, w = 44 + (h % 5) * 5, tall = 190 + ((h >> 3) % 6) * 9, on = b.id === out;
            return (
              <li key={b.id} className="shrink-0 [transform-style:preserve-3d]" style={{ width: w }}>
                <button type="button" aria-pressed={on} onClick={() => setOut(on ? null : b.id)} className={cn("relative block w-full rounded-t-[4px] rounded-b-[2px] transition-transform duration-500 ease-[cubic-bezier(.2,.9,.25,1.1)] motion-reduce:transition-none", on ? "[transform:translateY(-34px)_translateZ(70px)_rotateX(-9deg)]" : "hover:-translate-y-2")} style={{ height: tall, background: `linear-gradient(90deg, ${d}, ${l} 38%, ${l} 52%, ${d})`, boxShadow: on ? "0 26px 40px -12px rgba(0,0,0,.85)" : "inset -3px 0 6px rgba(0,0,0,.4)" }}>
                  <span aria-hidden className="absolute inset-x-0 top-4 h-[3px] bg-[linear-gradient(90deg,#8a6128,#fff0c2,#8a6128)]" /><span aria-hidden className="absolute inset-x-0 top-6 h-px bg-[#d9b15f]/70" />
                  <span aria-hidden className="absolute inset-x-0 bottom-9 h-px bg-[#d9b15f]/70" /><span aria-hidden className="absolute inset-x-0 bottom-6 h-[3px] bg-[linear-gradient(90deg,#8a6128,#fff0c2,#8a6128)]" />
                  <span className="absolute inset-x-0 top-9 bottom-12 flex items-center justify-center"><span className="line-clamp-2 max-h-full text-left font-display text-[14px] leading-tight text-[#F3DFA9] [writing-mode:vertical-rl]">{b.title}</span></span>
                  <span aria-hidden className="absolute inset-x-0 bottom-[7px] text-center text-[10px] text-[#F3DFA9]">♀&#xFE0E;</span>
                </button>
              </li>
            );
          })}
        </ul>
        <div aria-hidden className="h-4 min-w-full bg-[linear-gradient(#7a5230,#4b2f1a_35%,#2c1a0e)] shadow-[0_-6px_14px_rgba(0,0,0,.5)]" />
      </div>
      <div aria-live="polite" className="flex min-h-20 flex-wrap items-center justify-between gap-4 px-5 py-4 md:px-8">
        {cur && <><p className="min-w-0"><span className="block font-display text-xl leading-tight">{cur.title}</span><span className="block text-[13px] text-white/60">{cur.when}</span></p><Link href={`/account/reports/${cur.id}`} className="inline-flex min-h-11 items-center rounded-full bg-[#E3BE74] px-6 text-[14px] text-[#1B1020]">{t.open}</Link></>}
      </div>
    </section>
  );
}
