"use client";
// H50 (switch «bookClub»): the book of the month, three questions, one conversation; the books behind it stay open to read.
import Image from "next/image";
import { useFormatter, useTranslations } from "next-intl";
import { useState } from "react";
import { WeekRoom } from "@/components/salon/WeekRoom";
import { Icon } from "@/components/icons/Icon";
import { type ClubBook, monthDate } from "@/lib/book-club";
import { cn } from "@/lib/cn";
import { SPREAD_TALK } from "@/lib/week-talk";

/** The cover: her own picture, or a cloth binding with the title pressed in gold. */
function Binding({ b, className }: { b: ClubBook; className?: string }) {
  if (b.cover) return <span className={cn("relative block aspect-[2/3] overflow-hidden rounded-[6px_14px_14px_6px] shadow-[0_40px_70px_-34px_rgba(0,0,0,.85)]", className)}><Image src={b.cover} alt="" fill sizes="340px" className="object-cover" /></span>;
  const dye = ["#5a1f33", "#1d3a4a", "#3d2a52", "#23463a", "#6a3a1e", "#2b2f55"][Number(b.month.slice(6)) % 6];
  return (
    <span aria-hidden className={cn("relative flex aspect-[2/3] flex-col justify-between overflow-hidden rounded-[6px_14px_14px_6px] p-[9%] text-[#E9CE97] shadow-[0_40px_70px_-34px_rgba(0,0,0,.85)]", className)} style={{ background: `linear-gradient(90deg,rgba(0,0,0,.42) 0 3%,rgba(255,255,255,.1) 4.5%,transparent 8%),repeating-linear-gradient(0deg,rgba(255,255,255,.035) 0 1px,transparent 1px 3px),repeating-linear-gradient(90deg,rgba(0,0,0,.09) 0 1px,transparent 1px 3px),${dye}` }}>
      <span className="pointer-events-none absolute inset-[5%] rounded-[4px_9px_9px_4px] border border-[#E9CE97]/55" />
      <span className="relative mt-[9%] text-center font-display text-[clamp(1.25rem,2.3vw,1.85rem)] leading-[1.12] text-balance">{b.title}</span>
      <svg viewBox="0 0 60 60" className="relative mx-auto h-[17%] w-auto" fill="none" stroke="currentColor" strokeWidth="1.2"><circle cx="30" cy="22" r="11" /><path d="M30 33v18M22 43h16" /></svg>
      <span className="relative mb-[4%] text-center text-[15px] leading-snug">{b.author}</span>
    </span>
  );
}
export function BookClubRoom({ books, app }: { /** This month first. */ books: ClubBook[]; app?: boolean }) {
  const t = useTranslations("BookClub"), fmt = useFormatter(), [i, setI] = useState(0), [k, setK] = useState(0), b = books[i]!, qs = b.q.map((q, n) => ({ q, n })).filter((x) => x.q), cur = qs[Math.min(k, qs.length - 1)], line = app ? "border-white/15" : "border-hairline", name = (x: ClubBook) => fmt.dateTime(monthDate(x.month), { month: "long", year: "numeric", timeZone: "UTC" });
  return (
    <div>
      <section key={b.month} className="grid items-center gap-9 motion-safe:animate-[hov-fade-in_.5s_both] md:grid-cols-[minmax(0,17rem)_minmax(0,1fr)] md:gap-14 lg:grid-cols-[minmax(0,21rem)_minmax(0,1fr)] lg:gap-20">
        <Binding b={b} className="mx-auto w-full max-w-[15rem] md:max-w-none" />
        <div>
          <p className="text-[17px] text-gold first-letter:uppercase">{name(b)}</p>
          <h2 className="mt-3 font-display text-[clamp(2.3rem,6vw,4.4rem)] leading-[1] text-balance">{b.title}</h2>
          <p className="mt-4 text-[18px] opacity-80">{[b.author, b.year].filter(Boolean).join(", ")}</p>
          {b.why && <p className="mt-6 max-w-2xl text-[18px] leading-[1.75]">{b.why}</p>}
        </div>
      </section>
      {qs.length > 0 && <section className="mt-14 md:mt-20">
        <h2 className="font-display text-[clamp(1.9rem,5vw,3rem)] leading-tight">{t("three")}</h2>
        <ol className={cn("mt-6 grid border-b md:grid-cols-3 md:border-b-0", line)}>{qs.map((x, n) => <li key={x.n} className={cn("border-t", line)}>{SPREAD_TALK ? <button type="button" aria-pressed={x === cur} onClick={() => setK(n)} className={cn("block h-full w-full px-1 py-6 text-left font-display text-[1.45rem] leading-snug transition-opacity md:pr-8", x === cur ? "" : "opacity-55 hover:opacity-100")}><span className={cn("mb-3 block h-0.5 w-10 transition-colors", x === cur ? "bg-gold" : "bg-transparent")} />{x.q}</button> : <p className="py-6 font-display text-[1.45rem] leading-snug md:pr-8">{x.q}</p>}</li>)}</ol>
        {SPREAD_TALK && cur && <div className="mt-8"><WeekRoom key={`${b.month}-${cur.n}`} app={app} weeks={[{ week: `${b.month}-q${cur.n + 1}`, q: cur.q, dates: name(b) }]} kicker={t("title")} here={app ? "/hovapp/books" : "/salon/books"} /></div>}
      </section>}
      {books.length > 1 && <section className="mt-16 md:mt-24"><h2 className="font-display text-[clamp(1.9rem,5vw,3rem)] leading-tight">{t("shelf")}</h2>
        <ul className="mt-7 grid grid-cols-2 gap-x-5 gap-y-9 sm:grid-cols-3 lg:grid-cols-5">{books.map((x, n) => <li key={x.month}><button type="button" aria-pressed={n === i} onClick={() => { setI(n); setK(0); scrollTo({ top: 0, behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" }); }} className="group block w-full text-left"><Binding b={x} className={cn("w-full transition-transform duration-500 group-hover:-translate-y-1.5", n === i && "ring-2 ring-gold ring-offset-4 ring-offset-transparent")} /><span className="mt-4 block text-[16px] first-letter:uppercase">{name(x)}</span></button></li>)}</ul></section>}
      <p className="mt-14 flex max-w-2xl items-start gap-3 text-[16px] leading-relaxed opacity-75"><Icon name="journal" className="mt-1 h-4 w-4 shrink-0" />{t("where")}</p>
    </div>
  );
}
